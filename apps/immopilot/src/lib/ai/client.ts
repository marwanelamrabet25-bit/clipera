import "server-only";
import { headers } from "next/headers";
import Anthropic from "@anthropic-ai/sdk";
import { aiVia } from "./config";
export const MODEL = process.env.IMMOPILOT_AI_MODEL || "claude-opus-5-6";
const EFFORTS = ["low", "medium", "high"] as const; export const EFFORT = EFFORTS.find((e) => e === process.env.IMMOPILOT_AI_EFFORT) ?? "medium";
const OPTS = { timeout: 120_000, maxRetries: 2 };
type Common = Pick<Anthropic.Beta.MessageCreateParamsNonStreaming, "model" | "betas" | "fallbacks" | "output_config">;
/** À appeler pendant la requête : le jeton Vercel est renouvelé régulièrement, il ne doit pas être gardé. */
export async function getAI(): Promise<{ client: Anthropic; common: Common; claude: boolean }> {
  if (aiVia() !== "vercel") return { claude: true, client: new Anthropic(OPTS),
    common: { model: MODEL, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default", output_config: { effort: EFFORT } } }; // repli si le modèle décline une demande légitime
  const apiKey = process.env.AI_GATEWAY_API_KEY || (await headers()).get("x-vercel-oidc-token") || "absente";
  const priv = { providerOptions: { gateway: { disallowPromptTraining: true } } }; // seulement des fournisseurs qui n'entraînent pas leurs modèles sur les échanges
  return { claude: false, client: new Anthropic({ ...OPTS, apiKey, authToken: null, baseURL: process.env.IMMOPILOT_AI_GATEWAY_URL || "https://ai-gateway.vercel.sh" }), common: { model: MODEL, ...priv } };
}
/** Crédit du mois épuisé (402) ou offre pas encore activée (403) chez Vercel : l'assistant continue avec ses réponses calculées. */
export const outOfCredit = (e: unknown) => aiVia() === "vercel" && e instanceof Anthropic.APIError && (e.status === 402 || e.status === 403);
export function aiError(e: unknown): string {
  if (outOfCredit(e)) return "L’IA n’est pas disponible pour le moment : crédit du mois épuisé ou offre à activer chez Vercel.";
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return "L’assistant est mal configuré sur ce serveur (clé refusée).";
  if (e instanceof Anthropic.RateLimitError) return "L’assistant est très sollicité. Réessayez dans une minute.";
  if (e instanceof Anthropic.APIConnectionError) return "L’assistant ne répond pas. Vérifiez la connexion et réessayez.";
  if (e instanceof Anthropic.BadRequestError) return "L’assistant n’a pas pu traiter cette demande.";
  return "L’assistant a rencontré un problème. Rien n’a été modifié.";
}
