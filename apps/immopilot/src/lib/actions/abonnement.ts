"use server";
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import type Stripe from "stripe";
import { estFormule, FORMULES, OFFRE, type Formule } from "@/content/offre";
import { mentionTva } from "@/content/societe";
import { APP, choisir, FORMULAIRE_MINUTES, finEssai, vivant } from "@/lib/abonnement/etat";
import { essaiDejaUtilise } from "@/lib/abonnement/essai";
import { cleNavigateur, enDirect, inscriptionsOuvertes, portailStripe, prixStripe, stripe } from "@/lib/abonnement/stripe";
import { envoyer, synchroniser } from "@/lib/abonnement/synchro";
import type { Result } from "@/lib/action";
import { lireSession, type Session } from "@/lib/session";
import { adminClient } from "@/lib/supabase/server";

const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100";
const PANNE = "Stripe ne répond pas pour le moment. Rien n’a changé. Réessayez dans un instant.";
const RESERVE = "Seul le propriétaire de l’espace gère l’abonnement.";
const panne = (e: unknown): { ok: false; error: string } => { console.error("abonnement", (e as Error).message); return { ok: false, error: PANNE }; };
const manque = (e: unknown) => (e as { code?: string }).code === "resource_missing";

/** Le client Stripe de l'espace, créé une seule fois. Le nom et l'adresse de l'agence figurent sur ses factures. */
async function clientStripe(s: Session): Promise<string> {
  const db = adminClient()!, st = stripe()!;
  const [{ data: l }, { data: o }] = await Promise.all([db.from("subscriptions").select("stripe_customer_id, livemode").eq("organization_id", s.org).maybeSingle(), db.from("organizations").select("name, address, postal_code, city").eq("id", s.org).single()]);
  const tva = mentionTva();
  const fiche: Stripe.CustomerCreateParams = { name: o!.name, email: s.profile.email, preferred_locales: ["fr"], metadata: { app: APP, organization_id: s.org }, ...(o!.address && o!.city ? { address: { line1: o!.address, postal_code: o!.postal_code ?? undefined, city: o!.city, country: "FR" } } : {}), ...(tva ? { invoice_settings: { footer: tva } } : {}) };
  if (l?.stripe_customer_id && l.livemode === enDirect()) { try { const c = await st.customers.update(l.stripe_customer_id, fiche); return c.id; } catch (e) { if (!manque(e)) throw e; } }
  const c = await st.customers.create(fiche, { idempotencyKey: `client:${s.org}:${enDirect()}:${createHash("sha256").update(JSON.stringify(fiche)).digest("hex").slice(0, 16)}` });
  const { error } = await db.from("subscriptions").upsert({ organization_id: s.org, stripe_customer_id: c.id, livemode: enDirect() }, { onConflict: "organization_id" });
  if (error) throw new Error(`client ${error.code}`); return c.id;
}

export type Paiement = { secret: string; cle: string; test: boolean; formule: Formule; centimes: number; /** Fin de l'essai, exacte. Null : l'essai a déjà servi, le premier paiement est immédiat. */ finEssai: string | null; /** Fin de validité du formulaire. */ expire: string };
/** Prépare le formulaire de carte. La date et le montant affichés ensuite sont exactement ceux transmis à Stripe. */
export async function preparerPaiement(choix: string): Promise<Result<Paiement>> {
  const s = await lireSession(); const db = adminClient(), st = stripe(), cle = cleNavigateur();
  if (!estFormule(choix)) return { ok: false, error: "Choisissez une formule." };
  if (!s.caps.proprietaire) return { ok: false, error: RESERVE };
  if (!(await inscriptionsOuvertes()) || !db || !st || !cle) return { ok: false, error: "Le paiement en ligne n’est pas encore ouvert." };
  if (s.acces.etat !== "jamais" && s.acces.etat !== "termine") return { ok: false, error: "Cet espace a déjà un abonnement.", confirm: "deja" };
  try {
    const client = await clientStripe(s);
    // Un seul formulaire valable à la fois, et jamais deux abonnements pour un même espace, même avec deux onglets ouverts.
    for (const x of (await st.checkout.sessions.list({ customer: client, status: "open", limit: 20 })).data) await st.checkout.sessions.expire(x.id).catch(() => {});
    const liste = (await st.subscriptions.list({ customer: client, status: "all", limit: 100 })).data, actuel = choisir(liste);
    if (actuel && vivant(actuel.status)) { await synchroniser(client); revalidatePath("/", "layout"); return { ok: false, error: "Cet espace a déjà un abonnement.", confirm: "deja" }; }
    for (const x of liste) if (x.metadata.app === APP && (x.status === "unpaid" || x.status === "paused")) await st.subscriptions.cancel(x.id);
    const fin = (await essaiDejaUtilise(s.uid, s.org)) ? null : finEssai(), expire = Math.floor(Date.now() / 1000) + FORMULAIRE_MINUTES * 60, prix = await prixStripe(choix);
    const metadata = { app: APP, organization_id: s.org, user_id: s.uid, formule: choix };
    const session = await st.checkout.sessions.create({
      mode: "subscription", ui_mode: "elements", customer: client, client_reference_id: s.org, line_items: [{ price: prix, quantity: 1 }],
      allowed_payment_method_types: ["card"], payment_method_collection: "always", adaptive_pricing: { enabled: false }, expires_at: expire, metadata, return_url: `${site()}/abonnement/retour?session_id={CHECKOUT_SESSION_ID}`,
      subscription_data: { metadata, description: `${OFFRE}, abonnement ${FORMULES[choix].titre.toLowerCase()}`, ...(fin ? { trial_end: fin, trial_settings: { end_behavior: { missing_payment_method: "cancel" } } } : {}) },
    });
    if (!session.client_secret) throw new Error("session sans clé");
    return { ok: true, data: { secret: session.client_secret, cle, test: !enDirect(), formule: choix, centimes: FORMULES[choix].centimes, finEssai: fin ? new Date(fin * 1000).toISOString() : null, expire: new Date(expire * 1000).toISOString() } };
  } catch (e) { return panne(e); }
}

/** L'abonnement en cours de l'espace, relu dans la base côté serveur : son identifiant ne vient jamais du navigateur. */
async function courant() {
  const s = await lireSession(); if (!s.caps.proprietaire) return { s, refus: RESERVE } as const;
  const db = adminClient(), st = stripe(); if (!db || !st) return { s, refus: PANNE } as const;
  const { data: l } = await db.from("subscriptions").select("stripe_customer_id, stripe_subscription_id, status, canceled_at").eq("organization_id", s.org).maybeSingle();
  if (!l?.stripe_customer_id || !l.stripe_subscription_id) return { s, refus: "Cet espace n’a pas d’abonnement." } as const;
  return { s, st, client: l.stripe_customer_id, id: l.stripe_subscription_id, ligne: l } as const;
}
/** Un changement de formule programmé empêche Stripe de modifier l'abonnement : on l'annule d'abord. */
async function deprogrammer(st: Stripe, id: string) { const x = await st.subscriptions.retrieve(id); const k = typeof x.schedule === "string" ? x.schedule : x.schedule?.id; if (k) await st.subscriptionSchedules.release(k); }
/** Résiliation en ligne : l'accès reste ouvert jusqu'à la date déjà acquise. Après un paiement refusé, il n'y a rien d'acquis : l'arrêt est immédiat et Stripe ne réessaie plus. */
export async function resilier(): Promise<Result> {
  const c = await courant(); if ("refus" in c) return { ok: false, error: c.refus! };
  try {
    await deprogrammer(c.st, c.id);
    if (c.ligne.status === "past_due") {
      await c.st.subscriptions.cancel(c.id); // la facture refusée est annulée : elle ne reste pas due après le départ
      for (const f of (await c.st.invoices.list({ customer: c.client, status: "open", limit: 20 })).data) { const a = f.parent?.subscription_details?.subscription; if ((typeof a === "string" ? a : a?.id) === c.id) await c.st.invoices.voidInvoice(f.id!); }
    } else await c.st.subscriptions.update(c.id, { cancel_at_period_end: true });
    await synchroniser(c.client);
  } catch (e) { return panne(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
/** Annule une résiliation tant que la date n'est pas passée. */
export async function garderAbonnement(): Promise<Result> {
  const c = await courant(); if ("refus" in c) return { ok: false, error: c.refus! };
  try {
    const x = await c.st.subscriptions.retrieve(c.id); if (!vivant(x.status)) return { ok: false, error: "Cet abonnement est déjà terminé. Vous pouvez en reprendre un nouveau." };
    await c.st.subscriptions.update(c.id, x.cancel_at_period_end ? { cancel_at_period_end: false } : { cancel_at: "" });
    const suivi = await synchroniser(c.client);
    if (suivi) await envoyer("maintien", `maintien:${c.id}:${c.ligne.canceled_at}`, suivi).catch((e) => console.error("abonnement", (e as Error).message));
  } catch (e) { return panne(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
/** Annule un changement de formule programmé, tant qu'il n'a pas eu lieu. */
export async function garderFormule(): Promise<Result> {
  const c = await courant(); if ("refus" in c) return { ok: false, error: c.refus! };
  try { await deprogrammer(c.st, c.id); await synchroniser(c.client); } catch (e) { return panne(e); }
  revalidatePath("/", "layout"); return { ok: true };
}
/** Pages sécurisées de Stripe pour changer de carte, de formule, ou compléter les coordonnées de facturation. */
export async function ouvrirPortail(but: "carte" | "formule" | "coordonnees"): Promise<Result<{ url: string }>> {
  const c = await courant(); if ("refus" in c) return { ok: false, error: c.refus! };
  try {
    const retour = `${site()}/parametres?section=abonnement&maj=1`, configuration = await portailStripe(); const fini = { type: "redirect" as const, redirect: { return_url: retour } };
    const flow_data: Stripe.BillingPortal.SessionCreateParams.FlowData | undefined = but === "carte" ? { type: "payment_method_update", after_completion: fini } : but === "formule" ? { type: "subscription_update", subscription_update: { subscription: c.id }, after_completion: fini } : undefined;
    const p = await c.st.billingPortal.sessions.create({ customer: c.client, locale: "fr", return_url: retour, ...(configuration ? { configuration } : {}), ...(flow_data ? { flow_data } : {}) });
    return { ok: true, data: { url: p.url } };
  } catch (e) { return panne(e); }
}

export type Facture = { id: string; numero: string | null; date: string; centimes: number; etat: "payee" | "a_payer" | "annulee"; pdf: string | null; page: string | null };
/** Les factures de l'espace, lues chez Stripe. Celle de l'essai, à 0 €, n'apprend rien : elle n'est pas montrée. */
export async function mesFactures(): Promise<Result<Facture[]>> {
  const c = await courant(); if ("refus" in c) return { ok: false, error: c.refus! };
  try {
    const { data } = await c.st.invoices.list({ customer: c.client, limit: 48 });
    return { ok: true, data: data.filter((f) => f.status !== "draft" && f.total > 0).map((f) => ({ id: f.id!, numero: f.number, date: new Date((f.status_transitions.finalized_at ?? f.created) * 1000).toISOString(), centimes: f.total, etat: f.status === "paid" ? "payee" : f.status === "open" ? "a_payer" : "annulee", pdf: f.invoice_pdf ?? null, page: f.hosted_invoice_url ?? null })) };
  } catch (e) { return panne(e); }
}
