import "server-only";
import { env } from "@/lib/env";

export type GeocodeResult = { latitude: number; longitude: number; label: string; city: string; postcode: string; score: number };

/**
 * Géocodage d'une adresse française via le service public de l'IGN (Géoplateforme, sans clé).
 * Renvoie null si l'adresse n'est pas trouvée avec une confiance suffisante, ou si le service ne répond pas.
 */
export async function geocode(address: string, postcode: string, city: string): Promise<GeocodeResult | null> {
  const url = new URL(env.geocoderUrl());
  url.searchParams.set("q", `${address} ${postcode} ${city}`);
  url.searchParams.set("index", "address");
  url.searchParams.set("limit", "1");
  url.searchParams.set("postcode", postcode);
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      features?: { geometry: { coordinates: [number, number] }; properties: { label: string; city: string; postcode: string; score: number } }[];
    };
    const f = data.features?.[0];
    if (!f || f.properties.score < 0.45) return null;
    return {
      longitude: f.geometry.coordinates[0],
      latitude: f.geometry.coordinates[1],
      label: f.properties.label,
      city: f.properties.city,
      postcode: f.properties.postcode,
      score: f.properties.score,
    };
  } catch {
    return null;
  }
}

/** Distance à vol d'oiseau en kilomètres (formule de haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function normalizeCity(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^(saint|sainte)\b/, (m) => (m === "saint" ? "st" : "ste"))
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Géocode une adresse saisie en une ligne (« 12 rue …, 25510 Ville ») : le code postal est repéré s'il est présent. */
export async function geocodeLine(line: string): Promise<GeocodeResult | null> {
  const m = line.match(/\b(\d{5})\b\s*(.*)$/);
  if (!m) return null;
  const street = line.slice(0, m.index).replace(/[,\s]+$/, "");
  return geocode(street, m[1]!, m[2]!.replace(/^[,\s]+/, "") || "");
}
