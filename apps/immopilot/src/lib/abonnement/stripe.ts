import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import Stripe from "stripe";
import { FORMULES, type Formule } from "@/content/offre";
import { EMAILS, societeComplete } from "@/content/societe";
import { emailConfigured } from "@/lib/email";
import { adresse } from "@/lib/seo";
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
export type Manque = { nom: string; quoi: string };
export function manques(): Manque[] {
  const m: Manque[] = []; const s = secret(), p = cleNavigateur(); const dire = (nom: string, quoi: string) => m.push({ nom, quoi });
  if (!s) dire("STRIPE_SECRET_KEY", "La clé secrète de Stripe");
  if (!p) dire("STRIPE_PUBLISHABLE_KEY", "La clé publiable de Stripe");
  if (s && p && enDirect() !== /_live_/.test(p)) dire("STRIPE_PUBLISHABLE_KEY", "Les deux clés Stripe ne vont pas ensemble : l’une est une clé de test, l’autre une clé réelle");
  if (!process.env.STRIPE_WEBHOOK_SECRET) dire("STRIPE_WEBHOOK_SECRET", "La clé qui authentifie les messages de Stripe. Le bouton « Préparer Stripe » la donne");
  if (!process.env.SUPABASE_SECRET_KEY) dire("SUPABASE_SECRET_KEY", "La clé secrète de Supabase");
  if (!emailConfigured()) dire("SMTP_HOST, SMTP_FROM", "L’envoi des emails, dont le rappel avant la fin de l’essai");
  if (!process.env.CRON_SECRET) dire("CRON_SECRET", "Une longue suite de caractères au hasard. Elle protège le passage quotidien, qui prépare les rappels");
  if (s && enDirect() && !societeComplete()) dire("src/content/societe.ts", "L’identité de l’éditeur, obligatoire pour vendre");
  if (s && enDirect() && !EMAILS) dire("src/content/societe.ts", "Le nom du prestataire d’emails, qui figure dans la page Confidentialité");
  return m;
}
/** Sur le site public, des clés de test n'ouvrent rien aux visiteurs : une carte d'essai ne doit pas donner un accès. Seul le lien de la page Pilotage le permet, pour vérifier le parcours. */
export const TEMOIN = "pilot-test";
export const codeDeTest = () => createHmac("sha256", secret() ?? "").update("inscription de test").digest("hex").slice(0, 32);
export const reserveAuxTests = () => process.env.VERCEL_ENV === "production" && !enDirect();
export async function inscriptionsOuvertes(): Promise<boolean> {
  if (manques().length || (await constater())) return false; if (!reserveAuxTests()) return true;
  const recu = Buffer.from((await cookies()).get(TEMOIN)?.value ?? ""), attendu = Buffer.from(codeDeTest()); return recu.length === attendu.length && timingSafeEqual(recu, attendu);
}

const garde = new Map<string, { valeur: string; jusqua: number }>();
async function retenir(cle: string, lire: () => Promise<string>) {
  const k = `${enDirect()}:${cle}`, g = garde.get(k); if (g && g.jusqua > Date.now()) return g.valeur;
  const valeur = await lire(); garde.set(k, { valeur, jusqua: Date.now() + 6e5 }); return valeur;
}
/** Après un changement de réglages, on relit tout. */
export const oublier = () => garde.clear();
class PasPret extends Error { constructor(readonly constat: "offre" | "messages" | "cle", message: string) { super(message); } }
export const RECEPTION = () => adresse("/api/stripe/webhook");
/** Permet de reconnaître la clé des messages sans la montrer : posée chez Stripe, sur le point de réception, au moment où la clé est créée. */
export const empreinte = (cle: string) => createHash("sha256").update(cle).digest("hex").slice(0, 16);
const reception = () => retenir("reception", async () => {
  const w = (await stripe()!.webhookEndpoints.list({ limit: 100 })).data.find((x) => x.url === RECEPTION() && x.status === "enabled"); if (!w) throw new PasPret("messages", "Point de réception absent chez Stripe.");
  if (w.metadata.empreinte && w.metadata.empreinte !== empreinte(process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "")) throw new PasPret("cle", "La clé des messages ne correspond pas."); return "ok";
});
/** Ce que seul Stripe peut nous dire : l'offre existe dans le mode de la clé, et ses messages arrivent ici. Utile au passage en réel et après un changement d'adresse. Une panne passagère de Stripe, elle, ne ferme rien. */
export async function constater(): Promise<Manque | null> {
  if (!secret()) return null; const mode = enDirect() ? "réel" : "test";
  try { await prixStripe("annuel"); await prixStripe("mensuel"); await reception(); return null; }
  catch (e) {
    if ((e as { type?: string }).type === "StripeAuthenticationError" || (e as { type?: string }).type === "StripePermissionError") return { nom: "STRIPE_SECRET_KEY", quoi: "Stripe refuse cette clé. Vérifiez qu’elle est complète, toujours active, et que c’est bien la clé secrète du compte" };
    if (!(e instanceof PasPret)) return null;
    return e.constat === "offre" ? { nom: "Préparer Stripe", quoi: `L’offre et ses prix n’existent pas encore chez Stripe, en mode ${mode}. Le bouton ci-dessous s’en charge` } : e.constat === "messages" ? { nom: "Préparer Stripe", quoi: `Stripe n’envoie pas encore ses messages à cette adresse, en mode ${mode}. Le bouton ci-dessous s’en charge` } : { nom: "STRIPE_WEBHOOK_SECRET", quoi: `La clé enregistrée n’est pas celle du mode ${mode}. Copiez celle qui s’affiche ici après la préparation, puis redéployez. Si vous ne l’avez plus, refaites-la` };
  }
}
/** Le prix chez Stripe doit être exactement celui qui est affiché, sinon personne ne s'abonne. */
export const prixStripe = (f: Formule) => retenir(`prix:${f}`, async () => {
  const x = FORMULES[f]; const p = (await stripe()!.prices.list({ lookup_keys: [x.lookup], active: true, limit: 1 })).data[0];
  if (!p) throw new PasPret("offre", `Prix introuvable chez Stripe : ${x.lookup}. Ouvrez /pilotage, puis « Préparer Stripe ».`);
  if (p.unit_amount !== x.centimes || p.currency !== "eur" || p.recurring?.interval !== x.intervalle || p.recurring.interval_count !== 1) throw new PasPret("offre", `Le prix ${x.lookup} chez Stripe n’est pas celui affiché sur le site.`);
  return p.id;
});
/** Réglages du portail client de PILOT IMMO, reconnus à leur marque. Vide : ceux du compte Stripe par défaut. */
export const portailStripe = () => retenir("portail", async () => { const { data } = await stripe()!.billingPortal.configurations.list({ active: true, limit: 100 }); return data.find((c) => c.metadata?.app === APP)?.id ?? ""; });
