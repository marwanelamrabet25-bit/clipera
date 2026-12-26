import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { listParams, type SP } from "@/lib/list-params";
import { listVisits } from "@/lib/queries";
import { VisitsView } from "@/components/visits/list";
export const metadata: Metadata = { title: "Visites" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const p = listParams(await searchParams, ["vue", "responsable"]); const now = new Date().toISOString();
  const [l, todo] = await Promise.all([listVisits(s, p, now), s.db.from("visits").select("id, visit_reports(id)", { count: "exact", head: true }).eq("organization_id", s.org).lt("scheduled_at", now).neq("status", "annulee").is("visit_reports", null)]);
  return <VisitsView rows={l.rows} total={l.total} todo={todo.count ?? 0} />;
}
