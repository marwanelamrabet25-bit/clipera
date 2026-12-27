import { stripe } from "@/lib/abonnement/stripe";
import { traiter } from "@/lib/abonnement/synchro";
import { adminClient } from "@/lib/supabase/server";

export const maxDuration = 60;
const non = (raison: string, status: number) => Response.json({ error: raison }, { status });

/** Messages de Stripe. Seule la signature les authentifie. En cas d'échec, Stripe renvoie le message plus tard : rien n'est perdu. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET, s = stripe(), db = adminClient();
  if (!secret || !s || !db) return non("Paiement en ligne non configuré.", 503);
  const signature = req.headers.get("stripe-signature"); if (!signature) return non("Signature absente.", 400);
  let e; try { e = await s.webhooks.constructEventAsync(await req.text(), signature, secret); } catch { return non("Signature refusée.", 400); }
  const { data: aTraiter, error } = await db.rpc("claim_stripe_event", { p_id: e.id, p_type: e.type });
  if (error) { console.error("stripe", e.type, error.code); return non("Base indisponible.", 500); }
  if (!aTraiter) return Response.json({ recu: true, deja: true });
  try { await traiter(e); } catch (x) { console.error("stripe", e.type, e.id, (x as Error).message); return non("À renvoyer.", 500); }
  await db.from("stripe_events").update({ processed_at: new Date().toISOString() }).eq("id", e.id);
  return Response.json({ recu: true });
}
