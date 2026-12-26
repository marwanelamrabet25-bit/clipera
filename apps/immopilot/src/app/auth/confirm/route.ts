import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safePath } from "@/lib/safe-path";

const TYPES = ["email", "recovery", "email_change"] as const;
/** Échange le jeton reçu par email contre une session, puis redirige vers une page interne. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams; const type = TYPES.find((t) => t === q.get("type")); const token_hash = q.get("token_hash");
  const go = (p: string) => NextResponse.redirect(new URL(p, process.env.NEXT_PUBLIC_SITE_URL ?? request.url));
  if (!type || !token_hash) return go("/connexion?erreur=lien");
  const { error } = await (await createClient()).auth.verifyOtp({ type, token_hash });
  if (error) return go("/connexion?erreur=lien");
  return go(type === "recovery" ? "/nouveau-mot-de-passe" : safePath(q.get("next")));
}
