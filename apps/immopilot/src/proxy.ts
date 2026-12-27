import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { EXPERIENCE } from "@/content/experience";
import { attribuer, ROBOT } from "@/lib/mesure/experience";
import { invitationDans } from "@/lib/safe-path";

/** Le site public : aucune session à lire, les pages sont servies telles quelles. */
const SITE = ["/blog", "/mentions-legales", "/conditions", "/confidentialite", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/api/mesure"];
const PUBLIC = ["/connexion", "/inscription", "/mot-de-passe-oublie"];
/** Sans session : chaque route vérifie elle-même ce qu'elle reçoit (signature de Stripe, clé du passage quotidien). */
const MACHINES = ["/api/sante", "/api/stripe/webhook", "/api/cron/abonnements"];
const OPEN = ["/invitation", "/auth", "/hors-ligne", "/manifest.webmanifest", "/sw.js"];
const dans = (liste: string[], p: string) => liste.some((x) => p === x || p.startsWith(`${x}/`));

/** Une seule adresse pour le site : le jour du nom de domaine, l'ancienne adresse *.vercel.app y renvoie. Les messages de Stripe et le passage quotidien ne sont jamais redirigés. */
function ailleurs(request: NextRequest) {
  const hote = request.headers.get("host") ?? "", site = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin); const { pathname, search } = request.nextUrl;
  return process.env.VERCEL_ENV === "production" && hote.endsWith(".vercel.app") && hote !== site.host && !pathname.startsWith("/api/") ? new URL(pathname + search, site) : null;
}

/** Rafraîchit la session et protège toutes les routes de l’application. */
export async function proxy(request: NextRequest) {
  const vers = ailleurs(request); if (vers) return NextResponse.redirect(vers, 308);
  // Test A/B : la version est préparée à l'avance, l'adresse ne change pas, rien n'est écrit sur l'appareil. Les robots voient la référence.
  if (EXPERIENCE.active && request.nextUrl.pathname === "/" && !ROBOT.test(request.headers.get("user-agent") ?? "robot")) { const url = request.nextUrl.clone(); url.pathname = `/v/${attribuer(`${request.headers.get("x-forwarded-for")?.split(",")[0].trim()}|${request.headers.get("user-agent")}`, EXPERIENCE)}`; return NextResponse.rewrite(url); }
  if (request.nextUrl.pathname === "/" || dans([...SITE, ...MACHINES], request.nextUrl.pathname)) return NextResponse.next();
  // Lien de vérification donné par la page Pilotage : le code passe dans un cookie, puis l'adresse redevient ordinaire.
  if (request.nextUrl.pathname === "/inscription" && request.nextUrl.searchParams.has("test")) { const url = request.nextUrl.clone(), code = url.searchParams.get("test")!.slice(0, 64); url.searchParams.delete("test"); const r = NextResponse.redirect(url); r.cookies.set("pilot-test", code, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", maxAge: 86400, path: "/" }); return r; }
  request.headers.set("x-chemin", request.nextUrl.pathname); // lu par la mise en page de l'application, voir (app)/layout.tsx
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
