import "server-only";
import { sendEmail } from "@/lib/email";
import { adminClient } from "@/lib/supabase/server";
import { APP, ligne, vivant, type Ligne } from "./etat";
import { email } from "./emails";
import { stripe } from "./stripe";

/** Noté chez Stripe à la suppression d'un espace : l'email « espace en lecture seule » n'aurait plus de sens. */
export const SUPPRIME = "Espace supprimé par son propriétaire";
type Arret = { ligne: Ligne | null; destinataires: string[]; espace: string };
/** Avant d'effacer un espace, l'abonnement s'arrête chez Stripe, tout de suite. Si Stripe ne confirme pas, rien n'est effacé : personne ne doit payer un espace qui n'existe plus. */
export async function arreterAvantSuppression(org: string): Promise<Arret | null> {
  const db = adminClient(); if (!db) return { ligne: null, destinataires: [], espace: "" }; // sans clé serveur, aucun abonnement n'a pu être créé
  const [{ data: l, error }, { data: gens }] = await Promise.all([db.from("subscriptions").select("stripe_customer_id, status").eq("organization_id", org).maybeSingle(), db.from("organization_members").select("profiles(email), organizations(name)").eq("organization_id", org).eq("role", "proprietaire")]);
  if (error) return null; const base = { destinataires: (gens ?? []).flatMap((g) => g.profiles?.email ?? []), espace: gens?.[0]?.organizations?.name ?? "" };
  if (!l?.stripe_customer_id) return { ligne: null, ...base };
  const st = stripe(); if (!st) return vivant(l.status) ? null : { ligne: null, ...base };
  try {
    let arret: Ligne | null = null;
    for (const x of (await st.checkout.sessions.list({ customer: l.stripe_customer_id, status: "open", limit: 20 })).data) await st.checkout.sessions.expire(x.id).catch(() => {});
    for (const x of (await st.subscriptions.list({ customer: l.stripe_customer_id, status: "all", limit: 100 })).data) if (x.metadata.app === APP && !["canceled", "incomplete_expired"].includes(x.status)) arret = ligne(await st.subscriptions.cancel(x.id, { cancellation_details: { comment: SUPPRIME } }));
    return { ligne: arret, ...base };
  } catch (e) { if ((e as { code?: string }).code === "resource_missing") return { ligne: null, ...base }; console.error("abonnement", (e as Error).message); return null; }
}
/** Une fois l'espace effacé : la confirmation que plus rien ne sera prélevé. */
export async function confirmerSuppression(a: Arret) {
  if (!a.ligne) return; const m = email("suppression", { ligne: a.ligne, espace: a.espace, site: process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100" });
  for (const d of a.destinataires) if (!(await sendEmail(d, m.sujet, m.html, m.text))) console.error("email", "suppression non envoyée");
}
