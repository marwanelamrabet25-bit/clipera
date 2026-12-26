import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { signPhotos } from "@/lib/photos";
import { APPT_SEL, DOC_SEL, LOG_SEL, TASK_SEL, VISIT_SEL } from "@/lib/selects";
import { ClientSheet } from "@/components/clients/sheet";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ onglet?: string }> };
const UUID = /^[0-9a-f-]{36}$/i;
const load = cache(async (id: string) => { if (!UUID.test(id)) return null; const { db, org } = await getSession(); return (await db.from("contacts").select("*, contact_roles(role), buyer_criteria(*)").eq("id", id).eq("organization_id", org).maybeSingle()).data; });
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await load((await params).id))?.display_name ?? "Client" }; }

export default async function Page({ params }: P) {
  const { id } = await params; const s = await getSession(); const c = await load(id); if (!c) notFound(); const { db } = s;
  const [logs, owned, matches, visits, appts, tasks, docs, deals, mandates, templates] = await Promise.all([
    db.from("activity_logs").select(LOG_SEL).eq("contact_id", id).order("occurred_at", { ascending: false }).limit(300),
    db.from("properties").select("id, title, type, city, price, surface, rooms, property_statuses(label, category), property_photos(storage_path, position)").eq("owner_id", id).order("created_at", { ascending: false }).limit(50),
    c.buyer_criteria?.is_active ? db.rpc("match_buyers", { p_org: s.org, p_contact: id }) : { data: [] },
    db.from("visits").select(VISIT_SEL).eq("contact_id", id).order("scheduled_at", { ascending: false }).limit(100),
    db.from("appointments").select(APPT_SEL).eq("contact_id", id).neq("type", "visite").order("starts_at", { ascending: false }).limit(100),
    db.from("tasks").select(TASK_SEL).eq("contact_id", id).neq("status", "annulee").order("created_at", { ascending: false }).limit(100),
    db.from("documents").select(DOC_SEL).eq("contact_id", id).order("created_at", { ascending: false }).limit(100),
    db.from("transaction_parties").select("role, transactions(id, title, price, status, pipeline_stages(label, kind))").eq("contact_id", id),
    db.from("mandates").select("id, number, type, status, ends_at, properties(id, title, type, city)").eq("contact_id", id).order("created_at", { ascending: false }),
    db.from("message_templates").select("id, name, subject, body").eq("organization_id", s.org).order("name"),
  ]);
  const photos = await signPhotos(s, (owned.data ?? []).map((p) => p.property_photos.sort((a, b) => a.position - b.position)[0]?.storage_path));
  return <ClientSheet c={c} logs={logs.data ?? []} owned={owned.data ?? []} photos={photos} matches={(matches.data ?? []) as never} visits={visits.data ?? []} appts={appts.data ?? []} tasks={tasks.data ?? []} docs={docs.data ?? []} deals={deals.data ?? []} mandates={mandates.data ?? []} templates={templates.data ?? []} />;
}
