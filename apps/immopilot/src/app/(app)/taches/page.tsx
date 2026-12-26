import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { PAGE_SIZE, listParams, type SP } from "@/lib/list-params";
import { TASK_SEL } from "@/lib/selects";
import { parisDate } from "@/lib/format";
import { TasksView } from "@/components/tasks/view";
export const metadata: Metadata = { title: "Tâches" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const sp = await searchParams; const p = listParams(sp, ["vue", "qui"]); const today = parisDate(); const v = p.f.vue[0] ?? "aujourdhui"; const who = p.f.qui[0] === "tous" ? null : (p.f.qui[0] ?? s.uid); const id = typeof sp.ouvrir === "string" && /^[0-9a-f-]{36}$/i.test(sp.ouvrir) ? sp.ouvrir : null;
  const when = (view: string, head: boolean) => { let q = s.db.from("tasks").select(TASK_SEL, { count: "exact", head }).eq("organization_id", s.org).eq("status", view === "terminees" ? "terminee" : "a_faire"); if (who) q = q.eq("assigned_to", who); if (view === "aujourdhui") q = q.eq("due_date", today); if (view === "en-retard") q = q.lt("due_date", today); if (view === "a-venir") q = q.or(`due_date.gt.${today},due_date.is.null`); return q; };
  let main = when(v, false); if (p.q.trim()) main = main.ilike("title", `%${p.q.trim().replace(/[%_\\]/g, " ")}%`);
  main = v === "terminees" ? main.order("completed_at", { ascending: false }) : main.order("due_date", { nullsFirst: false }).order("priority_rank").order("due_time", { nullsFirst: false });
  const [m, a, b, c, one] = await Promise.all([main.order("id").range((p.page - 1) * PAGE_SIZE, p.page * PAGE_SIZE - 1), when("aujourdhui", true), when("en-retard", true), when("a-venir", true), id ? s.db.from("tasks").select(TASK_SEL).eq("id", id).eq("organization_id", s.org).maybeSingle() : null]);
  return <TasksView rows={m.data ?? []} total={m.count ?? 0} counts={{ t: a.count ?? 0, l: b.count ?? 0, u: c.count ?? 0 }} who={who} open={one?.data ?? null} />;
}
