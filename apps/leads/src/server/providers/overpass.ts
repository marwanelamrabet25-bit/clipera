import "server-only";

/**
 * Connecteur OpenStreetMap via l'API Overpass.
 * Instance par défaut : https://overpass-api.de/api/interpreter (configurable : OVERPASS_URL,
 * plusieurs URL séparées par des virgules pour basculer en cas d'indisponibilité).
 * L'instance publique est partagée : requêtes espacées, délai serveur borné, 429/504 gérés,
 * jamais de requêtes parallèles. Données © contributeurs OpenStreetMap (ODbL).
 */
import { buildOverpassQuery, mapOsmElements, OSM_MAX_ELEMENTS, type OsmElement, type OsmMapOutcome } from "@/domain/providers/osm-map";
import type { OsmTaskParams } from "@/domain/search/plan";
import { ProviderError, requestJson } from "./http";

export function overpassEndpoints(): string[] {
  const env = process.env.OVERPASS_URL?.split(",").map((s) => s.trim()).filter((s) => /^https:\/\//.test(s));
  return env?.length ? env : ["https://overpass-api.de/api/interpreter"];
}

type OverpassResponse = { elements?: OsmElement[]; remark?: string };

export type OsmFetch = OsmMapOutcome & { rawCount: number; endpoint: string; truncated: boolean };

export async function fetchOverpass(params: OsmTaskParams): Promise<OsmFetch> {
  const keywordOnly = params.categories.length === 0 && Boolean(params.keyword);
  // Délais bornés pour tenir dans une fonction serverless de 60 s : l'étape est reprise au tour suivant en cas d'échec.
  const dept = params.area.kind === "department";
  const query = buildOverpassQuery(params, { timeoutSec: dept ? 38 : 25, nameRegex: keywordOnly });
  const started = Date.now();
  let lastError: unknown = null;

  for (const endpoint of overpassEndpoints()) {
    // Pas de bascule vers une autre instance si le temps restant ne le permet pas.
    if (lastError && Date.now() - started > 12000) break;
    try {
      const data = await requestJson<OverpassResponse>(endpoint, {
        provider: "osm",
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
        body: `data=${encodeURIComponent(query)}`,
        timeoutMs: dept ? 44000 : 30000,
        retries: 0,
        minIntervalMs: 1500,
        maxRetryAfterMs: 6000,
      });
      // Overpass peut répondre 200 avec un résultat tronqué et une remarque d'erreur d'exécution.
      if (data.remark && /error|timed out|out of memory/i.test(data.remark)) {
        throw new ProviderError("osm", "unavailable", "Overpass a interrompu la requête (zone trop dense ou serveur chargé).");
      }
      const elements = Array.isArray(data.elements) ? data.elements : [];
      const mapped = mapOsmElements(elements, params, new Date().toISOString());
      return { ...mapped, rawCount: elements.length, endpoint, truncated: elements.length >= OSM_MAX_ELEMENTS };
    } catch (e) {
      lastError = e;
      // Requête invalide : inutile d'essayer une autre instance.
      if (e instanceof ProviderError && e.kind === "bad_request") throw e;
    }
  }
  throw lastError instanceof Error ? lastError : new ProviderError("osm", "unavailable", "OpenStreetMap (Overpass) indisponible.");
}
