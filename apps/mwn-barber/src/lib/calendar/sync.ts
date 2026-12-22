import "server-only";
import { decryptSecret } from "@/lib/crypto";
import { env } from "@/lib/env";
import { formatPhone } from "@/lib/phone";
import { bookingPhone } from "@/lib/contact";
import { serviceClient } from "@/lib/supabase/service";
import { euros } from "@/lib/format";
import { BOOKING_COLUMNS, type Booking } from "@/lib/types";
import { buildCalendar, bookingUid } from "./ics";
import { extractBusy } from "./busy";
import { deleteEvent, fetchEvents, fetchIcsFeed, objectUrl, putEvent, type CalDavCredentials } from "./caldav";

type Connection = {
  id: string;
  provider: "caldav" | "ics";
  server_url: string | null;
  username: string | null;
  secret_encrypted: string;
  target_calendar_url: string | null;
  busy_calendar_urls: string[];
  push_enabled: boolean;
  busy_enabled: boolean;
  status: string;
};

type BookingRow = Booking & { client: { first_name: string; last_name: string; phone: string | null } | null };

/** Statuts recopiés dans l'agenda Apple. */
const PUSHED = new Set(["confirmed", "completed"]);

export function bookingToIcsEvent(b: BookingRow) {
  const name = b.client ? `${b.client.first_name} ${b.client.last_name}` : "Client";
  const place = b.location_type === "home" ? [b.address_line, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") : "Chez MWN BARBER";
  return {
    uid: bookingUid(b.id),
    start: new Date(b.starts_at),
    end: new Date(b.ends_at),
    summary: `${b.service_name} · ${name}`,
    location: place,
    description: [
      b.location_type === "home" ? "À domicile" : "Chez MWN BARBER",
      bookingPhone(b) ? `Tél. ${formatPhone(bookingPhone(b))}` : null,
      `Prix ${euros(b.price_cents + b.travel_fee_cents)}`,
      `Réf. ${b.reference}`,
    ].filter(Boolean).join("\n"),
    url: `${env.siteUrl()}/admin/reservations/${b.id}`,
    status: b.status === "accepted" ? ("TENTATIVE" as const) : ("CONFIRMED" as const),
    sequence: Math.floor(new Date(b.updated_at).getTime() / 1000) - 1_766_000_000,
    lastModified: new Date(b.updated_at),
  };
}

function credentials(c: Connection): CalDavCredentials {
  return { serverUrl: c.server_url!, username: c.username!, password: decryptSecret(c.secret_encrypted) };
}

/** Recopie les rendez-vous modifiés vers l'agenda CalDAV (création, mise à jour, suppression). */
async function pushBookings(conn: Connection): Promise<number> {
  const db = serviceClient();
  if (!conn.target_calendar_url) return 0;
  const creds = credentials(conn);
  // Les rendez-vous anciens ne sont plus recopiés : leur marqueur est simplement levé.
  await db.from("bookings").update({ calendar_sync_needed: false }).eq("calendar_sync_needed", true).lt("ends_at", new Date(Date.now() - 30 * 86400_000).toISOString());

  const { data, error } = await db
    .from("bookings")
    .select(`${BOOKING_COLUMNS}, client:clients(first_name, last_name, phone)`)
    .eq("calendar_sync_needed", true)
    .order("updated_at")
    .limit(50);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as BookingRow[];
  const { data: links } = await db.from("calendar_event_links").select("booking_id, object_url").eq("connection_id", conn.id).in("booking_id", rows.map((r) => r.id));
  const linkOf = new Map((links ?? []).map((l) => [l.booking_id as string, l.object_url as string]));

  let n = 0;
  for (const b of rows) {
    const existing = linkOf.get(b.id);
    if (PUSHED.has(b.status) && !b.anonymized_at) {
      const url = existing ?? objectUrl(conn.target_calendar_url, b.id);
      const { etag } = await putEvent(creds, url, buildCalendar([bookingToIcsEvent(b)]));
      await db.from("calendar_event_links").upsert({ booking_id: b.id, connection_id: conn.id, object_url: url, etag, synced_at: new Date().toISOString() });
    } else if (existing) {
      await deleteEvent(creds, existing);
      await db.from("calendar_event_links").delete().eq("booking_id", b.id).eq("connection_id", conn.id);
    }
    await db.rpc("mark_calendar_synced", { p_booking: b.id, p_seen_updated_at: b.updated_at });
    n++;
  }
  return n;
}

/** Importe les périodes occupées (sans aucun détail) pour bloquer les créneaux correspondants. */
async function importBusy(conn: Connection, maxAdvanceDays: number): Promise<number> {
  const db = serviceClient();
  const from = new Date(Date.now() - 86400_000);
  const to = new Date(Date.now() + (maxAdvanceDays + 2) * 86400_000);
  let docs: string[] = [];
  if (conn.provider === "caldav") {
    const creds = credentials(conn);
    for (const url of conn.busy_calendar_urls) docs = docs.concat(await fetchEvents(creds, url, from, to));
  } else {
    docs = [await fetchIcsFeed(decryptSecret(conn.secret_encrypted))];
  }
  const busy = extractBusy(docs, from, to);
  const { data, error } = await db.rpc("replace_external_busy", {
    p_connection: conn.id,
    p_ranges: busy.map((b) => ({ start: b.start.toISOString(), end: b.end.toISOString() })),
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });
  if (error) throw new Error(error.message);
  return data as number;
}

export type SyncReport = { connectionId: string; ok: boolean; pushed: number; busy: number; error?: string };

/** Synchronise toutes les connexions actives. Une erreur est enregistrée et signalée, jamais silencieuse. */
export async function syncCalendars(options: { only?: string } = {}): Promise<SyncReport[]> {
  const db = serviceClient();
  let query = db.from("calendar_connections").select("*");
  if (options.only) query = query.eq("id", options.only);
  const { data: conns } = await query;
  const { data: settings } = await db.from("settings").select("max_advance_days").eq("id", 1).single();
  const reports: SyncReport[] = [];

  for (const conn of (conns ?? []) as Connection[]) {
    const report: SyncReport = { connectionId: conn.id, ok: true, pushed: 0, busy: 0 };
    try {
      if (conn.provider === "caldav" && conn.push_enabled) report.pushed = await pushBookings(conn);
      if (conn.busy_enabled && (conn.provider === "ics" || conn.busy_calendar_urls.length > 0)) {
        report.busy = await importBusy(conn, settings?.max_advance_days ?? 60);
      }
      await db.from("calendar_connections").update({
        status: "connected", last_sync_at: new Date().toISOString(), last_success_at: new Date().toISOString(), last_error: null,
      }).eq("id", conn.id);
    } catch (e) {
      report.ok = false;
      report.error = (e as Error).message.slice(0, 300);
      await db.from("calendar_connections").update({ status: "error", last_sync_at: new Date().toISOString(), last_error: report.error }).eq("id", conn.id);
      // Une seule notification par passage en erreur (pas de répétition à chaque tentative).
      if (conn.status !== "error") {
        await db.from("notifications").insert({ type: "sync_failed", title: "Synchronisation du calendrier échouée", body: report.error });
      }
    }
    reports.push(report);
  }
  return reports;
}

/** Retire de l'agenda Apple les événements créés par MWN BARBER (à la déconnexion, si demandé). */
export async function removePushedEvents(connectionId: string): Promise<number> {
  const db = serviceClient();
  const { data: conn } = await db.from("calendar_connections").select("*").eq("id", connectionId).single();
  if (!conn || conn.provider !== "caldav") return 0;
  const creds = credentials(conn as Connection);
  const { data: links } = await db.from("calendar_event_links").select("booking_id, object_url").eq("connection_id", connectionId);
  let n = 0;
  for (const l of links ?? []) {
    await deleteEvent(creds, l.object_url as string);
    n++;
  }
  return n;
}
