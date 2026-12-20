import "server-only";

/**
 * Connecteur SIRENE via l'API officielle « Recherche d'entreprises » (DINUM / data.gouv.fr).
 * Documentation : https://recherche-entreprises.api.gouv.fr/docs/ — OpenAPI vérifiée le 20/12/2026.
 *   GET /search      : 25 résultats par page max, filtres géographiques en listes séparées par des virgules.
 *   GET /near_point  : rayon ≤ 50 km.
 *   Limite annoncée : 7 requêtes/s par IP (non garantie) ; 429 + Retry-After en cas de dépassement.
 * Aucune clé n'est nécessaire. Les données des dirigeants ne sont pas demandées (minimisation).
 * Les unités en opposition à la prospection commerciale ou à diffusion partielle sont exclues.
 */
import { mapSireneResult, type SireneMapOutcome, type SireneResult } from "@/domain/providers/sirene-map";
import type { SireneTaskParams } from "@/domain/search/plan";
import { requestJson } from "./http";

export const SIRENE_BASE = "https://recherche-entreprises.api.gouv.fr";
export const SIRENE_PER_PAGE = 25;

type SireneResponse = {
  results?: SireneResult[];
  total_results?: number;
  page?: number;
  per_page?: number;
  total_pages?: number;
};

export type SirenePage = SireneMapOutcome & {
  page: number;
  totalPages: number;
  totalResults: number;
  url: string;
};

export function buildSireneUrl(params: SireneTaskParams, page: number): string {
  const q = new URLSearchParams(params.query);
  q.set("page", String(page));
  q.set("per_page", String(SIRENE_PER_PAGE));
  q.set("limite_matching_etablissements", "100");
  q.set("minimal", "true");
  q.set("include", "siege,complements,matching_etablissements");
  return `${SIRENE_BASE}/${params.endpoint}?${q.toString()}`;
}

export async function fetchSirenePage(params: SireneTaskParams, page: number): Promise<SirenePage> {
  const url = buildSireneUrl(params, page);
  const data = await requestJson<SireneResponse>(url, {
    provider: "sirene",
    timeoutMs: 15000,
    retries: 2,
    minIntervalMs: 220, // ≈ 4,5 requêtes/s, sous la limite annoncée de 7/s
  });
  const results = Array.isArray(data.results) ? data.results : [];
  const fetchedAt = new Date().toISOString();
  const mapped = mapSireneResult(results, params, fetchedAt);
  return {
    ...mapped,
    page,
    totalPages: Number(data.total_pages ?? 0),
    totalResults: Number(data.total_results ?? 0),
    url,
  };
}

/** Recherche directe d'un établissement par SIRET (fiche, vérification). */
export async function fetchBySiret(siret: string): Promise<SireneMapOutcome> {
  const url = `${SIRENE_BASE}/search?q=${encodeURIComponent(siret)}&minimal=true&include=siege,complements,matching_etablissements&per_page=1`;
  const data = await requestJson<SireneResponse>(url, { provider: "sirene", timeoutMs: 12000, retries: 1, minIntervalMs: 220 });
  const results = Array.isArray(data.results) ? data.results : [];
  const out = mapSireneResult(results, { endpoint: "search", query: {}, filter: {}, categories: [], onlyActive: false }, new Date().toISOString());
  return { ...out, records: out.records.filter((r) => r.siret === siret) };
}
