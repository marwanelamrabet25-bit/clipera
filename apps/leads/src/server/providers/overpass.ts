import "server-only";

/**
 * Connecteur OpenStreetMap via l'API Overpass.
 * Instances par défaut (wiki OSM « Overpass API », section des instances publiques ouvertes à tout projet) :
 *  - https://ovp.dresel.systems/api/interpreter : gratuite, sans clé, 4 requêtes simultanées max par IP, l'application
 *    doit s'identifier (User-Agent), données mises à jour chaque jour ;
 *  - https://maps.vk.com/osm/tools/overpass/api/interpreter : « utilisable dans tout projet », sans limite annoncée ;
 *  - https://overpass.private.coffee/api/interpreter : « utilisable dans tout projet », sans limite annoncée.
 * L'instance principale overpass-api.de réserve son usage à la communauté OSM (usage commercial contraire à sa
 * politique) : elle n'est jamais utilisée par défaut.
 * Configurable : OVERPASS_URL (une ou plusieurs URL https séparées par des virgules, essayées dans l'ordre).
 * Une instance en échec est mise de côté quelques minutes (essayée en dernier recours seulement), ce qui fait basculer
 * les étapes suivantes sur l'instance d'après. Requêtes espacées, délai serveur borné, 429/504 gérés, jamais de
 * requêtes parallèles. Données © contributeurs OpenStreetMap (ODbL).
 */
import { buildOverpassQuery, mapOsmElements, OSM_MAX_ELEMENTS, type OsmElement, type OsmMapOutcome } from "@/domain/providers/osm-map";
import type { OsmTaskParams } from "@/domain/search/plan";
import { ProviderError, request } from "./http";

export const DEFAULT_OVERPASS_ENDPOINTS = [
  "https://ovp.dresel.systems/api/interpreter",
  "https://maps.vk.com/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
] as const;

export function overpassEndpoints(): string[] {
  const env = process.env.OVERPASS_URL?.split(",").map((s) => s.trim()).filter((s) => /^https:\/\//.test(s));
  return env?.length ? env : [...DEFAULT_OVERPASS_ENDPOINTS];
}

/** Mise de côté d'une instance défaillante (mémoire de l'instance serveur, au mieux). */
const COOLDOWN_MS = 5 * 60_000;
const TIMEOUT_COOLDOWN_MS = 2 * 60_000;
const cooldownUntil = new Map<string, number>();

/** Instances disponibles d'abord (ordre configuré), puis celles mises de côté, de la plus proche de son retour à la plus lointaine. */
export function orderedOverpassEndpoints(now = Date.now()): string[] {
  const all = overpassEndpoints();
  const until = (e: string) => cooldownUntil.get(e) ?? 0;
  const ready = all.filter((e) => until(e) <= now);
  const cooling = all.filter((e) => until(e) > now).sort((a, b) => until(a) - until(b));
  return [...ready, ...cooling];
}

export function resetOverpassCooldowns() {
  cooldownUntil.clear();
}

type OverpassResponse = { elements?: OsmElement[]; remark?: string };

export type OsmFetch = OsmMapOutcome & { rawCount: number; endpoint: string; truncated: boolean };

/** Erreur liée à la requête elle-même (zone trop dense) : l'instance n'est pas en cause. */
class OverpassQueryError extends ProviderError {}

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
    spacingKey: `osm:${new URL(endpoint).host}`,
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
    throw new OverpassQueryError("osm", "unavailable", "Overpass a interrompu la requête (zone trop dense ou serveur chargé).");
  }
  return data;
}

/**
 * Exécute une requête sur les instances configurées. Une erreur transitoire rapide est retentée sur la même instance
 * (2 essais par défaut), puis l'instance suivante prend le relais, tant que le temps écoulé le permet (fonction
 * serverless bornée). Une instance en échec est mise de côté quelques minutes. Jamais de requêtes parallèles.
 */
export async function runOverpass(
  query: string,
  opts: { timeoutMs: number; budgetMs?: number; attemptsPerEndpoint?: number },
): Promise<{ data: OverpassResponse; endpoint: string }> {
  const started = Date.now();
  const budget = opts.budgetMs ?? 15000;
  const attempts = opts.attemptsPerEndpoint ?? 2;
  let lastError: unknown = null;
  const overBudget = () => lastError !== null && Date.now() - started > budget;
  for (const endpoint of orderedOverpassEndpoints(started)) {
    if (overBudget()) break;
    for (let i = 0; i < attempts; i++) {
      if (overBudget()) break;
      try {
        const data = await postOverpass(endpoint, query, opts.timeoutMs);
        cooldownUntil.delete(endpoint);
        return { data, endpoint };
      } catch (e) {
        lastError = e;
        // Requête invalide : inutile d'insister ni d'essayer une autre instance.
        if (e instanceof ProviderError && e.kind === "bad_request") throw e;
        // Zone trop dense : la même requête échouerait ailleurs ; l'étape est reprise plus tard.
        if (e instanceof OverpassQueryError) throw e;
        const retryable = e instanceof ProviderError && e.retryable;
        if (!retryable || (e instanceof ProviderError && e.kind === "timeout") || i === attempts - 1) {
          const timeout = e instanceof ProviderError && e.kind === "timeout";
          cooldownUntil.set(endpoint, Date.now() + (timeout ? TIMEOUT_COOLDOWN_MS : COOLDOWN_MS));
          break;
        }
      }
    }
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
