import "server-only";
import type Stripe from "stripe";
import { FORMULES, OFFRE, type Formule } from "@/content/offre";
import { adresse } from "@/lib/seo";
import { adminClient } from "@/lib/supabase/server";
import { APP } from "./etat";
import { empreinte, enDirect, oublier, RECEPTION, stripe } from "./stripe";

const PRODUIT = "pilot_immo";
/** Les messages que l'application sait traiter, voir synchro.ts. */
const MESSAGES: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "customer.subscription.trial_will_end", "customer.subscription.paused", "customer.subscription.resumed", "invoice.paid", "invoice.payment_failed", "invoice.payment_action_required", "invoice.upcoming"];
const VERSION = "2026-12-16.endive" as const;
export type Reglage = { nom: string; etat: "pret" | "cree" | "corrige" };
const absent = (e: unknown) => { if ((e as { code?: string }).code !== "resource_missing") throw e; return null; };

async function prixDe(s: Stripe, f: Formule): Promise<{ id: string; etat: Reglage["etat"] }> {
  const x = FORMULES[f]; const p = (await s.prices.list({ lookup_keys: [x.lookup], active: true, limit: 1 })).data[0];
  if (p?.unit_amount === x.centimes && p.currency === "eur" && p.recurring?.interval === x.intervalle && p.recurring.interval_count === 1) return { id: p.id, etat: "pret" };
  // Un prix Stripe ne se modifie pas : on en crée un autre, qui reprend le nom. Les abonnés en place gardent le leur.
  const n = await s.prices.create({ product: PRODUIT, currency: "eur", unit_amount: x.centimes, recurring: { interval: x.intervalle }, lookup_key: x.lookup, transfer_lookup_key: true, tax_behavior: "inclusive", nickname: `Abonnement ${x.titre.toLowerCase()}`, metadata: { app: APP } });
  return { id: n.id, etat: p ? "corrige" : "cree" };
}

/** Prépare le compte Stripe : l'offre, ses deux prix, la page de gestion des clients et la réception des messages. Peut être relancé sans risque : ce qui est déjà prêt n'est pas refait.
 *  Tout porte la marque de PILOT IMMO ; rien d'autre n'est touché sur le compte. */
export async function reglerStripe(nouvelleCle = false): Promise<{ reglages: Reglage[]; cleMessages: string | null }> {
  const s = stripe()!; const reglages: Reglage[] = [];
  const existe = await s.products.retrieve(PRODUIT).catch(absent); const offre = { name: OFFRE, description: "Logiciel de gestion pour les professionnels de l’immobilier. Tout le logiciel, pour toute l’agence.", statement_descriptor: "PILOT IMMO", metadata: { app: APP } };
  if (!existe) await s.products.create({ id: PRODUIT, ...offre }); else if (!existe.active) await s.products.update(PRODUIT, { active: true });
  reglages.push({ nom: "Offre", etat: !existe ? "cree" : existe.active ? "pret" : "corrige" });
  const mensuel = await prixDe(s, "mensuel"), annuel = await prixDe(s, "annuel");
  reglages.push({ nom: "Prix mensuel", etat: mensuel.etat }, { nom: "Prix annuel", etat: annuel.etat });

  const portail = {
    name: "PILOT IMMO", default_return_url: adresse("/parametres?section=abonnement"), business_profile: { headline: "PILOT IMMO", privacy_policy_url: adresse("/confidentialite"), terms_of_service_url: adresse("/conditions") }, metadata: { app: APP },
    features: {
      customer_update: { enabled: true, allowed_updates: ["name", "email", "address", "tax_id"] }, invoice_history: { enabled: true }, payment_method_update: { enabled: true }, subscription_cancel: { enabled: true, mode: "at_period_end", proration_behavior: "none", cancellation_reason: { enabled: false, options: ["other"] } },
      // Vers l'annuel : tout de suite, la fin du mois est déduite. Vers le mensuel : à la fin de l'année payée. Pendant l'essai : la date de fin ne bouge pas.
      subscription_update: { enabled: true, default_allowed_updates: ["price"], products: [{ product: PRODUIT, prices: [mensuel.id, annuel.id] }], proration_behavior: "always_invoice", schedule_at_period_end: { conditions: [{ type: "shortening_interval" }] }, trial_update_behavior: "continue_trial" },
    },
  } satisfies Stripe.BillingPortal.ConfigurationCreateParams;
  const c = (await s.billingPortal.configurations.list({ active: true, limit: 100 })).data.find((x) => x.metadata?.app === APP);
  if (c) await s.billingPortal.configurations.update(c.id, portail); else await s.billingPortal.configurations.create(portail);
  reglages.push({ nom: "Page de gestion pour vos clients", etat: c ? "pret" : "cree" });

  const url = RECEPTION(); const w = (await s.webhookEndpoints.list({ limit: 100 })).data.find((x) => x.url === url); let cleMessages: string | null = null;
  // Stripe ne montre la clé qu'à la création : si elle manque, le point de réception est refait.
  if (w && process.env.STRIPE_WEBHOOK_SECRET && !nouvelleCle) { const complet = MESSAGES.every((m) => w.enabled_events.includes(m)) && w.status === "enabled"; if (!complet) await s.webhookEndpoints.update(w.id, { enabled_events: MESSAGES, disabled: false }); reglages.push({ nom: "Réception des messages de Stripe", etat: complet ? "pret" : "corrige" }); }
  else { if (w) await s.webhookEndpoints.del(w.id); const n = await s.webhookEndpoints.create({ url, enabled_events: MESSAGES, api_version: VERSION, description: "PILOT IMMO", metadata: { app: APP } }); cleMessages = n.secret ?? null; if (cleMessages) await s.webhookEndpoints.update(n.id, { metadata: { app: APP, empreinte: empreinte(cleMessages) } }); reglages.push({ nom: "Réception des messages de Stripe", etat: w ? "corrige" : "cree" }); }

  // Au passage en réel, les abonnements ouverts avec une carte d'essai disparaissent : ces espaces devront s'abonner pour de vrai.
  const db = adminClient();
  if (db && enDirect()) { const { data } = await db.from("subscriptions").delete().eq("livemode", false).eq("offered", false).select("organization_id"); if (data?.length) { await db.from("trial_uses").delete().in("organization_id", data.map((x) => x.organization_id)); reglages.push({ nom: `Essais ouverts avec une carte de test : ${data.length} refermé${data.length > 1 ? "s" : ""}`, etat: "corrige" }); } }
  oublier(); return { reglages, cleMessages };
}
