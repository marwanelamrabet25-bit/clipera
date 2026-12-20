import "server-only";

/**
 * Fournisseur d'IA configurable (variables d'environnement, jamais exposées au navigateur) :
 *   AI_PROVIDER = anthropic (défaut si ANTHROPIC_API_KEY) | openai | openai-compatible | none
 *   AI_MODEL    = identifiant du modèle (défaut anthropic : claude-opus-5-5)
 *   ANTHROPIC_API_KEY / AI_API_KEY, AI_BASE_URL (openai-compatible), AI_EFFORT (low|medium|high)
 * Anthropic : SDK officiel @anthropic-ai/sdk, repli serveur automatique activé (fallbacks "default")
 * si le modèle décline une requête. Les clés ne sont jamais journalisées.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

export type AiProvider = "anthropic" | "openai" | "openai-compatible";
export type AiConfig = { provider: AiProvider; model: string; apiKey: string; baseUrl?: string; effort: "low" | "medium" | "high" };
export type AiStatus = { configured: false; reason: string } | { configured: true; provider: AiProvider; model: string };

export class AiError extends Error {
  constructor(
    readonly code: "not_configured" | "refused" | "rate_limited" | "auth" | "unavailable" | "invalid_output" | "truncated",
    message: string,
  ) {
    super(message);
  }
}

export function aiConfig(): AiConfig | null {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (explicit === "none") return null;
  const effort = (["low", "medium", "high"] as const).find((e) => e === process.env.AI_EFFORT?.trim()) ?? "medium";
  const provider: AiProvider | null =
    explicit === "anthropic" || explicit === "openai" || explicit === "openai-compatible" ? explicit : process.env.ANTHROPIC_API_KEY ? "anthropic" : process.env.AI_API_KEY ? "openai" : null;
  if (!provider) return null;
  const apiKey = (provider === "anthropic" ? process.env.ANTHROPIC_API_KEY || process.env.AI_API_KEY : process.env.AI_API_KEY)?.trim();
  if (!apiKey) return null;
  const model = process.env.AI_MODEL?.trim() || (provider === "anthropic" ? "claude-opus-5-5" : "");
  if (!model) return null;
  const baseUrl = provider === "openai-compatible" ? process.env.AI_BASE_URL?.trim().replace(/\/$/, "") : provider === "openai" ? "https://api.openai.com/v1" : undefined;
  if (provider === "openai-compatible" && !baseUrl) return null;
  return { provider, model, apiKey, baseUrl, effort };
}

export function aiStatus(): AiStatus {
  const c = aiConfig();
  if (!c) {
    if (process.env.AI_PROVIDER?.trim().toLowerCase() === "none") return { configured: false, reason: "IA désactivée (AI_PROVIDER=none)." };
    return { configured: false, reason: "Aucune clé d'IA configurée (ANTHROPIC_API_KEY ou AI_API_KEY)." };
  }
  return { configured: true, provider: c.provider, model: c.model };
}

export type AiResult<T> = { output: T; provider: AiProvider; model: string; inputTokens: number | null; outputTokens: number | null };

export function mapAnthropicError(e: unknown): never {
  if (e instanceof Anthropic.RateLimitError) throw new AiError("rate_limited", "Limite de requêtes du fournisseur d'IA atteinte. Réessayez dans un instant.");
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new AiError("auth", "Clé d'IA refusée par le fournisseur : vérifiez ANTHROPIC_API_KEY.");
  if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.InternalServerError) throw new AiError("unavailable", "Fournisseur d'IA indisponible. Réessayez plus tard.");
  if (e instanceof Anthropic.APIError) throw new AiError("unavailable", `Erreur du fournisseur d'IA (HTTP ${e.status ?? "?"}).`);
  throw e;
}

/** Génération structurée : la sortie est validée par le schéma Zod (jamais de texte libre non contrôlé). */
export async function generateStructured<S extends z.ZodType>(schema: S, opts: { system: string; prompt: string; maxTokens?: number }): Promise<AiResult<z.infer<S>>> {
  const c = aiConfig();
  if (!c) throw new AiError("not_configured", "Assistant IA non configuré.");
  if (c.provider === "anthropic") {
    const client = new Anthropic({ apiKey: c.apiKey, maxRetries: 2, timeout: 120_000 });
    try {
      const res = await client.beta.messages.parse({
        model: c.model,
        max_tokens: opts.maxTokens ?? 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: c.effort, format: betaZodOutputFormat(schema) },
        system: opts.system,
        messages: [{ role: "user", content: opts.prompt }],
      });
      if (res.stop_reason === "refusal") throw new AiError("refused", "Le modèle a décliné cette demande.");
      if (res.stop_reason === "max_tokens") throw new AiError("truncated", "Réponse interrompue (longueur maximale atteinte).");
      if (!res.parsed_output) throw new AiError("invalid_output", "Réponse de l'IA inexploitable.");
      return { output: res.parsed_output as z.infer<S>, provider: c.provider, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
    } catch (e) {
      if (e instanceof AiError) throw e;
      mapAnthropicError(e);
    }
  }
  return openAiCompatible(c, schema, opts);
}

/** Fournisseurs compatibles OpenAI (Chat Completions + JSON Schema), pour les déploiements non Anthropic. */
async function openAiCompatible<S extends z.ZodType>(c: AiConfig, schema: S, opts: { system: string; prompt: string; maxTokens?: number }): Promise<AiResult<z.infer<S>>> {
  const { z: zod } = await import("zod");
  const jsonSchema = zod.toJSONSchema(schema);
  let res: Response;
  try {
    res = await fetch(`${c.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${c.apiKey}` },
      body: JSON.stringify({
        model: c.model,
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.prompt },
        ],
        response_format: { type: "json_schema", json_schema: { name: "output", schema: jsonSchema, strict: true } },
        max_tokens: opts.maxTokens ?? 8000,
      }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch {
    throw new AiError("unavailable", "Fournisseur d'IA injoignable.");
  }
  if (res.status === 429) throw new AiError("rate_limited", "Limite de requêtes du fournisseur d'IA atteinte.");
  if (res.status === 401 || res.status === 403) throw new AiError("auth", "Clé d'IA refusée par le fournisseur : vérifiez AI_API_KEY.");
  if (!res.ok) throw new AiError("unavailable", `Erreur du fournisseur d'IA (HTTP ${res.status}).`);
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string; refusal?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number }; model?: string };
  const msg = data.choices?.[0]?.message;
  if (msg?.refusal) throw new AiError("refused", "Le modèle a décliné cette demande.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(msg?.content ?? "");
  } catch {
    throw new AiError("invalid_output", "Réponse de l'IA inexploitable.");
  }
  const checked = schema.safeParse(parsed);
  if (!checked.success) throw new AiError("invalid_output", "Réponse de l'IA non conforme au format attendu.");
  return { output: checked.data, provider: c.provider, model: data.model ?? c.model, inputTokens: data.usage?.prompt_tokens ?? null, outputTokens: data.usage?.completion_tokens ?? null };
}
