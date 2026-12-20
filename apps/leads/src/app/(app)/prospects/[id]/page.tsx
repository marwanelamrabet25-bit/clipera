import { notFound } from "next/navigation";
import { FicheView } from "@/components/fiche/fiche-view";
import { sp } from "@/lib/utils";
import { aiStatus } from "@/server/ai/provider";
import { requireMember } from "@/server/auth";
import { loadFiche } from "@/server/companies/fiche";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Fiche entreprise : identité, coordonnées, digital, suivi commercial et assistant IA. */
export default async function FichePage({ params, searchParams }: PageProps<"/prospects/[id]">) {
  const { supabase } = await requireMember();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const data = await loadFiche(supabase, id);
  if (!data) notFound();
  const tab = sp((await searchParams).onglet) ?? "apercu";
  return <FicheView data={data} tab={tab} aiConfigured={aiStatus().configured} />;
}
