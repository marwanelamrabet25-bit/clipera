import type { NextRequest } from "next/server";
import { serviceClient } from "@/lib/supabase/service";
import { sha256Hex } from "@/lib/tokens";
import { buildCalendar } from "@/lib/calendar/ics";
import { bookingToIcsEvent } from "@/lib/calendar/sync";
import { BOOKING_COLUMNS, type Booking } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Abonnement iCalendar privé (lecture seule) pour Apple Calendrier ou tout autre agenda.
 * L'URL contient un jeton secret de 64 caractères ; seule son empreinte SHA-256 est stockée.
 * Le jeton peut être régénéré ou révoqué depuis /admin/connexions.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token: raw } = await params;
  const token = raw.replace(/\.ics$/, "");
  if (!/^[0-9a-f]{64}$/.test(token)) return new Response("Not found", { status: 404 });

  const db = serviceClient();
  const { data: cfg } = await db.from("settings").select("ics_feed_token_hash, ics_feed_include_accepted, business_name").eq("id", 1).single();
  if (!cfg?.ics_feed_token_hash || cfg.ics_feed_token_hash !== sha256Hex(token)) return new Response("Not found", { status: 404 });

  const statuses = cfg.ics_feed_include_accepted ? ["accepted", "confirmed", "completed"] : ["confirmed", "completed"];
  const from = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const { data, error } = await db
    .from("bookings")
    .select(`${BOOKING_COLUMNS}, client:clients(first_name, last_name, phone)`)
    .in("status", statuses)
    .gte("ends_at", from)
    .order("starts_at")
    .limit(2000);
  if (error) return new Response("Erreur temporaire", { status: 503 });

  type Row = Booking & { client: { first_name: string; last_name: string; phone: string | null } | null };
  const body = buildCalendar((data as unknown as Row[]).map(bookingToIcsEvent), { name: cfg.business_name || "MWN BARBER", method: "PUBLISH" });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="mwn-barber.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
