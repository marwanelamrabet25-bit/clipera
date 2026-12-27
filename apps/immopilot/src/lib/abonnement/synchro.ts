import "server-only";
import type Stripe from "stripe";
import { sendEmail } from "@/lib/email";
import { noter } from "@/lib/mesure/serveur";
import { adminClient } from "@/lib/supabase/server";
import { choisir, emailsDus, ligne, vivant, type Ligne } from "./etat";
import { email, type ModeleEmail } from "./emails";
import { SUPPRIME } from "./arret";
import { stripe } from "./stripe";

const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100";
const estId = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x);
type Suivi = { org: string; ligne: Ligne; abonnement: Stripe.Subscription };

/** Lit l'abonnement chez Stripe et recopie son état dans la base. Stripe fait foi : on ne se fie jamais au contenu d'un message reçu, on relit.
 *  Les emails partent seulement depuis les messages de Stripe et le passage quotidien : un envoi raté y est toujours retenté. */
export async function synchroniser(client: string, { emails = false } = {}): Promise<Suivi | null> {
  const s = stripe(), db = adminClient(); if (!s || !db) return null;
  const lu = new Date().toISOString();
  const abonnement = choisir((await s.subscriptions.list({ customer: client, status: "all", limit: 100, expand: ["data.schedule"] })).data);
  const org = abonnement?.metadata.organization_id; if (!abonnement || !estId(org)) return null; // client d'un autre produit, ou premier paiement jamais abouti
  const l = ligne(abonnement);
  const { data, error } = await db.rpc("sync_subscription", { p_org: org, p_read_at: lu, p: l });
  if (error) throw new Error(`sync_subscription ${error.code}`);
  const r = data as { applied: boolean; previous: { cancel_at: string | null; canceled_at: string | null; stripe_subscription_id: string | null } } | null;
  if (!r) return null; // l'espace a été supprimé
  if (r.applied) {
    if (l.status === "trialing") { await noter("carte_enregistree", l.subscription, l.plan); await noter("essai_commence", l.subscription, l.plan); }
    if (l.cancel_at) await noter("resiliation", l.subscription, l.plan);
    if (l.ended_at) await noter("abonnement_termine", l.subscription, l.plan);
    if (emails && abonnement.cancellation_details?.comment !== SUPPRIME) for (const e of emailsDus(l, r.previous)) await envoyer(e.modele, e.cle, { org, ligne: l, abonnement });
  }
  return { org, ligne: l, abonnement };
}

/** Un email à chaque propriétaire de l'espace, une seule fois par clé. Un envoi raté est signalé : Stripe redemandera, et l'email repartira. */
export async function envoyer(modele: ModeleEmail, cle: string, { org, ligne: l, abonnement }: Suivi, echec?: { centimes: number; prochaine: string | null }) {
  const db = adminClient()!;
  const { data: gens } = await db.from("organization_members").select("user_id, profiles(email), organizations(name)").eq("organization_id", org).eq("role", "proprietaire");
  let rate = false;
  for (const g of gens ?? []) {
    const k = `${cle}:${g.user_id}`; const { data: pris, error } = await db.rpc("claim_email", { p_key: k, p_org: org, p_kind: modele });
    if (error) throw new Error(`claim_email ${error.code}`); if (!pris) continue;
    const m = email(modele, { ligne: l, espace: g.organizations?.name ?? "", site: site(), echec, paiementRefuse: abonnement.cancellation_details?.reason === "payment_failed" });
    if (g.profiles?.email && (await sendEmail(g.profiles.email, m.sujet, m.html, m.text))) await db.from("sent_emails").update({ sent_at: new Date().toISOString() }).eq("key", k);
    else { rate = true; await db.from("sent_emails").delete().eq("key", k); }
  }
  if (rate) throw new Error(`Email « ${modele} » non envoyé`);
}

const dernier = new Map<string, number>();
/** Relit l'abonnement d'un espace dont l'échéance est passée sans nouvelle de Stripe. Au plus une fois toutes les dix minutes. */
export async function relireEspace(org: string, toutDeSuite = false): Promise<boolean> {
  const db = adminClient(); if (!db || !stripe() || (!toutDeSuite && Date.now() - (dernier.get(org) ?? 0) < 6e5)) return false;
  dernier.set(org, Date.now());
  try { const { data } = await db.from("subscriptions").select("stripe_customer_id").eq("organization_id", org).maybeSingle(); return data?.stripe_customer_id ? !!(await synchroniser(data.stripe_customer_id)) : false; }
  catch (e) { console.error("abonnement", (e as Error).message); return false; }
}

const idDe = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : (x?.id ?? null));
/** Traite un message de Stripe déjà authentifié. Peut être rejoué sans effet double. */
export async function traiter(e: Stripe.Event) {
  if (e.type === "checkout.session.completed" || e.type.startsWith("customer.subscription.")) { const c = idDe((e.data.object as { customer?: string | { id: string } | null }).customer); if (c) await synchroniser(c, { emails: true }); return; }
  if (e.type === "invoice.paid" || e.type === "invoice.payment_failed" || e.type === "invoice.payment_action_required" || e.type === "invoice.upcoming") {
    const f = e.data.object; const c = idDe(f.customer); const s = c && (await synchroniser(c, { emails: true })); if (!s || idDe(f.parent?.subscription_details?.subscription) !== s.ligne.subscription) return;
    if (e.type === "invoice.paid" && f.amount_paid > 0) await noter("abonnement_converti", s.ligne.subscription, s.ligne.plan);
    if ((e.type === "invoice.payment_failed" || e.type === "invoice.payment_action_required") && f.amount_due > 0 && vivant(s.ligne.status)) {
      await noter("paiement_echoue", f.id!, s.ligne.plan);
      await envoyer("echec", `echec:${f.id}`, s, { centimes: f.amount_due, prochaine: f.next_payment_attempt ? new Date(f.next_payment_attempt * 1000).toISOString() : null });
    }
  }
}

/** Chaque jour : filet de sécurité si un message de Stripe s'est perdu, envoi des rappels dus, ménage. */
export async function passageQuotidien() {
  const db = adminClient(); if (!db || !stripe()) return { relus: 0, erreurs: 0 };
  const { data } = await db.from("subscriptions").select("stripe_customer_id, period_end, plan, status").eq("offered", false).in("status", ["trialing", "active", "past_due"]).lt("period_end", new Date(Date.now() + 32 * 864e5).toISOString()).not("stripe_customer_id", "is", null).order("period_end").limit(500);
  let relus = 0, erreurs = 0;
  // Mensuel : seulement à l'approche ou après l'échéance, plus tôt pendant l'essai à cause du premier rappel. Annuel : aussi pendant le mois du renouvellement.
  for (const a of (data ?? []).filter((a) => a.plan === "annuel" || Date.parse(a.period_end!) < Date.now() + (a.status === "trialing" ? 9 : 4) * 864e5)) { try { await synchroniser(a.stripe_customer_id!, { emails: true }); relus++; } catch (e) { erreurs++; console.error("abonnements", (e as Error).message); } }
  const avant = (jours: number) => new Date(Date.now() - jours * 864e5).toISOString();
  await db.from("stripe_events").delete().lt("received_at", avant(90));
  await db.from("events").delete().lt("at", new Date(new Date().setMonth(new Date().getMonth() - 13)).toISOString());
  return { relus, erreurs };
}
