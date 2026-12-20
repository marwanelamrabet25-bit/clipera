import "server-only";

/**
 * Appels HTTP vers les fournisseurs de données : délai maximal, nouvelles tentatives avec
 * attente exponentielle, respect de Retry-After, espacement minimal entre requêtes,
 * erreurs typées. Aucune clé ni en-tête n'est jamais journalisé.
 */

export type ProviderErrorKind =
  | "rate_limited"
  | "unavailable"
  | "timeout"
  | "network"
  | "bad_request"
  | "not_found"
  | "unauthorized"
  | "invalid_response"
  | "not_configured"
  | "blocked";

export class ProviderError extends Error {
  readonly provider: string;
  readonly kind: ProviderErrorKind;
  readonly status: number | null;
  readonly retryAfterMs: number | null;

  constructor(provider: string, kind: ProviderErrorKind, message: string, opts: { status?: number | null; retryAfterMs?: number | null } = {}) {
    super(message);
    this.name = "ProviderError";
    this.provider = provider;
    this.kind = kind;
    this.status = opts.status ?? null;
    this.retryAfterMs = opts.retryAfterMs ?? null;
  }

  get retryable(): boolean {
    return this.kind === "rate_limited" || this.kind === "unavailable" || this.kind === "timeout" || this.kind === "network";
  }

  get code(): string {
    return this.status ? `http_${this.status}` : this.kind;
  }
}

export const USER_AGENT =
  process.env.LEADS_USER_AGENT?.trim() || "WebLeadsIntelligence/1.0 (outil privé de prospection B2B; requêtes espacées)";

/** Espacement minimal par fournisseur (au sein d'une même instance serveur). */
const lastCallAt = new Map<string, number>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function respectSpacing(key: string, minIntervalMs: number) {
  const last = lastCallAt.get(key) ?? 0;
  const wait = last + minIntervalMs - Date.now();
  if (wait > 0) await sleep(wait);
  lastCallAt.set(key, Date.now());
}

function parseRetryAfter(h: string | null): number | null {
  if (!h) return null;
  const s = Number(h);
  if (Number.isFinite(s)) return Math.max(0, s * 1000);
  const d = Date.parse(h);
  return Number.isFinite(d) ? Math.max(0, d - Date.now()) : null;
}

export type RequestOptions = {
  provider: string;
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  /** Nouvelles tentatives sur erreurs transitoires (0 = aucune). */
  retries?: number;
  minIntervalMs?: number;
  /** Clé d'espacement (par défaut le fournisseur) : une clé par serveur quand un fournisseur en a plusieurs. */
  spacingKey?: string;
  /** Attente maximale acceptée pour un Retry-After avant d'abandonner (la tâche sera reprise plus tard). */
  maxRetryAfterMs?: number;
};

export async function requestJson<T>(url: string, opts: RequestOptions): Promise<T> {
  const res = await request(url, opts);
  try {
    return (await res.json()) as T;
  } catch {
    throw new ProviderError(opts.provider, "invalid_response", "Réponse illisible du fournisseur.");
  }
}

export async function request(url: string, opts: RequestOptions): Promise<Response> {
  const retries = opts.retries ?? 2;
  const maxRetryAfter = opts.maxRetryAfterMs ?? 8000;
  let lastError: ProviderError | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (opts.minIntervalMs) await respectSpacing(opts.spacingKey ?? opts.provider, opts.minIntervalMs);
    let res: Response;
    try {
      res = await fetch(url, {
        method: opts.method ?? "GET",
        headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...opts.headers },
        body: opts.body,
        signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
        cache: "no-store",
      });
    } catch (e) {
      const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      lastError = new ProviderError(opts.provider, timeout ? "timeout" : "network", timeout ? "Délai de réponse dépassé." : "Fournisseur injoignable.");
      if (attempt < retries) {
        await sleep(800 * 2 ** attempt);
        continue;
      }
      throw lastError;
    }

    if (res.ok) return res;

    const retryAfterMs = parseRetryAfter(res.headers.get("retry-after"));
    // Le corps d'erreur n'est jamais renvoyé tel quel (il peut contenir des données inattendues).
    await res.body?.cancel().catch(() => {});
    if (res.status === 429) {
      lastError = new ProviderError(opts.provider, "rate_limited", "Limite de requêtes atteinte chez le fournisseur.", { status: 429, retryAfterMs });
      const wait = retryAfterMs ?? 1500 * 2 ** attempt;
      if (attempt < retries && wait <= maxRetryAfter) {
        await sleep(wait);
        continue;
      }
      throw lastError;
    }
    if (res.status >= 500) {
      lastError = new ProviderError(opts.provider, "unavailable", `Service indisponible (HTTP ${res.status}).`, { status: res.status, retryAfterMs });
      if (attempt < retries) {
        await sleep(Math.min(retryAfterMs ?? 1000 * 2 ** attempt, maxRetryAfter));
        continue;
      }
      throw lastError;
    }
    if (res.status === 401 || res.status === 403) {
      throw new ProviderError(opts.provider, "unauthorized", `Accès refusé par le fournisseur (HTTP ${res.status}).`, { status: res.status });
    }
    if (res.status === 404) throw new ProviderError(opts.provider, "not_found", "Ressource introuvable.", { status: 404 });
    throw new ProviderError(opts.provider, "bad_request", `Requête refusée par le fournisseur (HTTP ${res.status}).`, { status: res.status });
  }
  throw lastError ?? new ProviderError(opts.provider, "network", "Échec de la requête.");
}

/** Message d'erreur sûr pour l'interface et les journaux (jamais d'URL avec paramètres sensibles). */
export function describeError(e: unknown): { code: string; message: string; retryable: boolean; retryAfterMs: number | null } {
  if (e instanceof ProviderError) return { code: e.code, message: e.message, retryable: e.retryable, retryAfterMs: e.retryAfterMs };
  return { code: "internal", message: "Erreur interne pendant le traitement.", retryable: true, retryAfterMs: null };
}
