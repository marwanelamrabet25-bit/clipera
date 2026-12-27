import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { addDays, parisDate, parisTime, parisToUtc } from "@/lib/format";
import { LOG_SEL, TASK_SEL } from "@/lib/selects";
import { Dashboard } from "@/components/dashboard/dashboard";
export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Page({ searchParams }: { searchParams: Promise<{ vue?: string; bienvenue?: string }> }) {
  const s = await getSession(); const q = await searchParams; const team = q.vue === "equipe"; const { db, org, uid } = s; const today = parisDate(); const start = parisToUtc(today).toISOString(), end = parisToUtc(addDays(today, 1)).toISOString(), now = new Date().toISOString();
  const me = <Q extends { eq: (c: "assigned_to", v: string) => Q }>(q: Q) => (team ? q : q.eq("assigned_to", uid)); const head = { count: "exact" as const, head: true };
  const [clients, listed, mandates, visits, deals, tasks, agenda, todo, alerts, activity, any] = await Promise.all([
    me(db.from("contacts").select("id", head).eq("organization_id", org).is("archived_at", null).is("anonymized_at", null).in("status", ["nouveau", "actif"])),
    me(db.from("properties").select("id, property_statuses!inner(category)", head).eq("organization_id", org).is("archived_at", null).eq("property_statuses.category", "marche")),
    me(db.from("mandates").select("id", head).eq("organization_id", org).eq("status", "actif")),
    me(db.from("visits").select("id", head).eq("organization_id", org).in("status", ["planifiee", "en_cours"]).gte("scheduled_at", now)),
    me(db.from("transactions").select("id", head).eq("organization_id", org).eq("status", "ouvert")),
    me(db.from("tasks").select("id", head).eq("organization_id", org).eq("status", "a_faire")),
    me(db.from("appointments").select("id, type, title, starts_at, ends_at, status, location, assigned_to, contacts(id, display_name, phone), properties(id, title, type, city, address), visits(id, status, visit_reports(id))").eq("organization_id", org).neq("status", "annule").gte("starts_at", start).lt("starts_at", end)).order("starts_at"),
    me(db.from("tasks").select(TASK_SEL).eq("organization_id", org).eq("status", "a_faire").or(`due_date.lte.${today},priority.in.(urgente,haute)`)).order("priority_rank").order("due_date", { nullsFirst: false }).limit(40),
    db.rpc("get_alerts", { p_org: org, p_user: team ? undefined : uid }),
    db.from("activity_logs").select(LOG_SEL).eq("organization_id", org).order("occurred_at", { ascending: false }).limit(12),
    db.from("contacts").select("id", head).eq("organization_id", org),
  ]);
  const { data: next } = agenda.data?.length ? { data: null } : await me(db.from("appointments").select("id, title, starts_at").eq("organization_id", org).in("status", ["planifie", "confirme"]).gte("starts_at", end)).order("starts_at").limit(1).maybeSingle();
  return <Dashboard team={team} hour={Number(parisTime(new Date()).slice(0, 2))} kpis={{ clients: clients.count ?? 0, biens: listed.count ?? 0, mandats: mandates.count ?? 0, visites: visits.count ?? 0, transactions: deals.count ?? 0, taches: tasks.count ?? 0 }} agenda={agenda.data ?? []} next={next} tasks={todo.data ?? []} alerts={(alerts.data ?? []).filter((a) => a.rule !== "tache_en_retard")} activity={activity.data ?? []} fresh={!any.count && !listed.count} bienvenue={!!q.bienvenue} />;
}
