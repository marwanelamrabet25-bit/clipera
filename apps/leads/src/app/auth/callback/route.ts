import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/server/supabase/server";

/** Retour du lien de connexion par e-mail (flux PKCE). */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const suite = url.searchParams.get("suite");
  const next = suite && suite.startsWith("/") && !suite.startsWith("//") ? suite : "/dashboard";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/login?erreur=lien", url.origin));
}
