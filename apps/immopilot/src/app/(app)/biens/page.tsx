import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { listParams, type SP } from "@/lib/list-params";
import { listProperties } from "@/lib/queries";
import { signPhotos } from "@/lib/photos";
import { PropertiesView } from "@/components/biens/table";
export const metadata: Metadata = { title: "Biens" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const sp = await searchParams; const { rows, total } = await listProperties(s, listParams(sp, ["type", "statut", "categorie", "responsable", "prix", "surface", "archives"]));
  return <PropertiesView rows={rows} total={total} photos={await signPhotos(s, rows.map((p) => p.property_photos[0]?.storage_path))} cards={sp.vue === "cartes"} />;
}
