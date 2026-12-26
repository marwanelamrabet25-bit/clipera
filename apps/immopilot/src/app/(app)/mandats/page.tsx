import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { listParams, type SP } from "@/lib/list-params";
import { listMandates } from "@/lib/queries";
import { addDays, parisDate } from "@/lib/format";
import { MandatesView } from "@/components/mandates/table";
export const metadata: Metadata = { title: "Mandats" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const today = parisDate(); const p = listParams(await searchParams, ["statut", "type", "responsable"]);
  const [l, soon] = await Promise.all([listMandates(s, p, today), s.db.from("mandates").select("id", { count: "exact", head: true }).eq("organization_id", s.org).eq("status", "actif").lte("ends_at", addDays(today, 30))]);
  return <MandatesView rows={l.rows} total={l.total} soon={soon.count ?? 0} />;
}
