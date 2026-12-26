import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { DOC_SEL, LOG_SEL, TASK_SEL } from "@/lib/selects";
import { MandateSheet } from "@/components/mandates/sheet";
type P = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => { if (!/^[0-9a-f-]{36}$/i.test(id)) return null; const { db, org } = await getSession(); return (await db.from("mandates").select("*, contacts(id, display_name, phone, email), properties(id, title, type, city, address, postal_code, price)").eq("id", id).eq("organization_id", org).maybeSingle()).data; });
export async function generateMetadata({ params }: P): Promise<Metadata> { const m = await load((await params).id); return { title: m?.number ? `Mandat n° ${m.number}` : "Mandat" }; }
export default async function Page({ params }: P) {
  const { id } = await params; const m = await load(id); if (!m) notFound(); const { db, org } = await getSession();
  const [logs, tasks, docs, deals, missing] = await Promise.all([db.from("activity_logs").select(LOG_SEL).eq("mandate_id", id).order("occurred_at", { ascending: false }).limit(200), db.from("tasks").select(TASK_SEL).eq("mandate_id", id).neq("status", "annulee"), db.from("documents").select(DOC_SEL).eq("mandate_id", id).order("created_at", { ascending: false }), db.from("transactions").select("id, title, status, pipeline_stages(label)").eq("mandate_id", id), db.rpc("missing_documents", { p_org: org, p_mandate: id })]);
  return <MandateSheet m={m} logs={logs.data ?? []} tasks={tasks.data ?? []} docs={docs.data ?? []} deals={deals.data ?? []} missing={m.status === "actif" || m.status === "brouillon" ? (missing.data ?? []) : []} />;
}
