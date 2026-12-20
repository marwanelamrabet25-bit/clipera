/**
 * OpenStreetMap (Overpass API) : construction des requêtes et transformation des éléments.
 * Pur et testable. Données © contributeurs OpenStreetMap, licence ODbL (attribution obligatoire).
 */
import { categoryForOsmTags } from "@/domain/categories/catalog";
import type { NormalizedRecord } from "@/domain/companies/types";
import { departmentFromPostalCode, regionOfDepartment } from "@/domain/geo/france";
import { distanceKm, pointInPolygon } from "@/domain/geo/geometry";
import { normalizeEmail, normalizePhone, parseWebsite, socialHandle, type SocialNetwork } from "@/domain/normalize/contact";
import { applyResultFilter } from "@/domain/search/filter";
import type { OsmTaskParams } from "@/domain/search/plan";

export type OsmElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const MAX_ELEMENTS = 8000;

/**
 * Zone de la requête. Rayon et polygone passent par un rectangle englobant global ([bbox:…]), qui exploite l'index
 * spatial d'Overpass : un filtre (around:…) répété sur chaque sélecteur dépassait le délai sur 10 km. La forme exacte
 * (cercle, polygone) est appliquée ensuite, à la transformation des éléments.
 */
function areaStatement(area: OsmTaskParams["area"]): { prefix: string; filter: string; bbox?: string } {
  switch (area.kind) {
    case "communes": {
      const parts = area.codes.map((c) => `area["ref:INSEE"="${c}"]["boundary"="administrative"];`).join("");
      return { prefix: `(${parts})->.zone;`, filter: "(area.zone)" };
    }
    case "department":
      return { prefix: `area["ref:INSEE"="${area.code}"]["boundary"="administrative"]->.zone;`, filter: "(area.zone)" };
    case "around": {
      const dLat = area.radiusM / 111_320;
      const dLon = area.radiusM / (111_320 * Math.max(Math.cos((area.lat * Math.PI) / 180), 0.01));
      return { prefix: "", filter: "", bbox: bboxOf([area.lat - dLat, area.lon - dLon, area.lat + dLat, area.lon + dLon]) };
    }
    case "poly": {
      const lats = area.polygon.map(([la]) => la);
      const lons = area.polygon.map(([, lo]) => lo);
      return { prefix: "", filter: "", bbox: bboxOf([Math.min(...lats), Math.min(...lons), Math.max(...lats), Math.max(...lons)]) };
    }
  }
}

const bboxOf = ([s, w, n, e]: [number, number, number, number]) => `${s.toFixed(6)},${w.toFixed(6)},${n.toFixed(6)},${e.toFixed(6)}`;

/** L'élément est-il dans la forme exacte de la zone interrogée (cercle ou polygone) ? */
function insideTaskArea(area: OsmTaskParams["area"], lat: number, lon: number): boolean {
  if (area.kind === "around") return distanceKm({ lat: area.lat, lon: area.lon }, { lat, lon }) <= area.radiusM / 1000;
  if (area.kind === "poly") return pointInPolygon({ lat, lon }, area.polygon);
  return true;
}

/** Les sélecteurs viennent exclusivement du catalogue interne ; le mot-clé est réduit à un motif sûr. */
export function buildOverpassQuery(params: OsmTaskParams, opts: { timeoutSec?: number; nameRegex?: boolean } = {}): string {
  const safeSelectors = params.selectors.filter((s) => /^(\["[a-z:_]+"(="[a-z_;]+"|~"[a-z_|^$()]+")?\])+$/.test(s));
  const { prefix, filter, bbox } = areaStatement(params.area);
  let nameFilter = "";
  if (opts.nameRegex && params.keyword) {
    const words = params.keyword.split(/\s+/).filter(Boolean).map((w) => w.replace(/[^\p{L}\p{N}'’&-]/gu, "."));
    if (words.length) nameFilter = `["name"~"${words.join(".*")}",i]`;
  }
  const body = safeSelectors.map((s) => `nwr${s}["name"]${nameFilter}${filter};`).join("");
  const settings = `[out:json][timeout:${opts.timeoutSec ?? 120}]${bbox ? `[bbox:${bbox}]` : ""};`;
  return `${settings}${prefix}(${body});out tags center qt ${MAX_ELEMENTS};`;
}

const PHONE_KEYS = ["phone", "contact:phone", "contact:mobile", "mobile"];
const EMAIL_KEYS = ["email", "contact:email"];
const WEBSITE_KEYS = ["website", "contact:website", "url"];
const SOCIAL_KEYS: Array<[string, SocialNetwork, string]> = [
  ["contact:facebook", "facebook", "https://www.facebook.com/"],
  ["facebook", "facebook", "https://www.facebook.com/"],
  ["contact:instagram", "instagram", "https://www.instagram.com/"],
  ["instagram", "instagram", "https://www.instagram.com/"],
  ["contact:linkedin", "linkedin", "https://www.linkedin.com/company/"],
  ["contact:tiktok", "tiktok", "https://www.tiktok.com/@"],
  ["contact:youtube", "youtube", "https://www.youtube.com/@"],
  ["contact:twitter", "x", "https://x.com/"],
  ["contact:pinterest", "pinterest", "https://www.pinterest.fr/"],
];
const KEPT_TAG_KEYS = ["amenity", "shop", "craft", "office", "tourism", "healthcare", "leisure", "cuisine", "brand", "opening_hours", "wheelchair"];

const splitValues = (v: string | undefined) => (v ? v.split(/\s*;\s*/).filter(Boolean) : []);

export type OsmMapOutcome = {
  records: NormalizedRecord[];
  excluded: { unnamed: number; closed: number; outside: number; keyword: number; offTarget: number };
};

export function mapOsmElements(elements: readonly OsmElement[], params: OsmTaskParams, fetchedAt: string): OsmMapOutcome {
  const excluded = { unnamed: 0, closed: 0, outside: 0, keyword: 0, offTarget: 0 };
  const excludedSlugs = new Set(params.excludedCategories ?? []);
  const records: NormalizedRecord[] = [];
  const singleCommune = params.area.kind === "communes" && params.area.codes.length === 1 ? params.area.codes[0] : undefined;

  for (const el of elements) {
    const t = el.tags ?? {};
    const name = (t.name || t.brand || "").trim();
    if (!name) {
      excluded.unnamed++;
      continue;
    }
    // Lieux signalés comme fermés ou désaffectés dans OpenStreetMap
    if (t["disused:shop"] || t["disused:amenity"] || t["was:shop"] || t.opening_hours === "closed" || t["abandoned:shop"]) {
      excluded.closed++;
      continue;
    }
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    const osmId = `${el.type}/${el.id}`;
    const postal = t["addr:postcode"] && /^\d{5}$/.test(t["addr:postcode"]) ? t["addr:postcode"] : undefined;
    const dept = params.area.kind === "department" ? params.area.code : departmentFromPostalCode(postal) ?? undefined;
    const cat = categoryForOsmTags(t, params.categories);
    if (cat && excludedSlugs.has(cat.slug)) {
      excluded.offTarget++;
      continue;
    }

    const phones = [...new Set(PHONE_KEYS.flatMap((k) => splitValues(t[k])).map((p) => normalizePhone(p)).filter((p): p is string => Boolean(p)))];
    const emails = [...new Set(EMAIL_KEYS.flatMap((k) => splitValues(t[k])).map((e) => normalizeEmail(e)).filter((e): e is string => Boolean(e)))];

    let website: NormalizedRecord["website"];
    let websiteNotOfficial: NormalizedRecord["websiteNotOfficial"];
    const socials: NormalizedRecord["socials"] = [];
    const addSocial = (network: SocialNetwork, url: string) => {
      if (!socials.some((s) => s.url === url)) socials.push({ network, url, handle: socialHandle(url) });
    };

    for (const k of WEBSITE_KEYS) {
      for (const v of splitValues(t[k])) {
        const p = parseWebsite(v);
        if (!p) continue;
        if (p.kind === "site" && !website) website = { url: p.url, domain: p.domain };
        else if (p.kind === "social" && p.network) {
          addSocial(p.network, p.url);
          websiteNotOfficial ??= { url: p.url, kind: "social" };
        } else if (p.kind === "directory") websiteNotOfficial ??= { url: p.url, kind: "directory" };
      }
    }
    for (const [key, network, base] of SOCIAL_KEYS) {
      for (const v of splitValues(t[key])) {
        const raw = /^https?:\/\//i.test(v) || v.includes(".com/") || v.includes(".fr/") ? v : `${base}${v.replace(/^@/, "")}`;
        const p = parseWebsite(raw);
        if (p?.kind === "social" && p.network === network) addSocial(network, p.url);
      }
    }

    const street = [t["addr:housenumber"], t["addr:street"] || t["addr:place"]].filter(Boolean).join(" ").trim();
    const rec: NormalizedRecord = {
      provider: "osm",
      externalId: osmId,
      sourceUrl: `https://www.openstreetmap.org/${osmId}`,
      fetchedAt,
      osmId,
      name,
      brandName: t.brand && t.brand !== name ? t.brand : undefined,
      osmTags: KEPT_TAG_KEYS.filter((k) => t[k] && ["amenity", "shop", "craft", "office", "tourism", "healthcare", "leisure"].includes(k)).map((k) => `${k}=${t[k]}`),
      categorySlug: cat?.slug,
      categoryLabel: cat?.label,
      addressLine: street || undefined,
      postalCode: postal,
      city: t["addr:city"] || undefined,
      cityCode: singleCommune,
      departmentCode: dept,
      regionCode: regionOfDepartment(dept) ?? undefined,
      lat,
      lon,
      adminStatus: "unknown",
      website,
      websiteNotOfficial: website ? undefined : websiteNotOfficial,
      phones,
      emails,
      socials,
      payload: Object.fromEntries(KEPT_TAG_KEYS.filter((k) => t[k]).map((k) => [k, t[k]])),
    };

    if (lat != null && lon != null && !insideTaskArea(params.area, lat, lon)) {
      excluded.outside++;
      continue;
    }
    const verdict = applyResultFilter(rec, { ...params.filter, keyword: params.keyword ?? params.filter.keyword });
    if (!verdict.keep) {
      if (verdict.reason === "keyword") excluded.keyword++;
      else excluded.outside++;
      continue;
    }
    if (verdict.distanceKm !== undefined) rec.distanceKm = verdict.distanceKm;
    records.push(rec);
  }
  return { records, excluded };
}

export const OSM_MAX_ELEMENTS = MAX_ELEMENTS;
