import "server-only";
import Stripe from "stripe";
import { FORMULES, type Formule } from "@/content/offre";
import { EMAILS, societeComplete } from "@/content/societe";
import { emailConfigured } from "@/lib/email";
import { APP } from "./etat";

const secret = () => process.env.STRIPE_SECRET_KEY?.trim() || null;
export const cleNavigateur = () => process.env.STRIPE_PUBLISHABLE_KEY?.trim() || null;
/** Vrai avec de vraies clés, faux avec les clés de test de Stripe. */
export const enDirect = () => /_live_/.test(secret() ?? "");

let client: { cle: string; stripe: Stripe } | null = null;
export function stripe(): Stripe | null {
  const cle = secret(); if (!cle) return null;
  if (client?.cle === cle) return client.stripe;
  // Tests automatiques : un faux Stripe sur cette machine, jamais une autre adresse.
  const u = process.env.STRIPE_API_LOCALE ? new URL(process.env.STRIPE_API_LOCALE) : null; const local = u && ["127.0.0.1", "localhost"].includes(u.hostname);
  client = { cle, stripe: new Stripe(cle, { maxNetworkRetries: 2, timeout: 15_000, telemetry: false, appInfo: { name: "PILOT IMMO" }, ...(local ? { host: u.hostname, port: u.port, protocol: "http" as const } : {}) }) };
  return client.stripe;
}

/** Ce qu'il reste à régler avant d'ouvrir les inscriptions. Une promesse faite à l'écran (rappel par email, factures, résiliation) doit pouvoir être tenue. */
export function manques(): string[] {
  const m: string[] = []; const s = secret(), p = cleNavigateur();
  if (!s) m.push("STRIPE_SECRET_KEY : la clé secrète de Stripe");
  if (!p) m.push("STRIPE_PUBLISHABLE_KEY : la clé publique de Stripe");
  if (s && p && enDirect() !== /_live_/.test(p)) m.push("Les deux clés Stripe ne sont pas du même mode : l’une est de test, l’autre est réelle");
  if (!process.env.STRIPE_WEBHOOK_SECRET) m.push("STRIPE_WEBHOOK_SECRET : la clé qui authentifie les messages de Stripe");
  if (!process.env.SUPABASE_SECRET_KEY) m.push("SUPABASE_SECRET_KEY : la clé secrète de la base");
  if (!emailConfigured()) m.push("SMTP_HOST et SMTP_FROM : l’envoi des emails, dont le rappel avant la fin de l’essai");
  if (s && enDirect() && !societeComplete()) m.push("L’identité de l’éditeur, dans src/content/societe.ts : obligatoire pour vendre");
  if (s && enDirect() && !EMAILS) m.push("Le nom du prestataire d’emails, dans src/content/societe.ts : il figure dans la page Confidentialité");
  return m;
}
export const inscriptionsOuvertes = () => manques().length === 0;

const garde = new Map<string, { valeur: string; jusqua: number }>();
async function retenir(cle: string, lire: () => Promise<string>) {
  const k = `${enDirect()}:${cle}`, g = garde.get(k); if (g && g.jusqua > Date.now()) return g.valeur;
  const valeur = await lire(); garde.set(k, { valeur, jusqua: Date.now() + 6e5 }); return valeur;
}
/** Le prix chez Stripe doit être exactement celui qui est affiché, sinon personne ne s'abonne. */
export const prixStripe = (f: Formule) => retenir(`prix:${f}`, async () => {
  const x = FORMULES[f]; const p = (await stripe()!.prices.list({ lookup_keys: [x.lookup], active: true, limit: 1 })).data[0];
  if (!p) throw new Error(`Prix introuvable chez Stripe : ${x.lookup}. Lancez scripts/stripe-reglages.mjs.`);
  if (p.unit_amount !== x.centimes || p.currency !== "eur" || p.recurring?.interval !== x.intervalle || p.recurring.interval_count !== 1) throw new Error(`Le prix ${x.lookup} chez Stripe n’est pas celui affiché sur le site.`);
  return p.id;
});
/** Réglages du portail client de PILOT IMMO, reconnus à leur marque. Vide : ceux du compte Stripe par défaut. */
export const portailStripe = () => retenir("portail", async () => { const { data } = await stripe()!.billingPortal.configurations.list({ active: true, limit: 100 }); return data.find((c) => c.metadata?.app === APP)?.id ?? ""; });
