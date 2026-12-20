import "server-only";

/**
 * Référentiels géographiques officiels :
 *  - API Découpage administratif (geo.api.gouv.fr) : communes, codes postaux, centres.
 *  - Service de géocodage de la Géoplateforme IGN (data.geopf.fr/geocodage), successeur de l'API Adresse.
 * Aucune clé n'est nécessaire. URL configurables (GEO_API_URL, GEOCODER_URL).
 * Statut de vérification : voir docs/SOURCES.md (formats à confirmer lors du premier appel réel si
 * l'accès réseau à ces hôtes n'était pas disponible pendant le développement).
 */
import { z } from "zod";
import { requestJson } from "./http";

const GEO_API = (process.env.GEO_API_URL || "https://geo.api.gouv.fr").replace(/\/$/, "");
const GEOCODER = (process.env.GEOCODER_URL || "https://data.geopf.fr/geocodage").replace(/\/$/, "");

const CommuneApi = z.object({
  nom: z.string(),
  code: z.string(),
  codesPostaux: z.array(z.string()).default([]),
  codeDepartement: z.string().optional(),
  population: z.number().optional(),
  centre: z.object({ coordinates: z.tuple([z.number(), z.number()]) }).optional(),
});

export type CommuneSuggestion = {
  code: string;
  name: string;
  postalCodes: string[];
  departmentCode?: string;
  population?: number;
  lat?: number;
  lon?: number;
};

function toSuggestion(c: z.infer<typeof CommuneApi>): CommuneSuggestion {
  return {
    code: c.code,
    name: c.nom,
    postalCodes: c.codesPostaux.slice(0, 60),
    departmentCode: c.codeDepartement,
    population: c.population,
    lon: c.centre?.coordinates[0],
    lat: c.centre?.coordinates[1],
  };
}

const FIELDS = "nom,code,codesPostaux,codeDepartement,population,centre";

export async function searchCommunes(query: string, limit = 8): Promise<CommuneSuggestion[]> {
  const q = query.trim();
  if (!q) return [];
  const url = /^\d{5}$/.test(q)
    ? `${GEO_API}/communes?codePostal=${q}&fields=${FIELDS}`
    : `${GEO_API}/communes?nom=${encodeURIComponent(q)}&fields=${FIELDS}&boost=population&limit=${limit}`;
  const data = await requestJson<unknown>(url, { provider: "geo", timeoutMs: 8000, retries: 1, minIntervalMs: 100 });
  const parsed = z.array(CommuneApi).safeParse(data);
  if (!parsed.success) return [];
  return parsed.data.slice(0, /^\d{5}$/.test(q) ? 60 : limit).map(toSuggestion);
}

export async function communesForPostalCode(postalCode: string): Promise<CommuneSuggestion[]> {
  if (!/^\d{5}$/.test(postalCode)) return [];
  return searchCommunes(postalCode);
}

const GeocodeApi = z.object({
  features: z
    .array(
      z.object({
        geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
        properties: z.object({
          label: z.string(),
          score: z.number().optional(),
          type: z.string().optional(),
          postcode: z.string().optional(),
          citycode: z.string().optional(),
          city: z.string().optional(),
        }),
      }),
    )
    .default([]),
});

export type AddressSuggestion = { label: string; lat: number; lon: number; postcode?: string; citycode?: string; city?: string; type?: string; score?: number };

export async function geocodeAddress(query: string, limit = 6): Promise<AddressSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = `${GEOCODER}/search?q=${encodeURIComponent(q)}&limit=${limit}`;
  const data = await requestJson<unknown>(url, { provider: "geocoder", timeoutMs: 8000, retries: 1, minIntervalMs: 100 });
  const parsed = GeocodeApi.safeParse(data);
  if (!parsed.success) return [];
  return parsed.data.features.map((f) => ({
    label: f.properties.label,
    lon: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
    postcode: f.properties.postcode,
    citycode: f.properties.citycode,
    city: f.properties.city,
    type: f.properties.type,
    score: f.properties.score,
  }));
}
