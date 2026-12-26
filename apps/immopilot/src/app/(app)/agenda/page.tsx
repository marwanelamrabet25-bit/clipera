import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { addDays, mondayOf, parisDate, parisToUtc } from "@/lib/format";
import { Agenda } from "@/components/agenda/agenda";
export const metadata: Metadata = { title: "Agenda" };
export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string; vue?: string; qui?: string }> }) {
  const s = await getSession(); const q = await searchParams; const today = parisDate(); const date = /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(q.date ?? "") ? q.date! : today;
  const from = mondayOf(`${date.slice(0, 7)}-01`), to = addDays(from, 42); const who = /^[0-9a-f-]{36}$/i.test(q.qui ?? "") ? q.qui! : q.qui === "tous" ? null : s.uid;
  let a = s.db.from("appointments").select("id, type, title, starts_at, ends_at, status, location, notes, assigned_to, contact_id, property_id, contacts(id, display_name, phone), properties(id, title, type, city, address, postal_code), visits(id, status, visit_reports(id))").eq("organization_id", s.org).gte("starts_at", parisToUtc(addDays(from, -7)).toISOString()).lt("starts_at", parisToUtc(addDays(to, 7)).toISOString()).order("starts_at").limit(1000);
  let t = s.db.from("tasks").select("id, title, due_date, priority").eq("organization_id", s.org).eq("status", "a_faire").gte("due_date", addDays(from, -7)).lt("due_date", addDays(to, 7)).order("priority_rank").limit(500);
  if (who) { a = a.eq("assigned_to", who); t = t.eq("assigned_to", who); }
  const [ap, ta] = await Promise.all([a, t]);
  return <Agenda key={who ?? "tous"} date={date} view={q.vue === "jour" || q.vue === "mois" ? q.vue : "semaine"} who={who} items={ap.data ?? []} tasks={ta.data ?? []} />;
}
