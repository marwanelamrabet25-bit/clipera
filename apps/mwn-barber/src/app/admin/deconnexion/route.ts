import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";

/** Déconnexion (POST depuis l'interface ; GET utilisé quand un compte n'a pas les droits). */
async function signOut(req: NextRequest) {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = req.nextUrl.searchParams.get("raison") === "acces" ? "?raison=acces" : "";
  return NextResponse.redirect(url, { status: 303 });
}

export const GET = signOut;
export const POST = signOut;
