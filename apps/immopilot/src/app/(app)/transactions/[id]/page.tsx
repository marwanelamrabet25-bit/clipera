import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { APPT_SEL, DOC_SEL, LOG_SEL, TASK_SEL } from "@/lib/selects";
import { DealSheet } from "@/components/deals/sheet";
type P = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => { if (!/^[0-9a-f-]{36}$/i.test(id)) return null; const { db, org } = await getSession(); return (await db.from("transactions").select("*, pipeline_stages(label, kind), properties(id, title, type, city, price, surface, rooms), mandates(id, number), transaction_parties(role, contacts(id, display_name, phone, email))").eq("id", id).eq("organization_id", org).maybeSingle()).data; });
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await load((await params).id))?.title ?? "Dossier" }; }
export default async function Page({ params }: P) {
  const { id } = await params; const t = await load(id); if (!t) notFound(); const s = await getSession(); const { db } = s;
  const [logs, tasks, docs, appts, missing] = await Promise.all([
    db.from("activity_logs").select(LOG_SEL).eq("transaction_id", id).order("occurred_at", { ascending: false }).limit(200), db.from("tasks").select(TASK_SEL).eq("transaction_id", id).neq("status", "annulee").order("due_date"),
    db.from("documents").select(DOC_SEL).or(`transaction_id.eq.${id}${t.property_id ? `,and(property_id.eq.${t.property_id},category.eq.diagnostics)` : ""}`).order("created_at", { ascending: false }), db.from("appointments").select(APPT_SEL).eq("transaction_id", id).order("starts_at", { ascending: false }),
    t.status === "ouvert" ? db.rpc("missing_documents", { p_org: s.org, p_transaction: id }) : { data: [] },
  ]);
  return <DealSheet t={t} logs={logs.data ?? []} tasks={tasks.data ?? []} docs={docs.data ?? []} appts={appts.data ?? []} missing={missing.data ?? []} />;
}
