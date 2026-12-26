import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { addDays, addMonths, daysBetween, parisDate } from "@/lib/format";
import { StatsView, type Stats } from "@/components/stats/view";
export const metadata: Metadata = { title: "Statistiques" };
const D = /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/;
export default async function Page({ searchParams }: { searchParams: Promise<{ periode?: string; du?: string; au?: string; qui?: string }> }) {
  const s = await getSession(); const q = await searchParams; const today = parisDate(); const y = today.slice(0, 4); const m0 = `${today.slice(0, 7)}-01`; const quarter = `${y}-${String(Math.floor((Number(today.slice(5, 7)) - 1) / 3) * 3 + 1).padStart(2, "0")}-01`;
  const per = q.periode ?? "annee"; let [from, to] = per === "mois" ? [m0, today] : per === "trimestre" ? [quarter, today] : per === "12mois" ? [addMonths(m0, -11), today] : per === "precedente" ? [`${Number(y) - 1}-01-01`, `${Number(y) - 1}-12-31`] : [`${y}-01-01`, today];
  if (per === "libre" && D.test(q.du ?? "") && D.test(q.au ?? "") && q.du! <= q.au! && daysBetween(q.du!, q.au!) < 1100) [from, to] = [q.du!, q.au!];
  // Sans rôle de direction, chacun voit ses propres résultats.
  const who = s.caps.gestion ? (/^[0-9a-f-]{36}$/i.test(q.qui ?? "") ? q.qui! : null) : s.uid; const len = daysBetween(from, to) + 1; const pf = per === "annee" || per === "precedente" || per === "12mois" ? addMonths(from, -12) : per === "mois" ? addMonths(from, -1) : per === "trimestre" ? addMonths(from, -3) : addDays(from, -len); const pt = per === "annee" || per === "precedente" || per === "12mois" ? addMonths(to, -12) : per === "mois" ? addMonths(to, -1) : per === "trimestre" ? addMonths(to, -3) : addDays(from, -1);
  const [cur, prev, month, obj] = await Promise.all([s.db.rpc("org_stats", { p_org: s.org, p_from: from, p_to: to, p_user: who ?? undefined }), s.db.rpc("org_stats", { p_org: s.org, p_from: pf, p_to: pt, p_user: who ?? undefined }), s.db.rpc("org_stats", { p_org: s.org, p_from: m0, p_to: today }), s.db.from("objectives").select("*").eq("organization_id", s.org).eq("month", m0)]);
  if (cur.error) throw new Error("Statistiques indisponibles");
  return <StatsView s={cur.data as unknown as Stats} prev={(prev.data ?? null) as unknown as Stats | null} month={(month.data ?? null) as unknown as Stats | null} objectives={(obj.data ?? []).filter((o) => s.caps.gestion || !o.user_id || o.user_id === s.uid)} from={from} to={to} per={per} who={who} monthStart={m0} />;
}
