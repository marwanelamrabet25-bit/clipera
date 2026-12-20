import { ArrowRight, BellRing, CalendarClock, Handshake, MessageSquare, Phone, Radar, Reply, Search, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { ActivityChart, type ActivityPoint } from "@/components/charts/activity-chart";
import { BarList } from "@/components/charts/bar-list";
import { ScoreBadge, StatusBadge, WebsiteBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/misc";
import { JOB_STATUS } from "@/domain/crm/labels";
import { departmentLabel } from "@/domain/geo/france";
import { formatDateTime, formatNumber, formatTime, relativeTime, sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";
import { effectiveStatus } from "@/server/search/engine";

type Stats = {
  period_days: number;
  discovered_total: number;
  discovered_period: number;
  saved_total: number;
  saved_period: number;
  contacted_total: number;
  calls_period: number;
  messages_period: number;
  replies_period: number;
  interested_total: number;
  meetings_period: number;
  won_total: number;
  followups_open: number;
  followups_overdue: number;
  followups_today: number;
  activity: ActivityPoint[];
  pipeline: { key: string; label: string; color: string; kind: string; count: number }[];
  by_sector: { label: string; count: number }[];
  by_zone: { code: string; count: number }[];
  funnel: { saved: number; contacted: number; replied: number; meeting: number; won: number };
};

const PERIODS = [7, 30, 90] as const;

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { supabase } = await requireMember();
  const sp_ = await searchParams;
  const period = PERIODS.find((p) => String(p) === sp(sp_.periode)) ?? 30;
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  const inAWeek = new Date(endOfDay.getTime() + 7 * 86400000);

  const [statsRes, urgentRes, upcomingRes, latestRes, priorityRes, jobsRes] = await Promise.all([
    supabase.rpc("dashboard_stats", { p_days: period }),
    supabase
      .from("follow_up_tasks")
      .select("id, title, due_at, type, prospects!inner(company_id, companies!inner(name, city))")
      .eq("status", "open")
      .lte("due_at", endOfDay.toISOString())
      .order("due_at")
      .limit(8),
    supabase
      .from("follow_up_tasks")
      .select("id, title, due_at, type, prospects!inner(company_id, companies!inner(name, city))")
      .eq("status", "open")
      .gt("due_at", endOfDay.toISOString())
      .lte("due_at", inAWeek.toISOString())
      .order("due_at")
      .limit(6),
    supabase.from("company_overview").select("id, name, city, category_label, score, status_label, status_color, saved_at").not("prospect_id", "is", null).order("saved_at", { ascending: false }).limit(6),
    supabase
      .from("company_overview")
      .select("id, name, city, category_label, score, website_status, status_label, status_color")
      .not("prospect_id", "is", null)
      .is("last_contact_at", null)
      .eq("do_not_contact", false)
      .eq("status_kind", "open")
      .not("score", "is", null)
      .order("score", { ascending: false })
      .limit(6),
    supabase.from("search_jobs").select("id, name, summary, status, results_count, created_at, last_activity_at").order("created_at", { ascending: false }).limit(4),
  ]);
  const s = statsRes.data as Stats | null;

  if (!s) {
    return (
      <div className="p-6">
        <EmptyState title="Statistiques indisponibles" description="La base de données n'a pas répondu. Rechargez la page dans un instant." />
      </div>
    );
  }

  const empty = s.discovered_total === 0 && s.saved_total === 0;
  const conversion = s.contacted_total > 0 ? Math.round((s.won_total / s.contacted_total) * 1000) / 10 : null;
  const replyRate = s.messages_period + s.calls_period > 0 ? Math.round((s.replies_period / (s.messages_period + s.calls_period)) * 1000) / 10 : null;

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">Données réelles de votre espace — période : {period} derniers jours.</p>
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          {PERIODS.map((p) => (
            <Link key={p} href={`/dashboard?periode=${p}`} className={`rounded-md px-2.5 py-1 text-xs ${p === period ? "bg-overlay text-fg" : "text-muted hover:text-fg"}`} aria-current={p === period ? "page" : undefined}>
              {p} j
            </Link>
          ))}
        </div>
      </div>

      {empty && (
        <Card className="overflow-hidden">
          <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex size-11 items-center justify-center rounded-xl border border-primary-line bg-primary-wash text-primary-soft">
              <Radar className="size-5" />
            </div>
            <div className="flex-1">
              <p className="text-[15px] font-semibold">Votre espace est prêt</p>
              <p className="mt-0.5 text-[13px] text-muted">Aucune entreprise n&apos;a encore été découverte. Lancez une première recherche : les entreprises trouvées dans les sources officielles et ouvertes apparaîtront ici.</p>
            </div>
            <Button asChild>
              <Link href="/search">
                <Search className="size-4" />
                Nouvelle recherche
              </Link>
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Entreprises découvertes" value={formatNumber(s.discovered_total)} hint={`+${formatNumber(s.discovered_period)} sur la période`} icon={<Radar />} />
        <Stat label="Prospects suivis" value={formatNumber(s.saved_total)} hint={`+${formatNumber(s.saved_period)} sur la période`} icon={<Users />} />
        <Stat label="Prospects contactés" value={formatNumber(s.contacted_total)} hint={conversion != null ? `Conversion en client : ${conversion.toLocaleString("fr-FR")} %` : "Aucun contact pour l'instant"} icon={<Handshake />} />
        <Stat label="Appels" value={formatNumber(s.calls_period)} hint={`${formatNumber(s.messages_period)} messages envoyés`} icon={<Phone />} />
        <Stat label="Réponses" value={formatNumber(s.replies_period)} hint={replyRate != null ? `Taux de réponse : ${replyRate.toLocaleString("fr-FR")} %` : "Sur la période"} icon={<Reply />} />
        <Stat label="Clients signés" value={formatNumber(s.won_total)} hint={`${formatNumber(s.interested_total)} intéressés · ${formatNumber(s.meetings_period)} rendez-vous`} icon={<Trophy />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Activité commerciale" description="Interactions enregistrées dans le journal, par jour" />
          <div className="p-4">
            <ActivityChart data={s.activity} />
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Relances urgentes"
            description={`${s.followups_overdue} en retard · ${s.followups_today} aujourd'hui`}
            actions={
              <Button asChild variant="ghost" size="sm">
                <Link href="/follow-ups">
                  Tout voir <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            }
          />
          {urgentRes.data?.length ? (
            <ul className="divide-y divide-line">
              {urgentRes.data.map((t) => {
                const overdue = new Date(t.due_at) < new Date(new Date().setHours(0, 0, 0, 0));
                return (
                  <li key={t.id}>
                    <Link href={`/prospects/${t.prospects.company_id}?onglet=commercial`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
                      <BellRing className={`size-4 shrink-0 ${overdue ? "text-danger-soft" : "text-warning-soft"}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px]">{t.title}</p>
                        <p className="truncate text-xs text-subtle">{t.prospects.companies.name}</p>
                      </div>
                      <Badge tone={overdue ? "red" : "orange"}>{overdue ? relativeTime(t.due_at) : formatTime(t.due_at)}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={<BellRing />} title="Rien d'urgent" description="Aucune relance en retard ou prévue aujourd'hui." className="py-10" />
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title="Pipeline" description="Prospects suivis par statut" actions={<Button asChild variant="ghost" size="sm"><Link href="/pipeline">Ouvrir</Link></Button>} />
          <div className="p-4">
            <BarList items={s.pipeline.filter((p) => p.count > 0).map((p) => ({ label: p.label, value: p.count, href: `/prospects?vue=suivis&statut=${p.key}` }))} empty="Aucun prospect suivi pour l'instant." />
          </div>
        </Card>
        <Card>
          <CardHeader title="Secteurs" description="Prospects suivis par secteur (8 premiers)" />
          <div className="p-4">
            <BarList items={s.by_sector.map((x) => ({ label: x.label, value: x.count }))} empty="Aucun prospect suivi." />
          </div>
        </Card>
        <Card>
          <CardHeader title="Zones" description="Prospects suivis par département (8 premiers)" />
          <div className="p-4">
            <BarList items={s.by_zone.map((x) => ({ label: x.code === "??" ? "Département inconnu" : departmentLabel(x.code), value: x.count }))} empty="Aucun prospect suivi." />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Opportunités prioritaires" description="Prospects suivis jamais contactés, par score" />
          {priorityRes.data?.length ? (
            <ul className="divide-y divide-line">
              {priorityRes.data.map((c) => (
                <li key={c.id}>
                  <Link href={`/prospects/${c.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
                    <ScoreBadge score={c.score} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px]">{c.name}</p>
                      <p className="truncate text-xs text-subtle">{[c.category_label, c.city].filter(Boolean).join(" · ")}</p>
                    </div>
                    <WebsiteBadge status={c.website_status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Aucune opportunité en attente" description="Les prospects suivis non contactés apparaîtront ici, classés par score." className="py-10" />
          )}
        </Card>
        <Card>
          <CardHeader title="Prochaines actions" description="Relances des 7 prochains jours" />
          {upcomingRes.data?.length ? (
            <ul className="divide-y divide-line">
              {upcomingRes.data.map((t) => (
                <li key={t.id}>
                  <Link href={`/prospects/${t.prospects.company_id}?onglet=commercial`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
                    <CalendarClock className="size-4 shrink-0 text-primary-soft" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px]">{t.title}</p>
                      <p className="truncate text-xs text-subtle">{t.prospects.companies.name}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted">{formatDateTime(t.due_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<CalendarClock />} title="Agenda libre" description="Aucune relance prévue dans les 7 prochains jours." className="py-10" />
          )}
        </Card>
        <Card>
          <CardHeader title="Derniers prospects" description="Ajoutés récemment au suivi" actions={<Button asChild variant="ghost" size="sm"><Link href="/prospects?vue=suivis">Tout voir</Link></Button>} />
          {latestRes.data?.length ? (
            <ul className="divide-y divide-line">
              {latestRes.data.map((c) => (
                <li key={c.id}>
                  <Link href={`/prospects/${c.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px]">{c.name}</p>
                      <p className="truncate text-xs text-subtle">{[c.category_label, c.city].filter(Boolean).join(" · ")}</p>
                    </div>
                    <StatusBadge label={c.status_label} color={c.status_color} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<MessageSquare />} title="Aucun prospect suivi" description="Depuis une recherche, ajoutez des entreprises au suivi." className="py-10" />
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Recherches récentes" actions={<Button asChild variant="ghost" size="sm"><Link href="/research-history">Historique</Link></Button>} />
        {jobsRes.data?.length ? (
          <ul className="grid divide-y divide-line md:grid-cols-2 md:divide-y-0 xl:grid-cols-4">
            {jobsRes.data.map((j) => {
              const st = JOB_STATUS[effectiveStatus(j)] ?? JOB_STATUS.pending!;
              return (
                <li key={j.id}>
                  <Link href={`/search?job=${j.id}`} className="block px-4 py-3 hover:bg-hover">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[13px] font-medium">{j.name}</p>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-subtle">
                      {formatNumber(j.results_count)} résultats · {relativeTime(j.created_at)}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={<Search />} title="Aucune recherche" description="Vos recherches et leur état (terminée, partielle, en erreur) apparaîtront ici." className="py-8" />
        )}
      </Card>
    </div>
  );
}
