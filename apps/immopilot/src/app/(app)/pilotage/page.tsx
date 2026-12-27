import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MiseEnService } from "@/components/pilotage/service";
import { PageHeader } from "@/components/ui/misc";
import { codeDeTest, enDirect, manques, reserveAuxTests, stripe } from "@/lib/abonnement/stripe";
import { ago } from "@/lib/format";
import { estPilote } from "@/lib/pilotage";
import { ADRESSE, adresse } from "@/lib/seo";
import { adminClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Pilotage" };

/** Réservée à l'administration de PILOT IMMO. Pour tous les autres, cette page n'existe pas. */
export default async function Page() {
  if (!(await estPilote())) notFound(); const db = adminClient();
  const { data: dernier } = db ? await db.from("stripe_events").select("received_at").order("received_at", { ascending: false }).limit(1).maybeSingle() : { data: null };
  return (
    <div className="space-y-5"><PageHeader title="Pilotage du site" />
      <MiseEnService manques={manques()} stripe={!!stripe()} reel={enDirect()} lienTest={stripe() && reserveAuxTests() ? adresse(`/inscription?test=${codeDeTest()}`) : null} dernierMessage={dernier ? ago(dernier.received_at) : null} adresse={ADRESSE} /></div>
  );
}
