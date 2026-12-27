import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { invitationDans } from "@/lib/safe-path";

/** Le site public : aucune session à lire, les pages sont servies telles quelles. */
const SITE = ["/blog", "/mentions-legales", "/conditions", "/confidentialite", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/api/mesure"];
const PUBLIC = ["/connexion", "/inscription", "/mot-de-passe-oublie"];
/** Sans session : chaque route vérifie elle-même ce qu'elle reçoit (signature de Stripe, clé du passage quotidien). */
const MACHINES = ["/api/sante", "/api/stripe/webhook", "/api/cron/abonnements"];
const OPEN = ["/invitation", "/auth", "/hors-ligne", "/manifest.webmanifest", "/sw.js"];
const dans = (liste: string[], p: string) => liste.some((x) => p === x || p.startsWith(`${x}/`));

/** Rafraîchit la session et protège toutes les routes de l’application. */
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/" || dans([...SITE, ...MACHINES], request.nextUrl.pathname)) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  // Rien entre createServerClient et getClaims (recommandation Supabase).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;
  const go = (path: string, q = "") => {
    const url = request.nextUrl.clone(); url.pathname = path; url.search = q;
    const r = NextResponse.redirect(url); response.cookies.getAll().forEach((c) => r.cookies.set(c)); return r;
  };
  if (dans(OPEN, pathname)) return response;
  if (signedIn && pathname === "/inscription") { const q = request.nextUrl.searchParams, i = invitationDans(q.get("suite")), f = q.get("formule"); return i ? go(i) : go("/abonnement", f ? `?formule=${encodeURIComponent(f)}` : ""); }
  if (PUBLIC.includes(pathname)) return signedIn ? go("/tableau-de-bord") : response;
  if (!signedIn) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Votre session a expiré. Reconnectez-vous." }, { status: 401 });
    return go("/connexion", `?suite=${encodeURIComponent(pathname + search)}`);
  }
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|.*\\.(?:svg|png|jpg|jpeg|webp|avif|ico|woff2)$).*)"] };
