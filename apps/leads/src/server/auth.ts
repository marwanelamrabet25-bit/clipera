import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient, type Db } from "./supabase/server";

export type Member = { id: string; email: string | null; supabase: Db };

/** Liste facultative d'e-mails autorisés côté application (en plus de la liste en base). */
function adminEmailAllowed(email: string | null): boolean {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return true;
  return Boolean(email && list.includes(email.toLowerCase()));
}

export type MembershipCheck = { ok: true; member: Member } | { ok: false; reason: "signed_out" | "not_allowed" };

/**
 * Vérification serveur complète :
 *  1. jeton de session vérifié (getClaims contrôle la signature) ;
 *  2. e-mail présent dans ADMIN_EMAILS si cette variable est définie ;
 *  3. appartenance confirmée par la base (liste private.allowed_emails, e-mail confirmé).
 * La RLS applique la même règle à chaque requête : masquer la navigation ne suffit jamais.
 */
export const checkMembership = cache(async (): Promise<MembershipCheck> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { ok: false, reason: "signed_out" };
  const email = (claims.email as string | undefined) ?? null;
  if (!adminEmailAllowed(email)) return { ok: false, reason: "not_allowed" };
  const { data: allowed, error } = await supabase.rpc("ensure_membership");
  if (error || allowed !== true) return { ok: false, reason: "not_allowed" };
  return { ok: true, member: { id: claims.sub, email, supabase } };
});

/** Pour les pages : redirige vers la connexion si l'accès n'est pas autorisé. */
export async function requireMember(): Promise<Member> {
  const r = await checkMembership();
  if (!r.ok) redirect(r.reason === "signed_out" ? "/login" : "/login?erreur=acces");
  return r.member;
}
