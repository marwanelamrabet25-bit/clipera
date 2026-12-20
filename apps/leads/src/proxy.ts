import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (ex-middleware) : rafraîchit la session Supabase à chaque requête et applique la règle d'accès :
 * aucune page n'est accessible sans session, à l'exception de /login et du retour d'authentification.
 * La vérification d'appartenance complète (liste autorisée) est faite côté serveur dans chaque page
 * et chaque route API (src/server/auth.ts), et la base l'impose par RLS.
 */
const PUBLIC_PATHS = ["/login", "/auth/callback"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return new NextResponse("Configuration Supabase manquante (voir .env.example).", { status: 503 });
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Ne rien insérer entre createServerClient et getClaims (recommandation Supabase).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!signedIn && !isPublic) {
    if (pathname.startsWith("/api/")) {
      return withCookies(NextResponse.json({ error: { code: "signed_out", message: "Session expirée : reconnectez-vous." } }, { status: 401 }), response);
    }
    const to = request.nextUrl.clone();
    to.pathname = "/login";
    to.search = pathname !== "/" && pathname !== "/dashboard" ? `?suite=${encodeURIComponent(pathname + search)}` : "";
    return withCookies(NextResponse.redirect(to), response);
  }
  if (signedIn && (pathname === "/" || pathname === "/login")) {
    const to = request.nextUrl.clone();
    to.pathname = "/dashboard";
    to.search = "";
    // Un refus d'accès (?erreur=acces) doit rester visible sur /login.
    if (pathname === "/login" && request.nextUrl.searchParams.get("erreur")) return response;
    return withCookies(NextResponse.redirect(to), response);
  }
  return response;
}

function withCookies(r: NextResponse, from: NextResponse) {
  from.cookies.getAll().forEach((c) => r.cookies.set(c));
  return r;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2)$).*)"],
};
