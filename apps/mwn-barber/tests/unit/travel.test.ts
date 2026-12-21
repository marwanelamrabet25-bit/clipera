import { afterEach, describe, expect, it, vi } from "vitest";
import { checkTravel } from "@/lib/travel";
import { geocodeLine } from "@/lib/geo";

// Le service de géocodage est simulé : aucun appel réseau pendant les tests.
function mockGeocoder(result: { lat: number; lng: number; city: string; score?: number } | null | "down") {
  const fn = vi.fn(async (url: URL | string) => {
    void url;
    if (result === "down") throw new Error("ECONNREFUSED");
    const features = result
      ? [{ geometry: { coordinates: [result.lng, result.lat] }, properties: { label: "x", city: result.city, postcode: "25510", score: result.score ?? 0.9 } }]
      : [];
    return new Response(JSON.stringify({ features }), { status: 200, headers: { "content-type": "application/json" } });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}
afterEach(() => vi.unstubAllGlobals());

const base = { base_latitude: 47.2215, base_longitude: 6.5383 };
const address = { line: "1 rue Test", postalCode: "25510", city: "Ailleurs" };

describe("zone de déplacement à domicile", () => {
  it("accepte une adresse dans le rayon et refuse au-delà", async () => {
    mockGeocoder({ lat: 47.25, lng: 6.6, city: "Proche" });
    const near = await checkTravel({ ...base, travel_radius_km: 15, travel_accepted_cities: [] }, address);
    expect(near).toMatchObject({ ok: true, verified: true });

    mockGeocoder({ lat: 47.238, lng: 6.0243, city: "Besançon" });
    const far = await checkTravel({ ...base, travel_radius_km: 15, travel_accepted_cities: [] }, address);
    expect(far).toMatchObject({ ok: false, reason: "out_of_area" });
  });

  it("accepte toujours une commune de la liste, même hors rayon", async () => {
    mockGeocoder({ lat: 47.238, lng: 6.0243, city: "Besançon" });
    const r = await checkTravel({ ...base, travel_radius_km: 15, travel_accepted_cities: ["Besancon"] }, { ...address, city: "Besançon" });
    expect(r.ok).toBe(true);
  });

  it("avec une liste de communes seule, refuse une commune non listée", async () => {
    mockGeocoder({ lat: 47.25, lng: 6.6, city: "Proche" });
    const r = await checkTravel({ ...base, travel_radius_km: null, travel_accepted_cities: ["Orchamps-Vennes"] }, address);
    expect(r).toMatchObject({ ok: false, reason: "out_of_area" });
  });

  it("laisse passer la demande, marquée non vérifiée, si le géocodage est indisponible", async () => {
    mockGeocoder("down");
    const r = await checkTravel({ ...base, travel_radius_km: 15, travel_accepted_cities: [] }, address);
    expect(r).toEqual({ ok: true, latitude: null, longitude: null, distanceKm: null, verified: false });
  });

  it("écarte un résultat de géocodage trop incertain", async () => {
    mockGeocoder({ lat: 47.25, lng: 6.6, city: "Proche", score: 0.2 });
    const r = await checkTravel({ ...base, travel_radius_km: 15, travel_accepted_cities: [] }, address);
    expect(r).toMatchObject({ ok: true, verified: false });
  });
});

describe("adresse saisie en une ligne", () => {
  it("repère le code postal et la commune", async () => {
    const fn = mockGeocoder({ lat: 47.2157, lng: 6.5405, city: "Pierrefontaine-les-Varans" });
    const r = await geocodeLine("2 Grande Rue, 25510 Pierrefontaine-les-Varans");
    expect(r?.latitude).toBeCloseTo(47.2157);
    const url = new URL(String(fn.mock.calls[0]![0]));
    expect(url.searchParams.get("postcode")).toBe("25510");
    expect(url.searchParams.get("q")).toBe("2 Grande Rue 25510 Pierrefontaine-les-Varans");
  });
  it("ne fait aucun appel sans code postal", async () => {
    const fn = mockGeocoder(null);
    expect(await geocodeLine("2 Grande Rue")).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });
});
