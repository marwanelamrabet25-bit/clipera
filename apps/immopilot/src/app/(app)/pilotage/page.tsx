import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PERIODES, Suivi } from "@/components/pilotage/mesure";
import { MiseEnService } from "@/components/pilotage/service";
import { PageHeader } from "@/components/ui/misc";
import { codeDeTest, enDirect, manques, reserveAuxTests, stripe } from "@/lib/abonnement/stripe";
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
  return (
    <div className="space-y-5"><PageHeader title="Pilotage du site" />
      <MiseEnService manques={manques()} stripe={!!stripe()} reel={enDirect()} lienTest={stripe() && reserveAuxTests() ? adresse(`/inscription?test=${codeDeTest()}`) : null} dernierMessage={dernier ? ago(dernier.received_at) : null} adresse={ADRESSE} />
      <Suivi m={mesure} periode={periode} reel={enDirect()} /></div>
  );
}
