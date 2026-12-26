import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession, type Session } from "./session";

export type Result<T = unknown> =
  | { ok: true; id?: string; data?: T; message?: string }
  | { ok: false; error: string; fields?: Record<string, string>; confirm?: string };

/** Erreur à montrer telle quelle à l'utilisateur. */
export class UserError extends Error { constructor(m: string, public confirm?: string) { super(m); } }

const KNOWN: Record<string, string> = {
  mandate_registered: "Ce mandat est inscrit au registre : son numéro, ses parties et sa date de signature ne peuvent plus changer, et il ne peut pas être supprimé.",
  mandate_incomplete: "Indiquez la date de signature et l’échéance avant d’inscrire le mandat au registre.",
  mandate_future_signature: "La date de signature est dans le futur.",
  visit_has_report: "Cette visite a déjà un compte rendu : son type ne peut plus changer.",
  last_owner: "Il doit toujours rester au moins un propriétaire.", owner_only: "Seul le propriétaire peut modifier ce rôle.",
  invitation_invalid: "Cette invitation n’est plus valable. Demandez-en une nouvelle.", invitation_other_email: "Cette invitation a été envoyée à une autre adresse email.",
  too_many_organizations: "Vous avez atteint le nombre maximum d’espaces.", not_found: "Cet élément n’existe plus, ou vous n’y avez pas accès.",
};
export function explain(e: { message?: string; code?: string; details?: string | null }): string {
  const m = e.message ?? "";
  for (const [k, v] of Object.entries(KNOWN)) if (m.includes(k)) return v;
  if (e.code === "42501" || m.includes("row-level security") || m.includes("permission denied") || m.includes("forbidden")) return "Votre rôle ne permet pas cette action.";
  if (e.code === "23505") return m.includes("reference") ? "Cette référence existe déjà." : "Cet élément existe déjà.";
  if (e.code === "23503") return m.includes("mandates") ? "Un mandat est rattaché à cette fiche : elle ne peut pas être supprimée." : "Un élément lié n’existe plus ou est encore utilisé.";
  if (e.code === "23514") return "Certaines informations sont incohérentes. Vérifiez les dates et les montants.";
  if (e.code === "PGRST116") return KNOWN.not_found;
  return "L’enregistrement a échoué. Vérifiez votre connexion et réessayez.";
}
/** Lève une erreur lisible si la requête a échoué ; sinon renvoie les données. */
export function must<T>(r: { data: T; error: { message: string; code?: string; details?: string | null } | null }): NonNullable<T> {
  if (r.error) { if (explain(r.error).startsWith("L’enregistrement")) console.error("db", r.error.code, r.error.message); throw new UserError(explain(r.error)); }
  return r.data as NonNullable<T>;
}
/** Pour update/delete : la RLS filtre en silence, donc zéro ligne = refus ou élément disparu. */
export function affected<T>(r: { data: T[] | null; error: { message: string; code?: string } | null }): T {
  const d = must(r); if (!d.length) throw new UserError("Cet élément n’existe plus, ou votre rôle ne permet pas de le modifier."); return d[0];
}

export function fieldErrors(e: z.ZodError) { const f: Record<string, string> = {}; for (const i of e.issues) { const k = String(i.path[0] ?? "form"); f[k] ??= i.message; } return f; }

/** Enveloppe commune : session, validation, exécution, message d'erreur lisible, rafraîchissement des écrans. */
export async function act<S extends z.ZodType, T = unknown>(schema: S, raw: unknown, fn: (v: z.output<S>, s: Session) => Promise<Result<T> | void>): Promise<Result<T>> {
  const s = await getSession(); // redirige si la session a expiré
  const p = schema.safeParse(raw);
  if (!p.success) return { ok: false, error: "Vérifiez les champs signalés.", fields: fieldErrors(p.error) };
  try {
    const r = await fn(p.data, s);
    revalidatePath("/", "layout");
    return r ?? { ok: true };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message, confirm: e.confirm };
    console.error("action", e);
    return { ok: false, error: "Une erreur est survenue. Rien n’a été enregistré." };
  }
}
