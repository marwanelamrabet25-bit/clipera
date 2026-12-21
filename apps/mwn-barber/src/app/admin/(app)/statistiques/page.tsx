import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { StatsChart, type ChartBucket } from "@/components/admin/stats-chart";
import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { Segmented } from "@/components/ui/segmented";
import { Input } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { euros } from "@/lib/format";
import { TZ, addDaysYmd, isoWeekday, localToInstant, localYmd, startOfWeekYmd } from "@/lib/time";

export const metadata = { title: "Statistiques" };

type Period = "semaine" | "mois" | "annee" | "perso";
type Stats = {
  completed: number; confirmed: number; requests: number; manual: number; refused: number; cancelled: number;
  expired: number; new_clients: number; revenue_cents: number; expected_cents: number; home: number; salon: number;
  series: { bucket: string; completed: number; revenue_cents: number }[];
};

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const DAYS_SHORT = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

const validYmd = (s: string | undefined): s is string => !!s && YMD.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const firstOfMonth = (ymd: string) => `${ymd.slice(0, 7)}-01`;
function addMonths(ymd: string, n: number): string {
  const y = Number(ymd.slice(0, 4));
  const m = Number(ymd.slice(5, 7)) - 1 + n;
  const d = new Date(Date.UTC(y, m, 1));
  return d.toISOString().slice(0, 10);
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
const dayNum = (ymd: string) => Number(ymd.slice(8, 10));
const monthIdx = (ymd: string) => Number(ymd.slice(5, 7)) - 1;
const fullDay = (ymd: string) => `${DAYS_SHORT[isoWeekday(ymd) - 1]} ${dayNum(ymd)} ${MONTHS_SHORT[monthIdx(ymd)]} ${ymd.slice(0, 4)}`;
const shortDate = (ymd: string) => `${dayNum(ymd)} ${MONTHS_SHORT[monthIdx(ymd)]} ${ymd.slice(0, 4)}`;

function resolve(sp: Record<string, string | undefined>, today: string) {
  const period: Period = (["semaine", "mois", "annee", "perso"] as const).includes(sp.p as Period) ? (sp.p as Period) : "mois";
  const anchor = validYmd(sp.d) ? sp.d : today;
  let from: string, to: string, bucket: "day" | "month", label: string, prev: string | null = null, next: string | null = null;

  if (period === "semaine") {
    from = startOfWeekYmd(anchor);
    to = addDaysYmd(from, 7);
    bucket = "day";
    const last = addDaysYmd(from, 6);
    label = monthIdx(from) === monthIdx(last)
      ? `Du ${dayNum(from)} au ${dayNum(last)} ${MONTHS[monthIdx(last)]} ${last.slice(0, 4)}`
      : `Du ${dayNum(from)} ${MONTHS_SHORT[monthIdx(from)]} au ${shortDate(last)}`;
    prev = addDaysYmd(from, -7);
    next = to;
  } else if (period === "annee") {
    from = `${anchor.slice(0, 4)}-01-01`;
    to = `${Number(anchor.slice(0, 4)) + 1}-01-01`;
    bucket = "month";
    label = anchor.slice(0, 4);
    prev = `${Number(anchor.slice(0, 4)) - 1}-01-01`;
    next = to;
  } else if (period === "perso") {
    let du = validYmd(sp.du) ? sp.du : firstOfMonth(today);
    let au = validYmd(sp.au) ? sp.au : today;
    if (au < du) [du, au] = [au, du];
    // Au plus trois ans d'un coup : au-delà, le graphique n'apprend plus rien.
    if (daysBetween(du, au) > 3 * 366) au = addDaysYmd(du, 3 * 366);
    from = du;
    to = addDaysYmd(au, 1);
    bucket = daysBetween(from, to) <= 62 ? "day" : "month";
    label = `Du ${shortDate(du)} au ${shortDate(au)}`;
  } else {
    from = firstOfMonth(anchor);
    to = addMonths(from, 1);
    bucket = "day";
    label = `${MONTHS[monthIdx(from)]!.replace(/^./, (c) => c.toUpperCase())} ${from.slice(0, 4)}`;
    prev = addMonths(from, -1);
    next = to;
  }
  return { period, from, to, bucket, label, prev, next, anchor };
}

function buildBuckets(from: string, to: string, bucket: "day" | "month", series: Stats["series"], period: Period): ChartBucket[] {
  const byKey = new Map(series.map((s) => [s.bucket, s]));
  const out: ChartBucket[] = [];
  if (bucket === "day") {
    for (let d = from; d < to; d = addDaysYmd(d, 1)) {
      const s = byKey.get(d);
      out.push({
        key: d,
        tick: period === "semaine"
          ? `${DAYS_SHORT[isoWeekday(d) - 1]} ${dayNum(d)}`
          : dayNum(d) === 1 && period === "perso" ? `1 ${MONTHS_SHORT[monthIdx(d)]}` : String(dayNum(d)),
        // Au-delà de deux semaines : le 1er et les multiples de 5 seulement (le reste est dans l'infobulle et le tableau).
        showTick: period === "semaine" || daysBetween(from, to) <= 14 || dayNum(d) === 1 || dayNum(d) % 5 === 0,
        label: fullDay(d),
        completed: Number(s?.completed ?? 0),
        revenueCents: Number(s?.revenue_cents ?? 0),
      });
    }
  } else {
    for (let m = firstOfMonth(from); m < to; m = addMonths(m, 1)) {
      const s = byKey.get(m);
      const multiYear = from.slice(0, 4) !== addDaysYmd(to, -1).slice(0, 4);
      out.push({
        key: m,
        tick: multiYear ? `${MONTHS_SHORT[monthIdx(m)]} ${m.slice(2, 4)}` : MONTHS_SHORT[monthIdx(m)]!,
        tickNarrow: multiYear ? undefined : MONTHS[monthIdx(m)]!.charAt(0).toUpperCase(),
        showTick: !multiYear || monthIdx(m) % 3 === 0,
        label: `${MONTHS[monthIdx(m)]} ${m.slice(0, 4)}`.replace(/^./, (c) => c.toUpperCase()),
        completed: Number(s?.completed ?? 0),
        revenueCents: Number(s?.revenue_cents ?? 0),
      });
    }
  }
  return out;
}

export default async function StatistiquesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const now = new Date();
  const today = localYmd(now);
  const r = resolve(sp, today);

  const { data, error } = await supabase.rpc("admin_stats", {
    p_from: localToInstant(r.from, "00:00", TZ).toISOString(),
    p_to: localToInstant(r.to, "00:00", TZ).toISOString(),
    p_bucket: r.bucket,
  });
  const s = (data ?? null) as Stats | null;
  const buckets = s ? buildBuckets(r.from, r.to, r.bucket, s.series, r.period) : [];
  const ended = r.to <= today;
  const isCurrent = r.from <= today && today < r.to;

  const periodHref = (p: Period) => (p === "perso" ? `?p=perso&du=${r.from}&au=${addDaysYmd(r.to, -1)}` : `?p=${p}&d=${r.anchor}`);
  const navHref = (d: string | null) => (d ? `?p=${r.period}&d=${d}` : null);
  const prevHref = navHref(r.prev);
  const nextHref = r.next && r.next <= addDaysYmd(today, 400) ? navHref(r.next) : null;

  const avg = s && s.completed > 0 ? Math.round(s.revenue_cents / s.completed) : null;
  const located = s ? s.home + s.salon : 0;

  return (
    <>
      <PageHeader title="Statistiques" description="Calculées sur les rendez-vous réellement enregistrés. Rien n'est estimé." />

      {/* Filtres : une seule ligne, au-dessus de tout */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segmented
          active={r.period}
          items={[
            { key: "semaine", label: "Semaine", href: periodHref("semaine") },
            { key: "mois", label: "Mois", href: periodHref("mois") },
            { key: "annee", label: "Année", href: periodHref("annee") },
            { key: "perso", label: "Personnalisée", href: periodHref("perso") },
          ]}
        />
        {r.period !== "perso" && (
          <div className="flex items-center gap-1">
            {prevHref ? (
              <Link href={prevHref} scroll={false} className={buttonClass("ghost", "sm", "w-9 px-0")} aria-label="Période précédente">
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
            <span className="tnum min-w-0 px-1 text-sm font-medium text-fg">{r.label}</span>
            {nextHref ? (
              <Link href={nextHref} scroll={false} className={buttonClass("ghost", "sm", "w-9 px-0")} aria-label="Période suivante">
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
            {!isCurrent && (
              <Link href={`?p=${r.period}`} scroll={false} className="ml-1 text-[13px] text-fg-3 underline-offset-4 hover:text-fg hover:underline">
                Revenir à aujourd&apos;hui
              </Link>
            )}
          </div>
        )}
      </div>

      {r.period === "perso" && (
        <form method="get" className="mb-5 flex flex-wrap items-end gap-3">
          <input type="hidden" name="p" value="perso" />
          <label className="grid gap-1.5 text-[13px] text-fg-2">
            Du
            <Input type="date" name="du" defaultValue={r.from} className="w-[168px]" required />
          </label>
          <label className="grid gap-1.5 text-[13px] text-fg-2">
            Au
            <Input type="date" name="au" defaultValue={addDaysYmd(r.to, -1)} className="w-[168px]" required />
          </label>
          <button type="submit" className={buttonClass("secondary", "md")}>Afficher</button>
        </form>
      )}

      {error || !s ? (
        <Card className="p-5 text-sm text-fg-2">Les statistiques n&apos;ont pas pu être calculées. Recharge la page ; si le problème continue, vérifie la connexion à la base.</Card>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Terminés"
              value={s.completed}
              hint={avg != null ? `${euros(avg)} en moyenne` : "Marqués terminés"}
            />
            <Stat label="Chiffre réalisé" value={euros(s.revenue_cents)} hint="Rendez-vous terminés" />
            <Stat
              label="Confirmés"
              value={s.confirmed}
              hint={s.confirmed > 0 ? `${euros(s.expected_cents)} prévus` : ended ? "Aucun en suspens" : "Pas encore terminés"}
              tone={ended && s.confirmed > 0 ? "attention" : "neutral"}
            />
            <Stat label="Demandes reçues" value={s.requests} hint={s.manual > 0 ? `+ ${s.manual} ajoutés à la main` : "Via la page de réservation"} />
          </div>

          {ended && s.confirmed > 0 && (
            <p className="-mt-2 text-[13px] text-fg-3">
              {s.confirmed} rendez-vous confirmé{s.confirmed > 1 ? "s" : ""} de cette période {s.confirmed > 1 ? "ne sont" : "n'est"} pas marqué{s.confirmed > 1 ? "s" : ""} terminé{s.confirmed > 1 ? "s" : ""} : {s.confirmed > 1 ? "ils ne comptent" : "il ne compte"} pas dans le chiffre réalisé.{" "}
              <Link href="/admin/reservations?statut=confirmees&periode=passees" className="text-fg-2 underline underline-offset-4 hover:text-fg">Les voir</Link>
            </p>
          )}

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_300px]">
            <Card className="p-4 sm:p-5">
              <StatsChart buckets={buckets} unit={r.bucket === "day" ? "jour" : "mois"} />
            </Card>

            <Card>
              <h2 className="flex h-12 items-center border-b border-line px-4 text-sm font-semibold text-fg">Détail de la période</h2>
              <dl className="divide-y divide-line px-4 text-sm">
                <Row label="Demandes en ligne" value={s.requests} />
                <Row label="Ajoutés à la main" value={s.manual} />
                <Row label="Refusées" value={s.refused} />
                <Row label="Annulées" value={s.cancelled} />
                <Row label="Expirées sans réponse" value={s.expired} />
                <Row label="Nouveaux clients" value={s.new_clients} />
                <Row
                  label="Au salon"
                  value={s.salon}
                  extra={located > 0 ? `${Math.round((s.salon / located) * 100)} %` : undefined}
                />
                <Row
                  label="À domicile"
                  value={s.home}
                  extra={located > 0 ? `${Math.round((s.home / located) * 100)} %` : undefined}
                />
              </dl>
              <p className="border-t border-line px-4 py-3 text-[12px] leading-relaxed text-fg-3">
                Terminés, confirmés et lieu : à la date du rendez-vous. Demandes, refus, annulations et expirations : à la date où ils ont eu lieu.
              </p>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Row({ label, value, extra }: { label: string; value: number; extra?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <dt className="text-fg-2">{label}</dt>
      <dd className="tnum flex items-baseline gap-2 text-fg">
        {extra && <span className="text-[12px] text-fg-3">{extra}</span>}
        {value}
      </dd>
    </div>
  );
}
