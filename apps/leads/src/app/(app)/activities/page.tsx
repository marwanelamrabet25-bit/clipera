import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { INTERACTION_TYPES, labelOf, OUTCOMES } from "@/domain/crm/labels";
import { cn, formatNumber, formatTime, sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";
import { requestTime } from "@/server/time";

const PAGE = 50;
const PERIODS = [
  { id: "7", label: "7 jours" },
  { id: "30", label: "30 jours" },
  { id: "90", label: "90 jours" },
  { id: "tout", label: "Tout" },
] as const;
const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });

/** Journal de toutes les interactions commerciales (appels, messages, rendez-vous, notes). */
export default async function ActivitiesPage({ searchParams }: PageProps<"/activities">) {
  const { supabase } = await requireMember();
  const params = await searchParams;
  const type = INTERACTION_TYPES.some((t) => t.id === sp(params.type)) ? sp(params.type)! : null;
  const period = PERIODS.find((p) => p.id === sp(params.periode))?.id ?? "30";
  const page = Math.max(1, Number(sp(params.page)) || 1);
  const since = period === "tout" ? null : new Date(requestTime() - Number(period) * 86400000).toISOString();

  let q = supabase
    .from("prospect_interactions")
    .select("id, type, direction, outcome, summary, note, occurred_at, next_action, next_action_at, ai_message_id, prospects!inner(company_id, companies!inner(name, city))", { count: "exact" });
  if (type) q = q.eq("type", type);
  if (since) q = q.gte("occurred_at", since);
  const { data, count } = await q.order("occurred_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  const rows = data ?? [];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  const groups: { key: string; label: string; items: typeof rows }[] = [];
  for (const r of rows) {
    const k = dayKey.format(new Date(r.occurred_at));
    const g = groups.at(-1);
    if (g?.key === k) g.items.push(r);
    else groups.push({ key: k, label: dayFmt.format(new Date(r.occurred_at)), items: [r] });
  }

  const href = (patch: Record<string, string | null>) => {
    const o: Record<string, string> = { periode: period, ...(type ? { type } : {}), page: String(page) };
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) delete o[k];
      else o[k] = v;
    }
    if (o.periode === "30") delete o.periode;
    if (o.page === "1") delete o.page;
    const qs = new URLSearchParams(o).toString();
    return `/activities${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1100px] gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          {PERIODS.map((p) => (
            <Button key={p.id} asChild size="sm" variant={p.id === period ? "secondary" : "ghost"}>
              <Link href={href({ periode: p.id, page: null })}>{p.label}</Link>
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button asChild size="sm" variant={!type ? "secondary" : "ghost"}>
            <Link href={href({ type: null, page: null })}>Tous les types</Link>
          </Button>
          {INTERACTION_TYPES.map((t) => (
            <Button key={t.id} asChild size="sm" variant={type === t.id ? "secondary" : "ghost"}>
              <Link href={href({ type: t.id, page: null })}>{t.label}</Link>
            </Button>
          ))}
        </div>
        <span className="ml-auto text-xs text-subtle">{formatNumber(total)} interaction(s)</span>
      </div>

      {groups.length ? (
        <div className="grid gap-4">
          {groups.map((g) => (
            <section key={g.key} className="grid gap-2">
              <h3 className="text-xs font-medium capitalize text-muted">{g.label}</h3>
              <Card>
                <ul className="divide-y divide-line">
                  {g.items.map((i) => (
                    <li key={i.id} className="flex gap-3 px-4 py-3">
                      <span className="tabular w-11 shrink-0 pt-0.5 text-xs text-subtle">{formatTime(i.occurred_at)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link href={`/prospects/${i.prospects.company_id}?onglet=commercial`} className="text-[13px] font-medium text-fg hover:underline">
                            {i.prospects.companies.name}
                          </Link>
                          {i.prospects.companies.city && <span className="text-xs text-subtle">{i.prospects.companies.city}</span>}
                          <Badge tone="outline">{labelOf(INTERACTION_TYPES, i.type)}</Badge>
                          {i.direction === "inbound" && <Badge tone="violet">Entrant</Badge>}
                          {i.outcome && (
                            <Badge tone={i.outcome === "interested" || i.outcome === "meeting_booked" ? "green" : i.outcome === "not_interested" ? "red" : "neutral"}>{labelOf(OUTCOMES, i.outcome)}</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-[13px] text-muted">{i.summary}</p>
                        {i.note && <p className="mt-0.5 line-clamp-3 whitespace-pre-wrap text-xs text-subtle">{i.note}</p>}
                        {i.next_action && <p className="mt-0.5 text-xs text-primary-soft">Prochaine action : {i.next_action}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState icon={<Activity />} title="Aucune activité sur la période" description="Journalisez vos appels, messages et rendez-vous depuis les fiches prospects : ils apparaîtront ici." />
        </Card>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button asChild size="sm" variant="ghost" className={cn(page <= 1 && "pointer-events-none opacity-40")}>
            <Link href={href({ page: String(page - 1) })} aria-disabled={page <= 1}>
              <ChevronLeft />
              Précédent
            </Link>
          </Button>
          <span className="tabular text-xs text-subtle">
            Page {page} / {pages}
          </span>
          <Button asChild size="sm" variant="ghost" className={cn(page >= pages && "pointer-events-none opacity-40")}>
            <Link href={href({ page: String(page + 1) })} aria-disabled={page >= pages}>
              Suivant
              <ChevronRight />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
