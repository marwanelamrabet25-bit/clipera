import { describe, expect, it } from "vitest";
import { priceFor } from "@/lib/offer";
import type { Promotion, Service } from "@/lib/types";

// Mêmes valeurs que la configuration initiale (supabase/migrations/…_initial_data.sql).
const service: Service = { id: "svc", name: "Coupe homme", description: null, duration_minutes: 30, price_cents: 1000, active: true, sort_order: 0 };
const launch: Promotion = {
  id: "promo", service_id: "svc", label: "Offre de lancement", price_cents: 500,
  starts_at: null, ends_at: "2027-01-04T23:00:00.000Z", // 5 janvier 2027 à 00h00, heure de Paris
  active: true, applies_on: "appointment",
};
const now = new Date("2026-12-21T10:00:00Z");

describe("tarif de la coupe homme", () => {
  it("applique l'offre de lancement à 5 € jusqu'au 4 janvier inclus", () => {
    const o = priceFor(service, [launch], new Date("2027-01-04T17:30:00Z"), now);
    expect(o.priceCents).toBe(500);
    expect(o.regularPriceCents).toBe(1000);
    expect(o.promotion?.label).toBe("Offre de lancement");
  });

  it("repasse automatiquement à 10 € après la date de fin", () => {
    const o = priceFor(service, [launch], new Date("2027-01-05T08:00:00Z"), now);
    expect(o.priceCents).toBe(1000);
    expect(o.promotion).toBeNull();
    // La fin est exclusive : à minuit pile, c'est déjà le tarif normal.
    expect(priceFor(service, [launch], new Date("2027-01-04T23:00:00Z"), now).priceCents).toBe(1000);
  });

  it("dépend de la date du rendez-vous, pas de la date de la demande (réglage par défaut)", () => {
    const later = new Date("2027-01-20T10:00:00Z");
    expect(priceFor(service, [launch], new Date("2027-01-03T09:00:00Z"), later).priceCents).toBe(500);
    expect(priceFor(service, [launch], new Date("2027-01-10T09:00:00Z"), now).priceCents).toBe(1000);
  });

  it("peut dépendre de la date de la demande si l'offre est réglée ainsi", () => {
    const onRequest = { ...launch, applies_on: "request" as const };
    expect(priceFor(service, [onRequest], new Date("2027-02-10T09:00:00Z"), now).priceCents).toBe(500);
    expect(priceFor(service, [onRequest], new Date("2027-01-03T09:00:00Z"), new Date("2027-01-06T09:00:00Z")).priceCents).toBe(1000);
  });

  it("ignore une offre désactivée, pas encore commencée ou liée à une autre prestation", () => {
    const at = new Date("2027-01-02T09:00:00Z");
    expect(priceFor(service, [{ ...launch, active: false }], at, now).priceCents).toBe(1000);
    expect(priceFor(service, [{ ...launch, starts_at: "2027-01-03T00:00:00Z" }], at, now).priceCents).toBe(1000);
    expect(priceFor(service, [{ ...launch, service_id: "autre" }], at, now).priceCents).toBe(1000);
  });

  it("suit le tarif normal modifié par l'administrateur", () => {
    const o = priceFor({ ...service, price_cents: 1200 }, [], new Date("2027-03-01T09:00:00Z"), now);
    expect(o.priceCents).toBe(1200);
  });
});
