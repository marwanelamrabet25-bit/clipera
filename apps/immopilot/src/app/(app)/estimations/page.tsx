import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { PAGE_SIZE, listParams, type SP } from "@/lib/list-params";
import { EstimationsView } from "@/components/mandates/estimations";
export const metadata: Metadata = { title: "Estimations" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const p = listParams(await searchParams);
  const { data, count } = await s.db.from("estimations").select("id, status, price_low, price_high, price_advised, updated_at, assigned_to, properties!inner(id, title, type, city, address, surface)", { count: "exact" }).eq("organization_id", s.org).order("updated_at", { ascending: false }).range((p.page - 1) * PAGE_SIZE, p.page * PAGE_SIZE - 1);
  return <EstimationsView rows={data ?? []} total={count ?? 0} />;
}
