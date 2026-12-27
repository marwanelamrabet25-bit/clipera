"use server";
import { revalidatePath } from "next/cache";
import { reglerStripe, type Reglage } from "@/lib/abonnement/reglages";
import { stripe } from "@/lib/abonnement/stripe";
import type { Result } from "@/lib/action";
import { estPilote } from "@/lib/pilotage";

/** Prépare le compte Stripe. La clé des messages n'est montrée qu'une fois, à la personne qui a cliqué, et n'est gardée nulle part. */
export async function preparerStripe(nouvelleCle = false): Promise<Result<{ reglages: Reglage[]; cleMessages: string | null }>> {
  if (!(await estPilote())) return { ok: false, error: "Cette page est réservée à l’administration de PILOT IMMO." };
  if (!stripe()) return { ok: false, error: "La clé secrète de Stripe n’est pas encore enregistrée." };
  try { const data = await reglerStripe(nouvelleCle === true); revalidatePath("/pilotage"); return { ok: true, data }; }
  catch (e) { const x = e as { message: string; type?: string }; console.error("pilotage", x.type, x.message); return { ok: false, error: x.type === "StripeAuthenticationError" ? "Stripe refuse cette clé secrète. Vérifiez qu’elle est complète et toujours active." : x.type === "StripePermissionError" ? "Cette clé Stripe n’a pas tous les droits nécessaires. Utilisez la clé secrète du compte, ou ajoutez les droits indiqués dans la documentation." : "Stripe a refusé la préparation. Rien n’est perdu : relancez dans un instant." }; }
}
