import { CalendarView, type CalendarMeeting } from "@/components/crm/calendar-view";
import { sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";
import { loadFollowUps } from "@/server/crm/follow-ups";

const TZ = "Europe/Paris";

function parisToday(): { y: number; m: number; key: string } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m] = parts.split("-").map(Number) as [number, number];
  return { y, m, key: parts };
}

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const { supabase } = await requireMember();
  const today = parisToday();
  const mois = sp((await searchParams).mois);
  const match = mois && /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mois);
  const year = match ? Number(match[1]) : today.y;
  const month = match ? Number(match[2]) : today.m;
  // Plage large (semaines complètes + marge de fuseau horaire).
  const from = new Date(Date.UTC(year, month - 1, 1) - 8 * 86400000).toISOString();
  const to = new Date(Date.UTC(year, month, 1) + 8 * 86400000).toISOString();
  const [followUps, { data: meetings }] = await Promise.all([
    loadFollowUps(supabase, { from, to, limit: 2000 }),
    supabase
      .from("prospect_interactions")
      .select("id, occurred_at, summary, prospects!inner(company_id, companies!inner(name))")
      .eq("type", "meeting")
      .gte("occurred_at", from)
      .lte("occurred_at", to)
      .limit(500),
  ]);
  const ms: CalendarMeeting[] = (meetings ?? []).map((x) => ({ id: x.id, at: x.occurred_at, summary: x.summary, companyId: x.prospects.company_id, company: x.prospects.companies.name }));
  return <CalendarView year={year} month={month} followUps={followUps} meetings={ms} todayKey={today.key} />;
}
