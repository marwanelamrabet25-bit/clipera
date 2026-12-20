import { ChartColumn } from "lucide-react";
import Link from "next/link";
import { ActivityChart, type ActivityPoint } from "@/components/charts/activity-chart";
import { BarList } from "@/components/charts/bar-list";
import { PROVIDER_LABEL, websiteLabel } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, Stat } from "@/components/ui/misc";
import { INTERACTION_TYPES, labelOf } from "@/domain/crm/labels";
import { formatNumber, sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";

type Analytics = {
  period_days: number;
  base_total: number;
  tracked_total: number;
  sector_conversion: { label: string; tracked: number; contacted: number; replied: number; meetings: number; won: number }[];
  channels: { type: string; count: number; prospects: number; positive: number }[];
  weekly: ActivityPoint[];
  score_buckets: { label: string; count: number }[];
  website: { status: string; count: number }[];
  sources: { provider: string; count: number }[];
  searches: { total: number; by_status: Record<string, number>; results: number };
  messages: { generated: number; sent: number; ai: number; template: number };
  followups: { created: number; done: number; overdue_open: number };
};
type Funnel = { saved: number; contacted: number; replied: number; meeting: number; won: number };

const PERIODS = [30, 90, 180, 365] as const;
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)} %` : "—");

/** Analyses commerciales calculées sur vos données réelles uniquement (aucune donnée de démonstration). */
export default async function AnalyticsPage({ searchParams }: PageProps<"/analytics">) {
  const { supabase } = await requireMember();
  const periodParam = sp((await searchParams).periode);
  const period = PERIODS.find((p) => String(p) === periodParam) ?? 90;
  const [{ data: a, error }, { data: d }] = await Promise.all([supabase.rpc("analytics_stats", { p_days: period }), supabase.rpc("dashboard_stats", { p_days: period })]);
  const s = a as Analytics | null;
  const funnel = (d as { funnel?: Funnel } | null)?.funnel;

  if (error || !s) {
    return (
      <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">
        <Card>
          <EmptyState icon={<ChartColumn />} title="Analyses indisponibles" description="Les statistiques n'ont pas pu être calculées. Réessayez dans un instant." />
        </Card>
      </div>
    );
  }

  const steps = funnel
    ? [
        { label: "Prospects suivis", value: funnel.saved },
        { label: "Contactés", value: funnel.contacted },
        { label: "Ont répondu", value: funnel.replied },
        { label: "Rendez-vous", value: funnel.meeting },
        { label: "Clients signés", value: funnel.won },
      ]
    : [];
  const empty = s.base_total === 0 && s.tracked_total === 0;

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1400px] gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">Calculé en direct sur vos recherches, prospects et interactions. Aucune donnée simulée.</p>
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          {PERIODS.map((p) => (
            <Button key={p} asChild size="sm" variant={p === period ? "secondary" : "ghost"}>
              <Link href={`/analytics?periode=${p}`}>{p} j</Link>
            </Button>
          ))}
        </div>
      </div>

      {empty ? (
        <Card>
          <EmptyState
            icon={<ChartColumn />}
            title="Pas encore de données à analyser"
            description="Lancez une recherche et suivez des prospects : les analyses se construiront à partir de votre activité réelle."
            action={
              <Button asChild variant="primary">
                <Link href="/search">Lancer une recherche</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Entreprises dans la base" value={formatNumber(s.base_total)} hint={`${formatNumber(s.searches.results)} résultats sur ${period} j`} />
            <Stat label="Prospects suivis" value={formatNumber(s.tracked_total)} hint={funnel ? `${pct(funnel.contacted, funnel.saved)} contactés` : undefined} />
            <Stat label="Messages préparés" value={formatNumber(s.messages.generated)} hint={`${formatNumber(s.messages.sent)} marqués envoyés · ${formatNumber(s.messages.ai)} IA / ${formatNumber(s.messages.template)} modèles`} />
            <Stat label="Relances faites" value={formatNumber(s.followups.done)} hint={`${formatNumber(s.followups.created)} créées · ${formatNumber(s.followups.overdue_open)} en retard`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader title="Activité par semaine" description={`Interactions journalisées sur ${period} jours (semaine commençant le lundi indiqué).`} />
              <div className="p-4">
                <ActivityChart data={s.weekly} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Entonnoir commercial" description="Depuis le début (taux par rapport à l'étape précédente)." />
              <div className="grid gap-3 p-4">
                <BarList items={steps.map((x, i) => ({ label: i === 0 ? x.label : `${x.label} (${pct(x.value, steps[i - 1]!.value)})`, value: x.value }))} empty="Aucun prospect suivi." />
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title="Conversion par secteur" description="Prospects suivis par catégorie (12 premières), depuis le début." />
            {s.sector_conversion.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-subtle">
                      <th className="px-4 py-2 font-medium">Secteur</th>
                      <th className="px-4 py-2 text-right font-medium">Suivis</th>
                      <th className="px-4 py-2 text-right font-medium">Contactés</th>
                      <th className="px-4 py-2 text-right font-medium">Réponses</th>
                      <th className="px-4 py-2 text-right font-medium">Rendez-vous</th>
                      <th className="px-4 py-2 text-right font-medium">Signés</th>
                      <th className="px-4 py-2 text-right font-medium">Taux de réponse</th>
                      <th className="px-4 py-2 text-right font-medium">Taux de signature</th>
                    </tr>
                  </thead>
                  <tbody className="tabular divide-y divide-line">
                    {s.sector_conversion.map((r) => (
                      <tr key={r.label}>
                        <td className="px-4 py-2 text-fg">{r.label}</td>
                        <td className="px-4 py-2 text-right text-muted">{formatNumber(r.tracked)}</td>
                        <td className="px-4 py-2 text-right text-muted">{formatNumber(r.contacted)}</td>
                        <td className="px-4 py-2 text-right text-muted">{formatNumber(r.replied)}</td>
                        <td className="px-4 py-2 text-right text-muted">{formatNumber(r.meetings)}</td>
                        <td className="px-4 py-2 text-right text-muted">{formatNumber(r.won)}</td>
                        <td className="px-4 py-2 text-right text-fg">{pct(r.replied, r.contacted)}</td>
                        <td className="px-4 py-2 text-right text-fg">{pct(r.won, r.contacted)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="px-4 py-2 text-xs text-subtle">Taux calculés sur les prospects contactés. Sur de petits effectifs, ils restent peu significatifs.</p>
              </div>
            ) : (
              <p className="px-4 py-8 text-center text-xs text-subtle">Aucun prospect suivi.</p>
            )}
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader title="Canaux utilisés" description={`Interactions sortantes sur ${period} jours.`} />
              {s.channels.length ? (
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-subtle">
                      <th className="px-4 py-2 font-medium">Canal</th>
                      <th className="px-4 py-2 text-right font-medium">Actions</th>
                      <th className="px-4 py-2 text-right font-medium">Prospects</th>
                      <th className="px-4 py-2 text-right font-medium">Issue positive</th>
                    </tr>
                  </thead>
                  <tbody className="tabular divide-y divide-line">
                    {s.channels.map((c) => (
                      <tr key={c.type}>
                        <td className="px-4 py-2 text-fg">{labelOf(INTERACTION_TYPES, c.type)}</td>
                        <td className="px-4 py-2 text-right text-muted">{formatNumber(c.count)}</td>
                        <td className="px-4 py-2 text-right text-muted">{formatNumber(c.prospects)}</td>
                        <td className="px-4 py-2 text-right text-fg">{pct(c.positive, c.count)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="px-4 py-8 text-center text-xs text-subtle">Aucune interaction sortante sur la période.</p>
              )}
            </Card>
            <Card>
              <CardHeader title="Distribution des scores" description="Entreprises de votre base, par tranche de score d'opportunité." />
              <div className="p-4">
                <BarList items={s.score_buckets.map((b) => ({ label: b.label, value: b.count }))} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Présence web" description="Statut du site dans votre base." />
              <div className="p-4">
                <BarList items={s.website.map((w) => ({ label: websiteLabel(w.status), value: w.count }))} />
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title="Couverture des sources" description="Nombre d'entreprises documentées par chaque source." />
              <div className="p-4">
                <BarList items={s.sources.map((x) => ({ label: PROVIDER_LABEL[x.provider] ?? x.provider, value: x.count }))} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Recherches" description={`${formatNumber(s.searches.total)} recherche(s) lancée(s) sur ${period} jours.`} />
              <div className="p-4">
                <BarList
                  items={Object.entries(s.searches.by_status).map(([k, v]) => ({
                    label: { completed: "Terminées", partial: "Partielles", error: "En erreur", interrupted: "Interrompues", running: "En cours", pending: "En attente" }[k] ?? k,
                    value: v,
                  }))}
                  empty="Aucune recherche sur la période."
                />
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
