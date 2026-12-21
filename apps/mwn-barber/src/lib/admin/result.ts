import { dbErrorCode, errorMessage, isConflict } from "@/lib/errors";

export type ActionFailure = { ok: false; error: string; code?: string; canForce?: boolean; fieldErrors?: Record<string, string> };

/** Résultat d'une action d'administration, affiché tel quel dans l'interface. */
export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | ActionFailure;

export function fail(error: string, extra: { code?: string; fieldErrors?: Record<string, string> } = {}): ActionFailure {
  return { ok: false, error, ...extra };
}

/** Convertit une erreur Postgres/PostgREST en message clair ; signale si un forçage est possible. */
export function fromDb(error: { message?: string; code?: string }): ActionFailure {
  const code = dbErrorCode(error);
  if (!error.message || errorMessage(code).startsWith("Une erreur")) console.error("[admin]", error);
  return { ok: false, error: errorMessage(code), code, canForce: isConflict(code) };
}

/** Premier message d'erreur par champ, à partir d'une validation zod. */
export function zodFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "_");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
