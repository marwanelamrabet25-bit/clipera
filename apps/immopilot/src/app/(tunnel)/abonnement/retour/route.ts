import { NextResponse, type NextRequest } from "next/server";
import { vivant } from "@/lib/abonnement/etat";
import { stripe } from "@/lib/abonnement/stripe";
import { synchroniser } from "@/lib/abonnement/synchro";
import { lireSession } from "@/lib/session";

/** Retour de Stripe, carte acceptée ou non. On relit l'abonnement chez Stripe avant d'ouvrir l'espace : cette adresse, tapée à la main, n'ouvre rien. */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("session_id") ?? "", aller = (p: string) => NextResponse.redirect(new URL(p, process.env.NEXT_PUBLIC_SITE_URL ?? req.nextUrl.origin));
  const s = await lireSession(), st = stripe(); if (!st || !/^cs_[\w-]{1,200}$/.test(id)) return aller("/abonnement?erreur=carte");
  try {
    const c = await st.checkout.sessions.retrieve(id); const org = c.metadata?.organization_id; if (!s.memberships.some((m) => m.id === org)) return aller("/tableau-de-bord");
    if (c.status !== "complete") return aller(`/abonnement?formule=${c.metadata?.formule}&erreur=${c.status === "expired" ? "expire" : "carte"}`);
    const client = typeof c.customer === "string" ? c.customer : c.customer?.id;
    for (let i = 0; client && i < 4; i++) { if (i) await new Promise((r) => setTimeout(r, 700)); if (vivant((await synchroniser(client))?.ligne.status)) return aller("/tableau-de-bord?bienvenue=1"); }
  } catch (e) { console.error("abonnement", (e as Error).message); }
  return aller(`/abonnement?attente=${id}&n=${(Number(req.nextUrl.searchParams.get("n")) || 0) + 1}`);
}
