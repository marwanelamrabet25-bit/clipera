import type { Promotion, Service } from "@/lib/types";

export type Offer = {
  service: Service;
  priceCents: number;
  regularPriceCents: number;
  promotion: Promotion | null;
};

function promoApplies(p: Promotion, appointmentAt: Date, now: Date): boolean {
  if (!p.active) return false;
  const at = p.applies_on === "request" ? now : appointmentAt;
  if (p.starts_at && new Date(p.starts_at) > at) return false;
  if (p.ends_at && new Date(p.ends_at) <= at) return false;
  return true;
}

/** Prix applicable à un rendez-vous (même règle que private.price_for en base). */
export function priceFor(service: Service, promotions: Promotion[], appointmentAt: Date, now = new Date()): Offer {
  const applicable = promotions
    .filter((p) => p.service_id === service.id && promoApplies(p, appointmentAt, now))
    .sort((a, b) => a.price_cents - b.price_cents);
  const promo = applicable[0] ?? null;
  return {
    service,
    priceCents: promo ? promo.price_cents : service.price_cents,
    regularPriceCents: service.price_cents,
    promotion: promo,
  };
}
