import "server-only";
import Anthropic from "@anthropic-ai/sdk";
export const MODEL = process.env.IMMOPILOT_AI_MODEL || "claude-opus-5-6";
const EFFORTS = ["low", "medium", "high"] as const; export const EFFORT = EFFORTS.find((e) => e === process.env.IMMOPILOT_AI_EFFORT) ?? "medium";
let c: Anthropic | null = null;
export const anthropic = () => (c ??= new Anthropic({ timeout: 120_000, maxRetries: 2 }));
/** Repli côté serveur si le modèle décline une demande : évite une impasse sur une question métier légitime. */
export const COMMON = { model: MODEL, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const, output_config: { effort: EFFORT } };
export function aiError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return "L’assistant est mal configuré sur ce serveur (clé refusée).";
  if (e instanceof Anthropic.RateLimitError) return "L’assistant est très sollicité. Réessayez dans une minute.";
  if (e instanceof Anthropic.APIConnectionError) return "L’assistant ne répond pas. Vérifiez la connexion et réessayez.";
  if (e instanceof Anthropic.BadRequestError) return "L’assistant n’a pas pu traiter cette demande.";
  return "L’assistant a rencontré un problème. Rien n’a été modifié.";
}
