import "server-only";

/**
 * Connecteur OpenStreetMap via l'API Overpass.
 * Instance par défaut : https://overpass.private.coffee/api/interpreter (ex-overpass.kumi.systems), ouverte à tout
 * projet selon le wiki OSM. L'instance principale overpass-api.de réserve son usage à la communauté OSM et renvoie
 * les usages commerciaux vers une instance auto-hébergée ou payante : elle n'est donc pas utilisée par défaut.
 * Configurable : OVERPASS_URL (plusieurs URL séparées par des virgules pour basculer en cas d'indisponibilité).
 * L'instance publique est partagée : requêtes espacées, délai serveur borné, 429/504 gérés,
 * jamais de requêtes parallèles. Données © contributeurs OpenStreetMap (ODbL).
 */
import { buildOverpassQuery, mapOsmElements, OSM_MAX_ELEMENTS, type OsmElement, type OsmMapOutcome } from "@/domain/providers/osm-map";
import type { OsmTaskParams } from "@/domain/search/plan";
import { ProviderError, request } from "./http";

export function overpassEndpoints(): string[] {
  const env = process.env.OVERPASS_URL?.split(",").map((s) => s.trim()).filter((s) => /^https:\/\//.test(s));
  return env?.length ? env : ["https://overpass.private.coffee/api/interpreter"];
}

type OverpassResponse = { elements?: OsmElement[]; remark?: string };

export type OsmFetch = OsmMapOutcome & { rawCount: number; endpoint: string; truncated: boolean };

/** Une requête Overpass. Les erreurs d'exécution arrivent parfois en page HTML « OSM3S Response » avec un statut 200. */
async function postOverpass(endpoint: string, query: string, timeoutMs: number): Promise<OverpassResponse> {
  const res = await request(endpoint, {
    provider: "osm",
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: `data=${encodeURIComponent(query)}`,
    timeoutMs,
    retries: 0,
    minIntervalMs: 1500,
    maxRetryAfterMs: 6000,
  });
  const text = await res.text().catch(() => "");
  if (!/json/i.test(res.headers.get("content-type") ?? "") || /^\s*</.test(text)) {
    // Le contenu de la page d'erreur n'est pas repris tel quel.
    throw new ProviderError("osm", "unavailable", "Overpass a renvoyé une erreur serveur (instance momentanément indisponible).");
  }
  let data: OverpassResponse;
  try {
    data = JSON.parse(text) as OverpassResponse;
  } catch {
    throw new ProviderError("osm", "invalid_response", "Réponse illisible du fournisseur.");
  }
  // Overpass peut répondre 200 avec un résultat tronqué et une remarque d'erreur d'exécution.
  if (data.remark && /error|timed out|out of memory/i.test(data.remark)) {
    throw new ProviderError("osm", "unavailable", "Overpass a interrompu la requête (zone trop dense ou serveur chargé).");
  }
  return data;
}

/**
 * Exécute une requête sur les instances configurées, dans l'ordre. Une instance publique répartit souvent la charge sur
 * plusieurs serveurs : une erreur transitoire rapide est retentée (3 essais au plus, espacés), tant que le temps écoulé
 * le permet. Jamais de requêtes parallèles.
 */
export async function runOverpass(query: string, opts: { timeoutMs: number; budgetMs?: number; attemptsPerEndpoint?: number }): Promise<{ data: OverpassResponse; endpoint: string }> {
  const started = Date.now();
  const budget = opts.budgetMs ?? 12000;
  const attempts = opts.attemptsPerEndpoint ?? 3;
  let lastError: unknown = null;
  for (const endpoint of overpassEndpoints()) {
    for (let i = 0; i < attempts; i++) {
      // Pas de nouvel essai si le temps restant ne le permet pas (fonction serverless bornée).
      if (lastError && Date.now() - started > budget) break;
      try {
        return { data: await postOverpass(endpoint, query, opts.timeoutMs), endpoint };
      } catch (e) {
        lastError = e;
        // Requête invalide : inutile d'insister ni d'essayer une autre instance.
        if (e instanceof ProviderError && e.kind === "bad_request") throw e;
        if (!(e instanceof ProviderError) || !e.retryable || e.kind === "timeout") break;
      }
    }
    if (lastError && Date.now() - started > budget) break;
  }
  throw lastError instanceof Error ? lastError : new ProviderError("osm", "unavailable", "OpenStreetMap (Overpass) indisponible.");
}

export async function fetchOverpass(params: OsmTaskParams): Promise<OsmFetch> {
  const keywordOnly = params.categories.length === 0 && Boolean(params.keyword);
  // Délais bornés pour tenir dans une fonction serverless de 60 s : l'étape est reprise au tour suivant en cas d'échec.
  const dept = params.area.kind === "department";
  const query = buildOverpassQuery(params, { timeoutSec: dept ? 38 : 25, nameRegex: keywordOnly });
  const { data, endpoint } = await runOverpass(query, { timeoutMs: dept ? 44000 : 30000 });
  const elements = Array.isArray(data.elements) ? data.elements : [];
  const mapped = mapOsmElements(elements, params, new Date().toISOString());
  return { ...mapped, rawCount: elements.length, endpoint, truncated: elements.length >= OSM_MAX_ELEMENTS };
}
