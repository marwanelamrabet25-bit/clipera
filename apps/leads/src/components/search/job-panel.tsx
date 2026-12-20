"use client";

import dynamic from "next/dynamic";
import { AlertTriangle, CircleStop, Download, Info, ListTree, Loader2, Map as MapIcon, Play, RotateCcw, Search, Table2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { BulkActions } from "@/components/companies/bulk-actions";
import { CompanyTable } from "@/components/companies/company-table";
import { ExportDialog } from "@/components/companies/export-dialog";
import type { MapPoint, MapZone } from "@/components/map/prospect-map";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Badge, Card, Progress, Skeleton } from "@/components/ui/misc";
import { Checkbox, Dialog, DialogContent } from "@/components/ui/overlays";
import { JOB_STATUS, TASK_STATUS } from "@/domain/crm/labels";
import { POTENTIAL_LABEL, toQueryString, type CompanyListQuery, type CompanyListRow } from "@/domain/search/list-query";
import type { SearchParams } from "@/domain/search/params";
import { api } from "@/lib/api-client";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";

const ProspectMap = dynamic(() => import("@/components/map/prospect-map").then((m) => m.ProspectMap), { ssr: false, loading: () => <Skeleton className="h-[480px] w-full" /> });

type Job = {
  id: string;
  name: string;
  summary: string;
  status: string;
  params: SearchParams;
  providers: string[];
  provider_stats: Record<string, Record<string, number>>;
  total_tasks: number;
  done_tasks: number;
  failed_tasks: number;
  results_count: number;
  raw_count: number;
  max_results: number;
  capped: boolean;
  limits: string[];
  error_message: string | null;
  created_at: string;
  finished_at: string | null;
};
type Task = { id: string; provider: string; label: string; status: string; attempts: number; results_count: number; requests_count: number; last_error: string | null; next_attempt_at: string };

const PROVIDER = { sirene: "SIRENE", osm: "OpenStreetMap", website: "Analyse des sites" } as Record<string, string>;
const ACTIVE = ["pending", "running"];

type ViewFilters = Pick<CompanyListQuery, "q" | "website" | "phone" | "email" | "joignable" | "contact" | "social" | "notMobile" | "limited" | "potential" | "minScore" | "showBlocked" | "sort" | "dir" | "page" | "size">;

function filtersFromParams(p: SearchParams): ViewFilters {
  const f = p.filters;
  return {
    q: undefined,
    website: f.website,
    phone: f.phone,
    email: f.email,
    joignable: false,
    contact: "premier",
    social: f.social,
    notMobile: f.notMobileFriendly,
    limited: f.limitedPresence,
    potential: f.potential,
    minScore: f.minScore,
    showBlocked: !f.hideDoNotContact,
    sort: p.area.mode === "radius" || p.area.mode === "address" ? "distance_km" : "score",
    dir: p.area.mode === "radius" || p.area.mode === "address" ? "asc" : "desc",
    page: 1,
    size: 50,
  };
}

function zoneOf(p: SearchParams): MapZone {
  if (p.area.mode === "radius") return { kind: "circle", lat: p.area.center.lat, lon: p.area.center.lon, radiusKm: p.area.radiusKm };
  if (p.area.mode === "address") return { kind: "circle", lat: p.area.address.lat, lon: p.area.address.lon, radiusKm: p.area.radiusKm };
  if (p.area.mode === "polygon") return { kind: "polygon", points: p.area.polygon };
  return null;
}

export function JobPanel({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<Job | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [running, setRunning] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [view, setView] = useState<"table" | "map">("table");
  const [vf, setVf] = useState<ViewFilters | null>(null);
  const [rows, setRows] = useState<CompanyListRow[]>([]);
  const [total, setTotal] = useState(0);
  const [unfiltered, setUnfiltered] = useState(0);
  const [withPhone, setWithPhone] = useState(0);
  const [loadingRows, setLoadingRows] = useState(true);
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [pointsTruncated, setPointsTruncated] = useState(false);
  const [loadingPoints, setLoadingPoints] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [exportOpen, setExportOpen] = useState(false);
  const [qInput, setQInput] = useState("");
  const loop = useRef(0);
  // Incrémenter le compteur arrête la boucle de traitement en cours (elle compare son numéro à chaque tour).
  const cancelLoop = useCallback(() => {
    loop.current++;
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await api<{ job: Job; tasks: Task[] }>(`/api/search/jobs/${jobId}`);
      setJob(r.job);
      setTasks(r.tasks);
      setVf((v) => v ?? filtersFromParams(r.job.params));
      return r.job;
    } catch (e) {
      if ((e as { status?: number }).status === 404) setNotFound(true);
      else toast.error((e as Error).message);
      return null;
    }
  }, [jobId]);

  // Boucle de traitement : enchaîne les tours tant que la recherche n'est pas terminée.
  const runLoop = useCallback(async () => {
    const id = ++loop.current;
    setRunning(true);
    try {
      while (loop.current === id) {
        const r = await api<{ job: Job; waitMs: number | null; finished: boolean }>(`/api/search/jobs/${jobId}/tick`, { method: "POST" });
        if (loop.current !== id) break;
        setJob((j) => ({ ...(j ?? r.job), ...r.job }));
        if (r.finished) break;
        if (r.waitMs && r.waitMs > 0) await new Promise((res) => setTimeout(res, r.waitMs!));
      }
    } catch (e) {
      toast.error(`Traitement interrompu : ${(e as Error).message}. Vous pouvez reprendre.`);
    } finally {
      if (loop.current === id) {
        setRunning(false);
        void load();
      }
    }
  }, [jobId, load]);

  // Le composant est remonté à chaque changement de recherche (key = jobId) : pas d'état à réinitialiser ici.
  useEffect(() => {
    let cancelled = false;
    api<{ job: Job; tasks: Task[] }>(`/api/search/jobs/${jobId}`)
      .then((r) => {
        if (cancelled) return;
        setJob(r.job);
        setTasks(r.tasks);
        setVf(filtersFromParams(r.job.params));
        if (ACTIVE.includes(r.job.status) || r.job.status === "interrupted") void runLoop();
      })
      .catch((e) => {
        if (cancelled) return;
        if ((e as { status?: number }).status === 404) setNotFound(true);
        else toast.error((e as Error).message);
      });
    return () => {
      cancelled = true;
      cancelLoop();
    };
  }, [jobId, runLoop, cancelLoop]);

  const qs = useMemo(() => (vf ? toQueryString({ ...vf, potential: vf.potential }) : ""), [vf]);
  const resultsKey = `${qs}|${job?.results_count ?? 0}|${job?.status ?? ""}`;

  useEffect(() => {
    if (!vf) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoadingRows(true);
      try {
        const r = await api<{ rows: CompanyListRow[]; total: number; unfiltered: number; withPhone: number }>(`/api/search/jobs/${jobId}/results${qs}`, { signal: ctrl.signal });
        setRows(r.rows);
        setTotal(r.total);
        setUnfiltered(r.unfiltered);
        setWithPhone(r.withPhone);
      } catch (e) {
        if ((e as Error).name !== "AbortError") toast.error((e as Error).message);
      } finally {
        setLoadingRows(false);
      }
    }, running ? 1500 : 120);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultsKey, jobId]);

  useEffect(() => {
    if (view !== "map" || !vf) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoadingPoints(true);
      try {
        const { page: _page, size: _size, sort: _sort, dir: _dir, ...mapFilters } = vf;
        const r = await api<{ points: MapPoint[]; truncated: boolean }>(`/api/companies/map${toQueryString({ ...mapFilters, job: jobId })}`, { signal: ctrl.signal });
        setPoints(r.points);
        setPointsTruncated(r.truncated);
      } catch (e) {
        if ((e as Error).name !== "AbortError") toast.error((e as Error).message);
      } finally {
        setLoadingPoints(false);
      }
    }, running ? 3000 : 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, resultsKey, jobId]);

  useEffect(() => {
    const t = setTimeout(() => setVf((v) => (v && (v.q ?? "") !== qInput.trim() ? { ...v, q: qInput.trim() || undefined, page: 1 } : v)), 300);
    return () => clearTimeout(t);
  }, [qInput]);

  async function action(path: "stop" | "retry") {
    try {
      const r = await api<{ retried?: number }>(`/api/search/jobs/${jobId}/${path}`, { method: "POST" });
      if (path === "stop") {
        cancelLoop();
        setRunning(false);
        toast.message("Recherche arrêtée : les résultats obtenus sont conservés (recherche partielle).");
        void load();
      } else {
        toast.success(`${r.retried ?? 0} tâche(s) relancée(s)`);
        void runLoop();
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (notFound) return <Card className="p-8 text-center text-[13px] text-muted">Recherche introuvable ou supprimée.</Card>;
  if (!job || !vf) return <Skeleton className="h-64 w-full" />;

  const st = JOB_STATUS[job.status] ?? JOB_STATUS.pending!;
  const progress = job.total_tasks ? (job.done_tasks / job.total_tasks) * 100 : 0;
  const isActive = ACTIVE.includes(job.status) || running;
  const set = (patch: Partial<ViewFilters>) => setVf((v) => (v ? { ...v, ...patch, page: patch.page ?? 1 } : v));
  const providerStats = Object.entries(job.provider_stats ?? {}).filter(([k]) => k in PROVIDER);

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card>
        <div className="flex flex-wrap items-start gap-3 p-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[15px] font-semibold">{job.name}</h2>
              <Badge tone={st.tone}>
                {isActive && job.status !== "interrupted" && <Loader2 className="animate-spin" />}
                {running && job.status === "interrupted" ? "Reprise…" : st.label}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-subtle">
              {job.summary} · lancée le {formatDateTime(job.created_at)}
              {job.finished_at ? ` · terminée le ${formatDateTime(job.finished_at)}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => { void load(); setTasksOpen(true); }}>
              <ListTree className="size-3.5" /> Tâches ({job.done_tasks}/{job.total_tasks})
            </Button>
            {job.status === "interrupted" && !running && (
              <Button size="sm" onClick={() => void runLoop()}>
                <Play className="size-3.5" /> Reprendre
              </Button>
            )}
            {job.failed_tasks > 0 && !isActive && (
              <Button size="sm" variant="secondary" onClick={() => action("retry")}>
                <RotateCcw className="size-3.5" /> Relancer les échecs ({job.failed_tasks})
              </Button>
            )}
            {isActive && (
              <Button size="sm" variant="danger-ghost" onClick={() => action("stop")}>
                <CircleStop className="size-3.5" /> Arrêter
              </Button>
            )}
          </div>
        </div>
        <div className="px-4 pb-4">
          <Progress value={progress} tone={job.status === "error" ? "red" : job.status === "partial" || job.status === "interrupted" ? "orange" : job.status === "completed" ? "green" : "blue"} />
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            <div className="col-span-2 rounded-lg border border-line px-3 py-2 sm:col-span-1">
              <p className="text-xs text-muted">Entreprises trouvées</p>
              <p className="tabular text-lg font-semibold">{formatNumber(job.results_count)}</p>
              <p className="text-[11px] text-subtle">après fusion des doublons{job.capped ? " · plafond atteint" : ""}</p>
            </div>
            {providerStats.map(([k, s]) => (
              <div key={k} className="min-w-0 rounded-lg border border-line px-3 py-2">
                <p className="text-xs text-muted">{PROVIDER[k]}</p>
                <p className="tabular text-[13px]">
                  {formatNumber(s.results ?? 0)} {k === "website" ? "site(s) analysé(s)" : "résultat(s)"}
                </p>
                <p className="text-[11px] text-subtle">
                  {formatNumber(s.requests ?? 0)} requête(s) · {formatNumber(s.cached ?? 0)} en cache
                  {s.excluded ? ` · ${formatNumber(s.excluded)} exclu(s)` : ""}
                  {s.errors ? <span className="text-danger-soft"> · {s.errors} erreur(s)</span> : null}
                </p>
              </div>
            ))}
          </div>
          {(job.limits.length > 0 || job.error_message) && (
            <ul className="mt-3 grid gap-1.5">
              {job.error_message && (
                <li className="flex items-start gap-2 rounded-md bg-danger-wash px-2.5 py-1.5 text-xs text-danger-soft">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {job.error_message}
                </li>
              )}
              {job.limits.map((l) => (
                <li key={l} className="flex items-start gap-2 rounded-md bg-warning-wash px-2.5 py-1.5 text-xs text-warning-soft">
                  <Info className="mt-0.5 size-3.5 shrink-0" /> {l}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-subtle">
            Résultats issus des sources interrogées ({job.providers.map((p) => PROVIDER[p] ?? p).join(", ")}) : ils ne constituent pas une liste exhaustive des entreprises de la zone. Les établissements opposés à la prospection ou en diffusion partielle (SIRENE) sont exclus.
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Filtrer (nom, ville, SIRET)" className="pl-8" />
        </div>
        <NativeSelect className="w-40" value={vf.website} onChange={(e) => set({ website: e.target.value as ViewFilters["website"] })} aria-label="Site internet">
          <option value="any">Site : tous</option>
          <option value="with">Avec site</option>
          <option value="without">Sans site trouvé</option>
          <option value="reachable">Site accessible</option>
          <option value="unreachable">Site inaccessible</option>
          <option value="unknown">Présence inconnue</option>
        </NativeSelect>
        <NativeSelect className="w-36" value={vf.social} onChange={(e) => set({ social: e.target.value as ViewFilters["social"] })} aria-label="Réseaux sociaux">
          <option value="any">Réseaux : tous</option>
          <option value="with">Avec réseaux</option>
          <option value="without">Sans réseau trouvé</option>
        </NativeSelect>
        {(
          [
            ["phone", "Avec téléphone"],
            ["joignable", "Joignable (tél., e-mail ou réseau)"],
            ["email", "E-mail"],
            ["notMobile", "Non mobile"],
            ["limited", "Présence limitée"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="flex h-8 items-center gap-1.5 rounded-md border border-line px-2 text-xs text-muted">
            <Checkbox checked={vf[k]} onCheckedChange={(v) => set({ [k]: v === true })} />
            {label}
          </label>
        ))}
        {(["site_creation", "redesign", "social"] as const).map((k) => {
          const on = vf.potential.includes(k);
          return (
            <button key={k} onClick={() => set({ potential: on ? vf.potential.filter((x) => x !== k) : [...vf.potential, k] })} className={cn("h-8 rounded-md border px-2 text-xs", on ? "border-primary-line bg-primary-wash text-primary-soft" : "border-line text-muted")} aria-pressed={on}>
              {POTENTIAL_LABEL[k]}
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => setExportOpen(true)} disabled={!total}>
            <Download className="size-3.5" /> Exporter
          </Button>
          <div className="flex items-center gap-0.5 rounded-lg border border-line p-0.5">
            <button onClick={() => setView("table")} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs", view === "table" ? "bg-overlay text-fg" : "text-muted")} aria-pressed={view === "table"}>
              <Table2 className="size-3.5" /> Tableau
            </button>
            <button onClick={() => setView("map")} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs", view === "map" ? "bg-overlay text-fg" : "text-muted")} aria-pressed={view === "map"}>
              <MapIcon className="size-3.5" /> Carte
            </button>
          </div>
        </div>
      </div>

      <p className="-mt-2 text-xs text-subtle">
        <span className="tabular text-fg">{formatNumber(total)}</span> affichée(s) sur {formatNumber(unfiltered)} trouvée(s)
        {total < unfiltered ? " — filtres actifs" : ""}
        {unfiltered > 0 && (
          <>
            {" · "}
            <span className="tabular text-fg">{formatNumber(withPhone)}</span> avec téléphone
            {withPhone < unfiltered ? " (les autres : bouton « Trouver le numéro » sur la fiche)" : ""}
          </>
        )}
      </p>

      <BulkActions ids={[...selected]} onClear={() => setSelected(new Set())} onDone={() => setVf((v) => (v ? { ...v } : v))} exportScope={{ scope: "selection", label: job.name }} />

      {view === "table" ? (
        <CompanyTable
          rows={rows}
          total={total}
          page={vf.page}
          size={vf.size}
          sort={vf.sort}
          dir={vf.dir}
          loading={loadingRows}
          selected={selected}
          onSelect={setSelected}
          onSort={(sort, dir) => set({ sort, dir })}
          onPage={(page, size) => set({ page, size: size ?? vf.size })}
          onChanged={() => setVf((v) => (v ? { ...v } : v))}
          showDistance={job.params.area.mode === "radius" || job.params.area.mode === "address" || job.params.area.mode === "polygon"}
          empty={
            <div className="px-6 py-14 text-center text-[13px] text-subtle">
              {isActive ? "Interrogation des sources en cours… les résultats apparaissent au fur et à mesure." : unfiltered === 0 ? "Aucune entreprise trouvée dans les sources interrogées pour ces critères." : "Aucun résultat avec ces filtres."}
            </div>
          }
        />
      ) : (
        <ProspectMap points={points} loading={loadingPoints} zone={zoneOf(job.params)} selected={selected} onSelect={setSelected} truncated={pointsTruncated} />
      )}

      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} scope={{ scope: "search", jobId, label: `Tous les résultats de « ${job.name} »` }} />

      <Dialog open={tasksOpen} onOpenChange={setTasksOpen}>
        <DialogContent wide title="Tâches de la recherche" description="Chaque tâche correspond à une source et une portion de zone ; les erreurs sont isolées par tâche.">
          <div className="max-h-[60vh] overflow-y-auto rounded-lg border border-line">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-elevated text-left text-muted">
                <tr>
                  <th className="px-3 py-1.5 font-medium">Source</th>
                  <th className="px-3 py-1.5 font-medium">Portion</th>
                  <th className="px-3 py-1.5 font-medium">État</th>
                  <th className="px-3 py-1.5 text-right font-medium">Résultats</th>
                  <th className="px-3 py-1.5 font-medium">Erreur</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-t border-line">
                    <td className="px-3 py-1.5">{PROVIDER[t.provider] ?? t.provider}</td>
                    <td className="max-w-56 truncate px-3 py-1.5 text-muted" title={t.label}>{t.label}</td>
                    <td className="px-3 py-1.5">
                      <Badge tone={t.status === "done" ? "green" : t.status === "error" ? "red" : t.status === "running" ? "blue" : "neutral"}>{TASK_STATUS[t.status] ?? t.status}</Badge>
                      {t.attempts > 0 && t.status !== "done" ? <span className="ml-1 text-subtle">essai {t.attempts}</span> : null}
                    </td>
                    <td className="tabular px-3 py-1.5 text-right">{t.results_count}</td>
                    <td className="max-w-64 truncate px-3 py-1.5 text-danger-soft" title={t.last_error ?? ""}>{t.last_error ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
