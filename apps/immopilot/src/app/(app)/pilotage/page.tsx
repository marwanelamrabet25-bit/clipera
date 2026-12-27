import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PERIODES, Suivi } from "@/components/pilotage/mesure";
import { EspacesDeTest, MiseEnService } from "@/components/pilotage/service";
import { PageHeader } from "@/components/ui/misc";
import { codeDeTest, constater, enDirect, manques, reserveAuxTests, stripe } from "@/lib/abonnement/stripe";
import { EXPERIENCE } from "@/content/experience";
import { ago } from "@/lib/format";
import { lireMesure } from "@/lib/mesure/serveur";
import { estPilote } from "@/lib/pilotage";
import { ADRESSE, adresse } from "@/lib/seo";
import { adminClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Pilotage" };

/** Réservée à l'administration de PILOT IMMO. Pour tous les autres, cette page n'existe pas. */
export default async function Page({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  if (!(await estPilote())) notFound(); const db = adminClient(); const q = Number((await searchParams).periode), periode = PERIODES.some(([j]) => j === q) ? q : 30;
  const mesure = await lireMesure(periode, EXPERIENCE.active ? EXPERIENCE.debut : null); const { data: dernier } = db ? await db.from("stripe_events").select("received_at").order("received_at", { ascending: false }).limit(1).maybeSingle() : { data: null };
  const { data: essais } = db && stripe() && !enDirect() ? await db.from("subscriptions").select("organization_id, status, period_end, organizations(name)").eq("offered", false).eq("livemode", false).in("status", ["trialing", "active", "past_due"]).order("synced_at", { ascending: false }).limit(10) : { data: null };
  const reste = manques(), constat = await constater(); if (constat && !reste.some((m) => m.nom === constat.nom)) reste.push(constat);
  return (
    <div className="space-y-5"><PageHeader title="Pilotage du site" />
      <MiseEnService manques={reste} stripe={!!stripe()} cle={!!process.env.STRIPE_WEBHOOK_SECRET} reel={enDirect()} lienTest={stripe() && reserveAuxTests() ? adresse(`/inscription?test=${codeDeTest()}`) : null} dernierMessage={dernier ? ago(dernier.received_at) : null} adresse={ADRESSE} />
      {!!essais?.length && <EspacesDeTest espaces={essais.map((e) => ({ id: e.organization_id, nom: e.organizations?.name ?? "Espace", etat: e.status ?? "", echeance: e.period_end }))} />}
      <Suivi m={mesure} periode={periode} reel={enDirect()} /></div>
  );
}
