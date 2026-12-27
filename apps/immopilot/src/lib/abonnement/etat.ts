import type Stripe from "stripe";
import { ESSAI_JOURS, FORMULES, RAPPEL_JOURS, type Formule } from "../../content/offre.ts";
import { parisDate } from "../format.ts";

/** Marque posée sur tout ce que PILOT IMMO crée chez Stripe : un même compte Stripe peut servir à un autre produit. */
export const APP = "pilot-immo";
const JOUR = 864e5;
/** Après une échéance, temps laissé à Stripe pour nous dire que le paiement est passé. */
const MARGE_JOURS = 3;
/** Paiement refusé : l'espace reste ouvert pendant que Stripe réessaie, sans dépasser cette durée. */
export const REPRISES_JOURS = 30;
/** Visa demande un rappel au moins sept jours avant la fin d'un essai, Mastercard un rappel entre trois et sept jours avant : il y en a donc deux. */
export const PREMIER_RAPPEL_JOURS = 7;
/** En formule annuelle, l'email part un mois avant le renouvellement. */
export const RENOUVELLEMENT_JOURS = 30;

/** Ce que la base garde d'un abonnement Stripe. */
export type Ligne = {
  status: string; plan: Formule; /** Formule déjà programmée pour la prochaine échéance. */ next_plan: Formule | null; amount_cents: number | null; trial_end: string | null; period_start: string | null; period_end: string | null;
  cancel_at: string | null; canceled_at: string | null; ended_at: string | null; access_until: string | null; livemode: boolean; customer: string; subscription: string; user_id: string | null;
};
const iso = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);
const plus = (d: string | null, jours: number) => (d ? new Date(Date.parse(d) + jours * JOUR).toISOString() : null);
const VIVANTS = ["trialing", "active", "past_due"];
export const vivant = (status: string | null | undefined) => VIVANTS.includes(status ?? "");

/** Le passage de l'annuel au mensuel attend la fin de l'année payée : Stripe le garde dans un calendrier attaché à l'abonnement. */
const programmee = (s: Stripe.Subscription, plan: Formule): Formule | null => {
  if (!s.schedule || typeof s.schedule === "string" || !vivant(s.status)) return null; const prix = (x: string | { id: string }) => (typeof x === "string" ? x : x.id);
  const item = s.items.data[0], phase = s.schedule.phases.find((p) => p.start_date >= (item?.current_period_end ?? Infinity) - 60); const suivant = phase?.items[0]?.price;
  return suivant && item && prix(suivant) !== item.price.id ? (plan === "annuel" ? "mensuel" : "annuel") : null;
};
/** Ce qui sera prélevé à la prochaine échéance. */
export const aVenir = (l: { plan: string | null; next_plan: string | null; amount_cents: number | null }) => { const f = (l.next_plan ?? l.plan ?? "mensuel") as Formule; return { formule: f, centimes: l.next_plan || l.amount_cents == null ? FORMULES[f].centimes : l.amount_cents }; };

export function ligne(s: Stripe.Subscription): Ligne {
  const item = s.items.data[0]; const debut = iso(item?.current_period_start), fin = iso(item?.current_period_end);
  const arret = iso(s.cancel_at) ?? (s.cancel_at_period_end ? fin : null);
  const acces = s.status === "trialing" || s.status === "active" ? (arret && fin && arret <= fin ? arret : plus(fin, MARGE_JOURS))
    : s.status === "past_due" ? plus(debut, REPRISES_JOURS)
    : s.status === "canceled" ? iso(s.ended_at) : s.status === "unpaid" || s.status === "paused" ? debut : null;
  const plan: Formule = item?.price.recurring?.interval === "year" ? "annuel" : "mensuel";
  return {
    status: s.status, plan, next_plan: programmee(s, plan), amount_cents: item?.price.unit_amount ?? null,
    trial_end: iso(s.trial_end), period_start: debut, period_end: fin, cancel_at: vivant(s.status) ? arret : null, canceled_at: iso(s.canceled_at), ended_at: iso(s.ended_at), access_until: acces,
    livemode: s.livemode, customer: typeof s.customer === "string" ? s.customer : s.customer.id, subscription: s.id, user_id: s.metadata.user_id || null,
  };
}
/** Parmi les abonnements d'un même client, celui qui compte : le vivant, sinon le dernier terminé. Un premier paiement jamais abouti ne compte pas. */
export function choisir(liste: Stripe.Subscription[]): Stripe.Subscription | null {
  const rang = (s: Stripe.Subscription) => (vivant(s.status) ? 0 : s.status === "incomplete" || s.status === "incomplete_expired" ? 9 : 1);
  return liste.filter((s) => s.metadata.app === APP && rang(s) < 9).sort((a, b) => rang(a) - rang(b) || b.created - a.created)[0] ?? null;
}

// ───────── Ce que l'application en fait ─────────
export type Etat = "jamais" | "offert" | "essai" | "actif" | "impaye" | "termine";
export type LigneLue = { offered: boolean; status: string | null; plan: string | null; next_plan: string | null; amount_cents: number | null; trial_end: string | null; period_end: string | null; cancel_at: string | null; ended_at: string | null; access_until: string | null };
export type Acces = {
  etat: Etat; /** Faux : l'espace se lit et s'exporte, sans pouvoir être modifié. */ ouvert: boolean; formule: Formule | null; centimes: number | null;
  /** Formule qui prendra la suite, et montant du prochain prélèvement. */ suivante: Formule | null; aPayer: number | null;
  /** Prochaine échéance : fin de l'essai, ou fin de la période payée. */ echeance: string | null; /** Date d'arrêt déjà demandée. */ arret: string | null; /** Date de fin, une fois terminé. */ fin: string | null;
};
export function acces(l: LigneLue | null | undefined, maintenant = Date.now()): Acces {
  const vide = { formule: null, centimes: null, suivante: null, aPayer: null, echeance: null, arret: null, fin: null };
  if (l?.offered) return { etat: "offert", ouvert: true, ...vide };
  if (!l?.status) return { etat: "jamais", ouvert: false, ...vide };
  const etat: Etat = l.status === "trialing" ? "essai" : l.status === "active" ? "actif" : l.status === "past_due" ? "impaye" : "termine";
  return { etat, ouvert: !!l.access_until && Date.parse(l.access_until) > maintenant, formule: l.plan as Formule | null, centimes: l.amount_cents, suivante: l.next_plan as Formule | null, aPayer: aVenir(l).centimes, echeance: l.period_end, arret: l.cancel_at, fin: etat === "termine" ? (l.ended_at ?? l.access_until) : null };
}
/** L'échéance est passée et Stripe ne nous a rien dit : il faut aller lire chez lui. */
export const aRelire = (l: { status: string | null; period_end: string | null; synced_at?: string | null }, maintenant = Date.now()) =>
  vivant(l.status) && !!l.period_end && Date.parse(l.period_end) < maintenant && (!l.synced_at || Date.parse(l.synced_at) < maintenant - 6e5);

// ───────── Emails à envoyer ─────────
export type Modele = "essai" | "abonne" | "rappel" | "renouvellement" | "resiliation" | "maintien" | "fin";
/** Nombre de jours civils, à l'heure de Paris, entre maintenant et une date. */
export const joursAvant = (date: string, maintenant = Date.now()) => Math.round((Date.parse(parisDate(date)) - Date.parse(parisDate(new Date(maintenant)))) / JOUR);
/** Les emails dus pour cet abonnement. Chacun porte une clé : la base refuse d'envoyer deux fois la même. La formule en fait partie quand l'email annonce un montant : si elle change après coup, le bon montant est annoncé à son tour. */
export function emailsDus(l: Ligne, avant: { cancel_at: string | null; canceled_at: string | null; stripe_subscription_id: string | null } | null, maintenant = Date.now()): { cle: string; modele: Modele }[] {
  const du: { cle: string; modele: Modele }[] = []; const s = l.subscription; const v = vivant(l.status);
  if (l.status === "trialing") du.push({ cle: `essai:${s}`, modele: "essai" });
  if (l.status === "active" && !l.trial_end) du.push({ cle: `abonne:${s}`, modele: "abonne" });
  if (v && l.cancel_at) du.push({ cle: `resiliation:${s}:${l.canceled_at}`, modele: "resiliation" });
  if (v && !l.cancel_at && avant?.cancel_at && avant.stripe_subscription_id === s) du.push({ cle: `maintien:${s}:${avant.canceled_at}`, modele: "maintien" });
  if (l.status === "trialing" && !l.cancel_at && l.trial_end) {
    if (joursAvant(l.trial_end, maintenant) <= RAPPEL_JOURS) du.push({ cle: `rappel:${s}:${l.trial_end}:${l.plan}`, modele: "rappel" });
    // Un seul passage par jour, à une heure près : il faut s'y prendre un jour et une heure plus tôt pour ne jamais être en retard.
    else if (Date.parse(l.trial_end) - maintenant <= (PREMIER_RAPPEL_JOURS + 1) * JOUR + 36e5) du.push({ cle: `rappel-semaine:${s}:${l.trial_end}:${l.plan}`, modele: "rappel" });
  }
  if (l.status === "active" && l.plan === "annuel" && !l.cancel_at && l.period_end && joursAvant(l.period_end, maintenant) <= RENOUVELLEMENT_JOURS) du.push({ cle: `renouvellement:${s}:${l.period_end}:${aVenir(l).formule}`, modele: "renouvellement" });
  if (!v && l.ended_at) du.push({ cle: `fin:${s}`, modele: "fin" });
  return du;
}

// ───────── Dates de l'essai ─────────
/** Durée de vie du formulaire de carte. L'essai dure 30 jours pleins même si la carte est enregistrée à la dernière minute. */
export const FORMULAIRE_MINUTES = 60;
export const finEssai = (maintenant = Date.now()) => Math.floor((maintenant + ESSAI_JOURS * JOUR + FORMULAIRE_MINUTES * 6e4) / 1000);
