"use server";
import { revalidatePath } from "next/cache";
import { reglerStripe, type Reglage } from "@/lib/abonnement/reglages";
import { enDirect, stripe } from "@/lib/abonnement/stripe";
import { relireEspace } from "@/lib/abonnement/synchro";
import type { Result } from "@/lib/action";
import { estPilote } from "@/lib/pilotage";
import { adminClient } from "@/lib/supabase/server";

/** Prépare le compte Stripe. La clé des messages n'est montrée qu'une fois, à la personne qui a cliqué, et n'est gardée nulle part. */
export async function preparerStripe(nouvelleCle = false): Promise<Result<{ reglages: Reglage[]; cleMessages: string | null }>> {
  if (!(await estPilote())) return { ok: false, error: "Cette page est réservée à l’administration de PILOT IMMO." };
  if (!stripe()) return { ok: false, error: "La clé secrète de Stripe n’est pas encore enregistrée." };
  try { const data = await reglerStripe(nouvelleCle === true); revalidatePath("/pilotage"); return { ok: true, data }; }
  catch (e) { const x = e as { message: string; type?: string }; console.error("pilotage", x.type, x.message); return { ok: false, error: x.type === "StripeAuthenticationError" ? "Stripe refuse cette clé secrète. Vérifiez qu’elle est complète et toujours active." : x.type === "StripePermissionError" ? "Cette clé Stripe n’a pas tous les droits nécessaires. Utilisez la clé secrète du compte, ou ajoutez les droits indiqués dans la documentation." : "Stripe a refusé la préparation. Rien n’est perdu : relancez dans un instant." }; }
}

/** Avec des clés de test seulement : rapproche la fin d'un essai, pour voir partir le rappel puis le premier paiement sans attendre trente jours. */
export async function avancerEssai(org: string, quand: "bientot" | "maintenant"): Promise<Result> {
  if (!(await estPilote())) return { ok: false, error: "Cette page est réservée à l’administration de PILOT IMMO." };
  const s = stripe(), db = adminClient(); if (!s || !db || enDirect()) return { ok: false, error: "Cette action n’existe qu’avec les clés de test de Stripe." };
  const { data: l } = await db.from("subscriptions").select("stripe_subscription_id, status, livemode").eq("organization_id", org).maybeSingle();
  if (!l?.stripe_subscription_id || l.livemode || l.status !== "trialing") return { ok: false, error: "Cet essai n’est plus en cours. Rechargez la page." };
  try { await s.subscriptions.update(l.stripe_subscription_id, { trial_end: quand === "maintenant" ? "now" : Math.floor(Date.now() / 1000) + 2 * 86400, proration_behavior: "none" }); await relireEspace(org, true); revalidatePath("/pilotage"); return { ok: true }; }
  catch (e) { console.error("pilotage", (e as Error).message); return { ok: false, error: "Stripe a refusé ce changement. Relancez dans un instant." }; }
}
