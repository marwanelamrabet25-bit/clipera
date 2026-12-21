import "server-only";
import { serviceClient } from "@/lib/supabase/service";
import { slotsForRange, type BusyRange, type OpeningRange } from "@/lib/slots";
import { addDaysYmd, localYmd } from "@/lib/time";
import { priceFor } from "@/lib/offer";
import type { LocationType, Promotion, Service, Settings } from "@/lib/types";

export type PublicConfig = {
  settings: Pick<Settings, "business_name" | "public_location_label" | "booking_enabled" | "home_service_enabled" | "travel_radius_km" | "travel_fee_cents" | "travel_minutes" | "max_advance_days" | "min_notice_minutes" | "slot_interval_minutes" | "buffer_minutes" | "timezone" | "travel_accepted_cities">;
  services: Service[];
  promotions: Promotion[];
  hasOpeningHours: boolean;
};

const PUBLIC_SETTINGS = "business_name, public_location_label, booking_enabled, home_service_enabled, travel_radius_km, travel_fee_cents, travel_minutes, max_advance_days, min_notice_minutes, slot_interval_minutes, buffer_minutes, timezone, travel_accepted_cities";

/** Configuration publique (aucune donnée privée : ni adresse, ni rendez-vous). */
export async function publicConfig(): Promise<PublicConfig> {
  const db = serviceClient();
  const [s, svc, promo, hours] = await Promise.all([
    db.from("settings").select(PUBLIC_SETTINGS).eq("id", 1).single(),
    db.from("services").select("id, name, description, duration_minutes, price_cents, active, sort_order").eq("active", true).order("sort_order"),
    db.from("promotions").select("id, service_id, label, price_cents, starts_at, ends_at, active, applies_on").eq("active", true),
    db.from("opening_hours").select("id", { count: "exact", head: true }),
  ]);
  if (s.error) throw new Error(s.error.message);
  return {
    settings: s.data as PublicConfig["settings"],
    services: (svc.data ?? []) as Service[],
    promotions: (promo.data ?? []) as Promotion[],
    hasOpeningHours: (hours.count ?? 0) > 0,
  };
}

export type DayAvailability = { date: string; slots: { start: string; label: string; priceCents: number; promo: boolean }[] };

/** Créneaux libres pour une prestation et un lieu, sur une période. */
export async function availability(params: { serviceId: string; location: LocationType; fromYmd?: string; days: number }): Promise<DayAvailability[]> {
  const db = serviceClient();
  const cfg = await publicConfig();
  const service = cfg.services.find((x) => x.id === params.serviceId);
  if (!service || !cfg.settings.booking_enabled) return [];
  if (params.location === "home" && !cfg.settings.home_service_enabled) return [];

  const now = new Date();
  const earliest = new Date(now.getTime() + cfg.settings.min_notice_minutes * 60_000);
  const latest = new Date(now.getTime() + cfg.settings.max_advance_days * 86400_000);
  const today = localYmd(now);
  const from = params.fromYmd && params.fromYmd > today ? params.fromYmd : today;
  const lastDay = localYmd(latest);
  const days = Math.max(0, Math.min(params.days, Math.round((Date.parse(lastDay) - Date.parse(from)) / 86400_000) + 1));
  if (days === 0) return [];

  const rangeFrom = new Date(Date.parse(`${from}T00:00:00Z`) - 86400_000);
  const rangeTo = new Date(Date.parse(`${addDaysYmd(from, days)}T00:00:00Z`) + 86400_000);
  const [hours, busy] = await Promise.all([
    db.from("opening_hours").select("weekday, start_time, end_time"),
    db.rpc("busy_ranges", { p_from: rangeFrom.toISOString(), p_to: rangeTo.toISOString() }),
  ]);
  if (busy.error) throw new Error(busy.error.message);

  const opening: OpeningRange[] = (hours.data ?? []).map((h) => ({ weekday: h.weekday, start: h.start_time, end: h.end_time }));
  const ranges: BusyRange[] = ((busy.data ?? []) as { kind: BusyRange["kind"]; starts_at: string; ends_at: string }[]).map((r) => ({
    kind: r.kind, start: new Date(r.starts_at), end: new Date(r.ends_at),
  }));

  const result = slotsForRange(from, days, opening, ranges, {
    tz: cfg.settings.timezone,
    durationMinutes: service.duration_minutes,
    intervalMinutes: cfg.settings.slot_interval_minutes,
    bufferMinutes: cfg.settings.buffer_minutes,
    travelMinutes: params.location === "home" ? cfg.settings.travel_minutes : 0,
    earliest,
    latest,
  });
  return result.map((d) => ({
    date: d.date,
    slots: d.slots.map((s) => {
      const offer = priceFor(service, cfg.promotions, new Date(s.start), now);
      return { ...s, priceCents: offer.priceCents, promo: offer.promotion != null };
    }),
  }));
}
