/**
 * Découpage d'une recherche en tâches indépendantes (par territoire, par groupe de codes, par fournisseur).
 * Une recherche nationale n'est jamais une requête géante : elle devient une file de tâches
 * départementales, traitées progressivement, reprises en cas d'interruption.
 */
import { getCategory, nafCodesFor, osmSelectorsFor } from "@/domain/categories/catalog";
import { LOCAL_CATEGORY_SLUGS } from "@/domain/categories/target";
import { DEPARTMENTS, departmentsOfRegion, expandCityCodesForSirene, getDepartment } from "@/domain/geo/france";
import { boundingCircle, coverCircle, type LatLon } from "@/domain/geo/geometry";
import type { SearchParams } from "./params";

export type ResultFilterSpec = {
  radius?: { center: LatLon; radiusKm: number };
  polygon?: Array<[number, number]>;
  keyword?: string;
};

export type SireneTaskParams = {
  endpoint: "search" | "near_point";
  query: Record<string, string>;
  filter: ResultFilterSpec;
  categories: string[];
  onlyActive: boolean;
};

export type OsmArea =
  | { kind: "communes"; codes: string[] }
  | { kind: "department"; code: string }
  | { kind: "around"; lat: number; lon: number; radiusM: number }
  | { kind: "poly"; polygon: Array<[number, number]> };

export type OsmTaskParams = {
  area: OsmArea;
  selectors: string[];
  keyword?: string;
  filter: ResultFilterSpec;
  categories: string[];
  /** Secteurs exclus, appliqués aux lieux trouvés par les sélecteurs génériques. */
  excludedCategories?: string[];
};

export type TaskSpec =
  | { provider: "sirene"; label: string; params: SireneTaskParams }
  | { provider: "osm"; label: string; params: OsmTaskParams };

export type SearchPlan = { tasks: TaskSpec[]; limits: string[] };

export const SIRENE_MAX_RADIUS_KM = 50;
const OSM_MAX_RADIUS_KM = 40;
const NAF_CHUNK = 15;
const CODE_CHUNK = 10;

/**
 * Sélecteurs génériques pour « Toutes les activités » et la recherche par mot-clé : commerces, artisans, restauration,
 * hébergement, santé libérale, loisirs marchands et bureaux de professions libérales. Les bureaux administratifs,
 * associatifs ou religieux, les écoles et les équipements publics ne sont pas demandés.
 */
export const ALL_ACTIVITY_SELECTORS = [
  '["shop"]',
  '["craft"]',
  '["office"~"^(estate_agent|lawyer|notary|accountant|tax_advisor|architect|insurance|financial_advisor|surveyor|photographer|travel_agent|cleaning|it|consulting|employment_agency)$"]',
  '["amenity"~"^(restaurant|fast_food|cafe|bar|pub|ice_cream|dentist|doctors|veterinary|pharmacy|driving_school|car_wash|car_rental|vehicle_inspection|spa|music_school|taxi)$"]',
  '["tourism"~"^(hotel|motel|guest_house|chalet|apartment|camp_site|caravan_site)$"]',
  '["healthcare"~"^(dentist|physiotherapist|podiatrist|osteopath|psychotherapist|alternative|optometrist|audiologist|speech_therapist|occupational_therapist|nutrition_counselling)$"]',
  '["leisure"~"^(fitness_centre|sports_centre|dance|escape_game|bowling_alley|sauna|miniature_golf|amusement_arcade)$"]',
];

function chunk<T>(arr: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function planSearch(p: SearchParams): SearchPlan {
  const limits: string[] = [];
  const sireneTasks: TaskSpec[] = [];
  const osmTasks: TaskSpec[] = [];
  const cats = p.allActivities ? [] : p.categories;

  // ─── Codes NAF et sélecteurs OSM ───────────────────────────────────────────
  // « Toutes les activités » = univers des commerces, artisans et indépendants locaux (jamais tout le registre).
  const naf = p.allActivities ? nafCodesFor(LOCAL_CATEGORY_SLUGS, p.excludedCategories) : nafCodesFor(cats, p.excludedCategories);
  const keywordOnly = !p.allActivities && cats.length === 0 && Boolean(p.keyword);
  const nafChunks: Array<string[] | null> = keywordOnly ? [null] : chunk(naf, NAF_CHUNK);
  let selectors = p.allActivities || keywordOnly ? ALL_ACTIVITY_SELECTORS : osmSelectorsFor(cats, p.excludedCategories);

  const withoutOsm = cats.filter((s) => (getCategory(s)?.osm.length ?? 0) === 0);
  if (p.providers.includes("osm") && withoutOsm.length) {
    limits.push(
      `OpenStreetMap ne référence pas de manière fiable : ${withoutOsm.map((s) => getCategory(s)?.label).join(", ")}. Seul le registre SIRENE est interrogé pour ces secteurs.`,
    );
  }
  if (p.providers.includes("sirene") && cats.length > 0 && naf.length === 0) {
    limits.push("Aucun code NAF ne correspond aux secteurs choisis : le registre SIRENE n'est pas interrogé.");
  }
  if (p.allActivities) {
    limits.push("« Tous les commerces & artisans locaux » couvre les commerces, artisans et indépendants locaux ; administrations, écoles, associations, SCI, exploitations agricoles et holdings sont écartées.");
  }

  const useSirene = p.providers.includes("sirene") && (naf.length > 0 || keywordOnly);
  const useOsm = p.providers.includes("osm") && selectors.length > 0;
  if (!useOsm) selectors = [];

  const baseSireneQuery = (): Record<string, string> => {
    const q: Record<string, string> = {};
    if (p.keyword) q.q = p.keyword;
    return q;
  };

  const addSearch = (label: string, area: Record<string, string>, filter: ResultFilterSpec = {}) => {
    if (!useSirene) return;
    for (const codes of nafChunks) {
      const query = { ...baseSireneQuery(), ...area };
      if (codes) query.activite_principale = codes.join(",");
      if (p.onlyActive) query.etat_administratif = "A";
      sireneTasks.push({
        provider: "sirene",
        label: codes && nafChunks.length > 1 ? `${label} · ${codes.length} codes NAF` : label,
        params: { endpoint: "search", query, filter, categories: cats, onlyActive: p.onlyActive },
      });
    }
  };

  const addNearPoint = (label: string, center: LatLon, radiusKm: number, filter: ResultFilterSpec) => {
    if (!useSirene) return;
    for (const codes of nafChunks) {
      const query: Record<string, string> = { lat: center.lat.toFixed(6), long: center.lon.toFixed(6), radius: String(Math.min(radiusKm, SIRENE_MAX_RADIUS_KM)) };
      if (codes) query.activite_principale = codes.join(",");
      sireneTasks.push({
        provider: "sirene",
        label,
        params: { endpoint: "near_point", query, filter: { ...filter, keyword: p.keyword }, categories: cats, onlyActive: p.onlyActive },
      });
    }
  };

  const addOsm = (label: string, area: OsmArea, filter: ResultFilterSpec = {}) => {
    if (!useOsm) return;
    osmTasks.push({ provider: "osm", label, params: { area, selectors, keyword: p.keyword, filter, categories: cats, excludedCategories: p.excludedCategories } });
  };

  const area = p.area;
  switch (area.mode) {
    case "city": {
      // Paris, Lyon et Marseille sont enregistrés par arrondissement dans SIRENE.
      const pairs = area.communes.flatMap((c) => expandCityCodesForSirene([c.code]).map((code) => ({ code, name: c.name })));
      for (const group of chunk(pairs, CODE_CHUNK)) {
        const names = [...new Set(group.map((g) => g.name))].join(", ");
        addSearch(`SIRENE · ${names}`, { code_commune: group.map((g) => g.code).join(",") });
      }
      for (const group of chunk(area.communes, CODE_CHUNK)) {
        addOsm(`OpenStreetMap · ${group.map((c) => c.name).join(", ")}`, { kind: "communes", codes: group.map((c) => c.code) });
      }
      break;
    }
    case "postal_code": {
      for (const codes of chunk(area.postalCodes, CODE_CHUNK)) addSearch(`SIRENE · ${codes.join(", ")}`, { code_postal: codes.join(",") });
      if (useOsm) {
        if (area.communes.length === 0) {
          limits.push("Communes du code postal non résolues : OpenStreetMap n'est pas interrogé.");
        } else {
          for (const group of chunk(area.communes, CODE_CHUNK)) {
            addOsm(`OpenStreetMap · ${group.map((c) => c.name).join(", ")}`, { kind: "communes", codes: group.map((c) => c.code) });
          }
          limits.push("OpenStreetMap est interrogé sur les communes entières desservies par ces codes postaux.");
        }
      }
      break;
    }
    case "department":
    case "region":
    case "france": {
      const depts =
        area.mode === "department"
          ? area.departments.map((c) => getDepartment(c)!).filter(Boolean)
          : area.mode === "region"
            ? area.regions.flatMap((r) => departmentsOfRegion(r))
            : DEPARTMENTS.filter((d) => area.includeOverseas || !d.overseas);
      for (const d of depts) {
        addSearch(`SIRENE · ${d.name} (${d.code})`, { departement: d.code });
        addOsm(`OpenStreetMap · ${d.name} (${d.code})`, { kind: "department", code: d.code });
      }
      if (area.mode === "france") {
        limits.push(`Recherche nationale découpée en ${depts.length} départements, traités progressivement.`);
      }
      break;
    }
    case "radius":
    case "address": {
      const center = area.mode === "radius" ? { lat: area.center.lat, lon: area.center.lon } : { lat: area.address.lat, lon: area.address.lon };
      const label = area.mode === "radius" ? area.center.label : area.address.label;
      const R = area.radiusKm;
      const filter: ResultFilterSpec = { radius: { center, radiusKm: R } };
      const sCells = coverCircle(center, R, SIRENE_MAX_RADIUS_KM);
      sCells.forEach((c, i) => addNearPoint(sCells.length > 1 ? `SIRENE · ${label} (zone ${i + 1}/${sCells.length})` : `SIRENE · ${R} km autour de ${label}`, c, Math.min(R, SIRENE_MAX_RADIUS_KM), filter));
      const oCells = coverCircle(center, R, OSM_MAX_RADIUS_KM);
      oCells.forEach((c, i) =>
        addOsm(
          oCells.length > 1 ? `OpenStreetMap · ${label} (zone ${i + 1}/${oCells.length})` : `OpenStreetMap · ${R} km autour de ${label}`,
          { kind: "around", lat: c.lat, lon: c.lon, radiusM: Math.round(Math.min(R, OSM_MAX_RADIUS_KM) * 1000) },
          filter,
        ),
      );
      if (sCells.length > 1) limits.push(`Rayon supérieur à ${SIRENE_MAX_RADIUS_KM} km : zone couverte par ${sCells.length} cercles SIRENE, résultats filtrés à ${R} km.`);
      break;
    }
    case "polygon": {
      const { center, radiusKm } = boundingCircle(area.polygon);
      const filter: ResultFilterSpec = { polygon: area.polygon };
      const cells = coverCircle(center, Math.max(radiusKm, 0.5), SIRENE_MAX_RADIUS_KM);
      cells.forEach((c, i) => addNearPoint(`SIRENE · ${area.label} (${i + 1}/${cells.length})`, c, Math.min(Math.max(radiusKm, 0.5) + 0.5, SIRENE_MAX_RADIUS_KM), filter));
      addOsm(`OpenStreetMap · ${area.label}`, { kind: "poly", polygon: area.polygon }, filter);
      break;
    }
  }

  if (useSirene && sireneTasks.some((t) => t.provider === "sirene" && t.params.endpoint === "near_point") && p.keyword) {
    limits.push("Recherche par rayon : le mot-clé est appliqué au nom des établissements après récupération.");
  }

  // Alterner les fournisseurs pour que chacun progresse, même si l'autre est lent ou indisponible.
  // OpenStreetMap passe en premier : c'est la source qui apporte téléphones et sites, et le plafond de résultats
  // ne doit pas être atteint avant qu'elle ait été interrogée.
  const tasks: TaskSpec[] = [];
  const n = Math.max(sireneTasks.length, osmTasks.length);
  for (let i = 0; i < n; i++) {
    if (osmTasks[i]) tasks.push(osmTasks[i]!);
    if (sireneTasks[i]) tasks.push(sireneTasks[i]!);
  }
  return { tasks, limits };
}
