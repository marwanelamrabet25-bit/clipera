import { CalendarBoard } from "@/components/admin/calendar/board";
import type { CalBlock, CalBooking, CalBusy, CalView, WeekHours } from "@/components/admin/calendar/types";
import { requireAdmin } from "@/lib/auth";
import { bookingEmail, bookingPhone } from "@/lib/contact";
import { ACTIVE_STATUSES } from "@/lib/status";
import { addDaysYmd, hmToMinutes, localToInstant, localYmd, startOfWeekYmd } from "@/lib/time";

export const metadata = { title: "Calendrier" };

const YMD = /^\d{4}-\d{2}-\d{2}$/;

function range(view: CalView | null, anchor: string) {
  if (view === "mois") {
    const first = `${anchor.slice(0, 7)}-01`;
    const from = startOfWeekYmd(first);
    return { from, to: addDaysYmd(from, 42) };
  }
  // Jour et semaine : la semaine entière (le bandeau des jours sur mobile signale les jours occupés).
  const from = startOfWeekYmd(anchor);
  return { from, to: addDaysYmd(from, 7) };
}

export default async function CalendrierPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const now = new Date();
  const today = localYmd(now);
  const view: CalView | null = sp.vue === "jour" || sp.vue === "semaine" || sp.vue === "mois" ? sp.vue : null;
  const anchor = sp.d && YMD.test(sp.d) && !Number.isNaN(Date.parse(`${sp.d}T12:00:00Z`)) ? sp.d : today;
  const { from, to } = range(view, anchor);
  const fromIso = localToInstant(from, "00:00").toISOString();
  const toIso = localToInstant(to, "00:00").toISOString();

  const [bookings, blocks, busy, hours, settings] = await Promise.all([
    supabase
      .from("bookings")
      .select("id, reference, starts_at, ends_at, blocked_from, blocked_until, status, source, service_name, duration_minutes, location_type, city, price_cents, travel_fee_cents, contact_email, contact_phone, client:clients(first_name, last_name, phone, email)")
      .in("status", ACTIVE_STATUSES)
      .lt("blocked_from", toIso)
      .gt("blocked_until", fromIso)
      .order("starts_at")
      .limit(1000),
    supabase.from("time_blocks").select("id, starts_at, ends_at, kind, label, all_day").lt("starts_at", toIso).gt("ends_at", fromIso).order("starts_at").limit(500),
    supabase.from("external_busy").select("id, starts_at, ends_at").lt("starts_at", toIso).gt("ends_at", fromIso).order("starts_at").limit(1000),
    supabase.from("opening_hours").select("weekday, start_time, end_time").order("start_time"),
    supabase.from("settings").select("slot_interval_minutes").eq("id", 1).single(),
  ]);

  type Row = {
    id: string; reference: string; starts_at: string; ends_at: string; blocked_from: string; blocked_until: string;
    status: CalBooking["status"]; source: CalBooking["source"]; service_name: string; duration_minutes: number;
    location_type: CalBooking["location"]; city: string | null; price_cents: number; travel_fee_cents: number;
    contact_email: string | null; contact_phone: string | null;
    client: { first_name: string; last_name: string; phone: string | null; email: string | null } | null;
  };
  const calBookings: CalBooking[] = ((bookings.data ?? []) as unknown as Row[]).map((b) => ({
    id: b.id,
    reference: b.reference,
    startsAt: b.starts_at,
    endsAt: b.ends_at,
    blockedFrom: b.blocked_from,
    blockedUntil: b.blocked_until,
    status: b.status,
    source: b.source,
    serviceName: b.service_name,
    durationMinutes: b.duration_minutes,
    location: b.location_type,
    city: b.city,
    priceCents: b.price_cents,
    travelFeeCents: b.travel_fee_cents,
    name: b.client ? `${b.client.first_name} ${b.client.last_name}` : "Client effacé",
    phone: bookingPhone(b),
    email: bookingEmail(b),
  }));
  const calBlocks: CalBlock[] = (blocks.data ?? []).map((b) => ({
    id: b.id as string,
    startsAt: b.starts_at as string,
    endsAt: b.ends_at as string,
    kind: b.kind as CalBlock["kind"],
    label: (b.label as string | null) ?? null,
    allDay: Boolean(b.all_day),
  }));
  const calBusy: CalBusy[] = (busy.data ?? []).map((b) => ({ id: b.id as number, startsAt: b.starts_at as string, endsAt: b.ends_at as string }));
  const weekHours: WeekHours = {};
  for (const h of hours.data ?? []) {
    (weekHours[h.weekday as number] ??= []).push({ start: hmToMinutes(String(h.start_time)), end: hmToMinutes(String(h.end_time)) });
  }

  return (
    <CalendarBoard
      key={`${view ?? "auto"}-${from}`}
      view={view}
      anchor={anchor}
      today={today}
      from={from}
      to={to}
      bookings={calBookings}
      blocks={calBlocks}
      busy={calBusy}
      hours={weekHours}
      slotInterval={settings.data?.slot_interval_minutes ?? 15}
      nowIso={now.toISOString()}
      loadError={Boolean(bookings.error || blocks.error || busy.error)}
    />
  );
}
