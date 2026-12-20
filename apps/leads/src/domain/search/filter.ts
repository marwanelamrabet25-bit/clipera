/** Filtres géographiques et textuels appliqués après récupération (zones découpées, mots-clés). */
import type { NormalizedRecord } from "@/domain/companies/types";
import { distanceKm, pointInPolygon } from "@/domain/geo/geometry";
import { foldAccents } from "@/domain/normalize/text";
import type { ResultFilterSpec } from "./plan";

export type FilterVerdict = { keep: true; distanceKm?: number } | { keep: false; reason: "outside_zone" | "no_coordinates" | "keyword" };

export function applyResultFilter(rec: NormalizedRecord, f: ResultFilterSpec): FilterVerdict {
  let dist: number | undefined;
  if (f.radius || f.polygon) {
    if (rec.lat == null || rec.lon == null) return { keep: false, reason: "no_coordinates" };
    const p = { lat: rec.lat, lon: rec.lon };
    if (f.radius) {
      dist = distanceKm(f.radius.center, p);
      if (dist > f.radius.radiusKm) return { keep: false, reason: "outside_zone" };
    }
    if (f.polygon && !pointInPolygon(p, f.polygon)) return { keep: false, reason: "outside_zone" };
  }
  if (f.keyword) {
    const needle = foldAccents(f.keyword).toLowerCase();
    const hay = foldAccents([rec.name, rec.brandName, rec.legalName, rec.categoryLabel, rec.nafLabel, ...(rec.osmTags ?? [])].filter(Boolean).join(" ")).toLowerCase();
    if (!needle.split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return { keep: false, reason: "keyword" };
  }
  return dist === undefined ? { keep: true } : { keep: true, distanceKm: Math.round(dist * 100) / 100 };
}
