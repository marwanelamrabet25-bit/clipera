import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { listParams, type SP } from "@/lib/list-params";
import { listTransactions } from "@/lib/queries";
import { DealsView } from "@/components/deals/view";
export const metadata: Metadata = { title: "Transactions" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const sp = await searchParams; const list = sp.vue === "liste"; const p = listParams(sp, ["etape", "statut", "responsable"]);
  if (list) { const { rows, total } = await listTransactions(s, p); return <DealsView list rows={rows} total={total} next={{}} />; }
  // Pipeline : tous les dossiers ouverts, et ceux conclus ou sans suite depuis 60 jours.
  const { rows } = await listTransactions(s, { ...p, all: true }); const since = new Date(new Date().getTime() - 60 * 864e5).toISOString(); const shown = rows.filter((t) => t.status === "ouvert" || t.stage_changed_at > since);
  const { data } = await s.db.from("tasks").select("transaction_id, title, due_date").eq("organization_id", s.org).eq("status", "a_faire").not("transaction_id", "is", null).order("due_date", { nullsFirst: false }).limit(1000);
  const next: Record<string, { title: string; due: string | null }> = {}; for (const t of data ?? []) next[t.transaction_id!] ??= { title: t.title, due: t.due_date };
  return <DealsView rows={shown} total={shown.length} next={next} />;
}
