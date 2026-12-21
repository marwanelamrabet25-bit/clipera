import "server-only";
import { distanceKm, geocode, normalizeCity } from "@/lib/geo";
import type { Settings } from "@/lib/types";

export type TravelCheck =
  | { ok: true; latitude: number | null; longitude: number | null; distanceKm: number | null; verified: boolean }
  | { ok: false; reason: "out_of_area" | "address_not_found"; distanceKm?: number };

/**
 * Vérifie qu'une adresse est dans la zone de déplacement.
 * - commune listée dans « communes acceptées » : toujours acceptée ;
 * - sinon, si un rayon est défini : la distance doit être inférieure au rayon ;
 * - service de géocodage indisponible : la demande passe, marquée « distance non vérifiée ».
 */
export async function checkTravel(
  s: Pick<Settings, "travel_radius_km" | "travel_accepted_cities" | "base_latitude" | "base_longitude">,
  address: { line: string; postalCode: string; city: string },
): Promise<TravelCheck> {
  const listed = s.travel_accepted_cities.some((c) => normalizeCity(c) === normalizeCity(address.city));
  const geo = await geocode(address.line, address.postalCode, address.city);
  const base = s.base_latitude != null && s.base_longitude != null ? { lat: s.base_latitude, lng: s.base_longitude } : null;
  const dist = geo && base ? Math.round(distanceKm(base, { lat: geo.latitude, lng: geo.longitude }) * 10) / 10 : null;

  if (listed) return { ok: true, latitude: geo?.latitude ?? null, longitude: geo?.longitude ?? null, distanceKm: dist, verified: true };
  const radius = s.travel_radius_km != null ? Number(s.travel_radius_km) : null;
  const restricted = radius != null || s.travel_accepted_cities.length > 0;
  if (!restricted) return { ok: true, latitude: geo?.latitude ?? null, longitude: geo?.longitude ?? null, distanceKm: dist, verified: geo != null };
  if (dist == null) {
    // Sans rayon (liste de communes seule), une commune non listée est hors zone.
    if (radius == null) return { ok: false, reason: "out_of_area" };
    return { ok: true, latitude: null, longitude: null, distanceKm: null, verified: false };
  }
  if (radius != null && dist <= radius) return { ok: true, latitude: geo!.latitude, longitude: geo!.longitude, distanceKm: dist, verified: true };
  return { ok: false, reason: "out_of_area", distanceKm: dist };
}
