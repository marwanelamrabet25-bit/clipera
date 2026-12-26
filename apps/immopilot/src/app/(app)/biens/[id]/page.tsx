import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { signPhotos } from "@/lib/photos";
import { APPT_SEL, DOC_SEL, LOG_SEL, TASK_SEL, VISIT_SEL } from "@/lib/selects";
import { propertyFull } from "@/lib/names";
import { PropertySheet } from "@/components/biens/sheet";

type P = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => { if (!/^[0-9a-f-]{36}$/i.test(id)) return null; const { db, org } = await getSession(); return (await db.from("properties").select("*, property_statuses(label, category), owner:contacts!properties_owner_id_organization_id_fkey(id, display_name, phone, email), property_photos(id, storage_path, position)").eq("id", id).eq("organization_id", org).order("position", { referencedTable: "property_photos" }).maybeSingle()).data; });
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await load((await params).id); return { title: p ? propertyFull(p) : "Bien" }; }

export default async function Page({ params }: P) {
  const { id } = await params; const s = await getSession(); const p = await load(id); if (!p) notFound(); const { db } = s;
  const [logs, buyers, visits, appts, tasks, docs, mandates, estimations, deals, marketing] = await Promise.all([
    db.from("activity_logs").select(LOG_SEL).eq("property_id", id).order("occurred_at", { ascending: false }).limit(300),
    p.archived_at ? { data: [] } : db.rpc("match_buyers", { p_org: s.org, p_property: id }),
    db.from("visits").select(VISIT_SEL).eq("property_id", id).order("scheduled_at", { ascending: false }).limit(100),
    db.from("appointments").select(APPT_SEL).eq("property_id", id).neq("type", "visite").order("starts_at", { ascending: false }).limit(50),
    db.from("tasks").select(TASK_SEL).eq("property_id", id).neq("status", "annulee").order("created_at", { ascending: false }).limit(100),
    db.from("documents").select(DOC_SEL).eq("property_id", id).order("created_at", { ascending: false }).limit(100),
    db.from("mandates").select("id, number, type, status, ends_at, price").eq("property_id", id).order("created_at", { ascending: false }),
    db.from("estimations").select("id, status, price_advised, price_low, price_high, created_at").eq("property_id", id).order("created_at", { ascending: false }),
    db.from("transactions").select("id, title, status, price, pipeline_stages(label)").eq("property_id", id).order("created_at", { ascending: false }),
    db.from("marketing_contents").select("id, kind, title, status, created_at").eq("property_id", id).order("created_at", { ascending: false }).limit(20),
  ]);
  const signed = await signPhotos(s, p.property_photos.map((x) => x.storage_path));
  return <PropertySheet p={p} photos={p.property_photos.map((x) => ({ id: x.id, url: signed[x.storage_path] ?? "" }))} logs={logs.data ?? []} buyers={(buyers.data ?? []) as never} visits={visits.data ?? []} appts={appts.data ?? []} tasks={tasks.data ?? []} docs={docs.data ?? []} mandates={mandates.data ?? []} estimations={estimations.data ?? []} deals={deals.data ?? []} marketing={marketing.data ?? []} />;
}
