import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { EstimationSheet } from "@/components/mandates/estimation-sheet";
export const metadata: Metadata = { title: "Estimation" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const { db, org } = await getSession();
  const { data: e } = await db.from("estimations").select("*, properties(*, owner:contacts!properties_owner_id_organization_id_fkey(id, display_name))").eq("id", id).eq("organization_id", org).maybeSingle(); if (!e || !e.properties) notFound();
  // Références internes : nos ventes conclues du même type, jamais des chiffres de marché inventés.
  const { data: sold } = await db.from("transactions").select("id, title, price, deed_date, closed_at, properties!inner(id, type, city, surface)").eq("organization_id", org).eq("status", "gagne").eq("properties.type", e.properties.type).neq("property_id", e.property_id).not("price", "is", null).not("properties.surface", "is", null).order("closed_at", { ascending: false }).limit(12);
  return <EstimationSheet key={e.updated_at} e={{ ...e, comparables: e.comparables as never }} p={e.properties} sold={sold ?? []} />;
}
