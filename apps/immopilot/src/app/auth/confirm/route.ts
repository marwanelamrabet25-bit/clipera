import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safePath } from "@/lib/safe-path";

const TYPES = ["email", "recovery", "email_change"] as const;
const SELF = "/auth/confirm";
/** Destination finale : nos modèles d'email renvoient l'adresse complète de cette page, dont on extrait la suite. */
function destination(raw: string | null) {
  const p = safePath(raw);
  return p.startsWith(SELF) ? safePath(new URL(p, "http://interne").searchParams.get("next")).replace(/^\/auth\/confirm.*/, "/tableau-de-bord") : p;
}
/**
 * Ouvre la session après un clic dans un email, puis redirige vers une page interne.
 * `token_hash` : nos modèles (supabase/templates), valables sur tout appareil.
 * `code` : modèles standard de Supabase ; l'adresse est déjà vérifiée, mais la session ne s'ouvre que dans le navigateur d'origine.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams; const type = TYPES.find((t) => t === q.get("type")); const token_hash = q.get("token_hash"); const code = q.get("code");
  const go = (p: string) => NextResponse.redirect(new URL(p, process.env.NEXT_PUBLIC_SITE_URL ?? request.url));
  if (token_hash && type) {
    const { error } = await (await createClient()).auth.verifyOtp({ type, token_hash });
    if (error) return go("/connexion?erreur=lien");
    return go(type === "recovery" ? "/nouveau-mot-de-passe" : destination(q.get("next")));
  }
  if (code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code);
    return go(error ? "/connexion?erreur=navigateur" : destination(q.get("next")));
  }
  return go("/connexion?erreur=lien");
}
