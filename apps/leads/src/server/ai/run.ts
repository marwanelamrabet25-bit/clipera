import "server-only";
import { ApiError } from "@/server/api";
import { AiError } from "./provider";

const STATUS: Record<AiError["code"], number> = {
  not_configured: 503,
  refused: 422,
  rate_limited: 429,
  auth: 502,
  unavailable: 502,
  invalid_output: 502,
  truncated: 502,
};

/** Exécute un appel d'IA et convertit ses erreurs en réponses API explicites (jamais de détail de clé). */
export async function runAi<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AiError) throw new ApiError(STATUS[e.code], e.code === "not_configured" ? "ai_not_configured" : `ai_${e.code}`, e.message);
    throw e;
  }
}
