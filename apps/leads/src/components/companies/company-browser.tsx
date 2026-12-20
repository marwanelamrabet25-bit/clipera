"use client";

import dynamic from "next/dynamic";
import { Download, Map as MapIcon, Search, SlidersHorizontal, Table2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { MapPoint } from "@/components/map/prospect-map";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import { Checkbox, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/overlays";
import { CATEGORIES } from "@/domain/categories/catalog";
import { DEPARTMENTS } from "@/domain/geo/france";
import { CompanyListQuery, POTENTIAL_LABEL, toQueryString, type CompanyListRow } from "@/domain/search/list-query";
import { api } from "@/lib/api-client";
import { cn, formatNumber } from "@/lib/utils";
import { BulkActions } from "./bulk-actions";
import { CompanyTable } from "./company-table";
import { ExportDialog, type ExportScope } from "./export-dialog";
import { useCrmMeta } from "./use-crm-meta";

const ProspectMap = dynamic(() => import("@/components/map/prospect-map").then((m) => m.ProspectMap), { ssr: false, loading: () => <Skeleton className="h-[480px] w-full" /> });

type Q = CompanyListQuery;

const VIEWS = [
  { id: "toutes", label: "Toutes" },
  { id: "decouvertes", label: "Découvertes" },
  { id: "suivis", label: "Suivies" },
] as const;

/**
 * Exploration de la base d'entreprises : filtres synchronisés avec l'URL, pagination serveur,
 * sélection multiple, actions groupées, export, vue carte.
 */
export function CompanyBrowser({
  initial,
  fixed = {},
  showTabs = true,
  exportScope,
  extraBulk,
  dateColumn,
  emptyText,
}: {
  initial: Q;
  fixed?: Record<string, string>;
  showTabs?: boolean;
  exportScope?: ExportScope;
  extraBulk?: (ids: string[], done: () => void) => React.ReactNode;
  dateColumn?: "first_seen_at" | "saved_at" | "last_contact_at" | "next_follow_up_at";
  emptyText?: string;
}) {
  const pathname = usePathname();
  const { statuses } = useCrmMeta();
  const [q, setQ] = useState<Q>(initial);
  const [qInput, setQInput] = useState(initial.q ?? "");
  const [rows, setRows] = useState<CompanyListRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [view, setView] = useState<"table" | "map">("table");
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loadingPoints, setLoadingPoints] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const defaults = useMemo(() => CompanyListQuery.parse({}), []);

  const urlQs = useMemo(() => {
    const diff: Record<string, string | number | boolean | string[] | undefined> = {};
    for (const [k, v] of Object.entries(q) as [keyof Q, Q[keyof Q]][]) {
      const d = defaults[k];
      if (JSON.stringify(v) !== JSON.stringify(d)) diff[k] = v as never;
    }
    return toQueryString(diff);
  }, [q, defaults]);
  const apiQs = useMemo(() => toQueryString({ ...Object.fromEntries(new URLSearchParams(urlQs.slice(1))), ...fixed }), [urlQs, fixed]);

  useEffect(() => {
    // Mise à jour de l'URL sans aller-retour serveur ; les paramètres étrangers aux filtres (ex. vue de page) sont conservés.
    const next = new URLSearchParams(window.location.search);
    for (const k of Object.keys(defaults)) next.delete(k);
    new URLSearchParams(urlQs.slice(1)).forEach((v, k) => next.set(k, v));
    const qs = next.toString();
    if (qs !== window.location.search.slice(1)) window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}`);
  }, [urlQs, pathname, defaults]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    api<{ rows: CompanyListRow[]; total: number }>(`/api/companies/list${apiQs}`, { signal: ctrl.signal })
      .then((r) => {
        setRows(r.rows);
        setTotal(r.total);
      })
      .catch((e) => (e as Error).name !== "AbortError" && toast.error((e as Error).message))
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [apiQs, version]);

  useEffect(() => {
    if (view !== "map") return;
    const ctrl = new AbortController();
    setLoadingPoints(true);
    const params = new URLSearchParams(apiQs.slice(1));
    ["page", "size", "sort", "dir"].forEach((k) => params.delete(k));
    const go = () => api<{ points: MapPoint[]; truncated: boolean }>(`/api/companies/map?${params.toString()}`, { signal: ctrl.signal });
    go()
      .then((r) => {
        setPoints(r.points);
        setTruncated(r.truncated);
      })
      .catch((e) => (e as Error).name !== "AbortError" && toast.error((e as Error).message))
      .finally(() => setLoadingPoints(false));
    return () => ctrl.abort();
  }, [view, apiQs, version]);

  useEffect(() => {
    const t = setTimeout(() => setQ((s) => ((s.q ?? "") === qInput.trim() ? s : { ...s, q: qInput.trim() || undefined, page: 1 })), 300);
    return () => clearTimeout(t);
  }, [qInput]);

  const set = (patch: Partial<Q>) => setQ((s) => ({ ...s, ...patch, page: patch.page ?? 1 }));
  const refresh = () => setVersion((v) => v + 1);
  const activeFilters =
    (q.website !== "any" ? 1 : 0) + (q.social !== "any" ? 1 : 0) + [q.phone, q.email, q.notMobile, q.limited, q.actives, q.showBlocked].filter(Boolean).length + q.potential.length + (q.minScore > 0 ? 1 : 0) + (q.statut ? 1 : 0) + (q.secteur ? 1 : 0) + (q.dep ? 1 : 0);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {showTabs && (
          <div className="flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5">
            {VIEWS.map((v) => (
              <button key={v.id} onClick={() => set({ vue: v.id })} className={cn("rounded-md px-2.5 py-1 text-xs", q.vue === v.id ? "bg-overlay text-fg" : "text-muted hover:text-fg")} aria-pressed={q.vue === v.id}>
                {v.label}
              </button>
            ))}
          </div>
        )}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Nom, ville, SIREN ou SIRET" className="pl-8" />
        </div>
        <NativeSelect className="w-44" value={q.statut ?? ""} onChange={(e) => set({ statut: e.target.value || undefined })} aria-label="Statut">
          <option value="">Tous les statuts</option>
          {statuses.map((s) => (
            <option key={s.id} value={s.key}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect className="w-44" value={q.secteur ?? ""} onChange={(e) => set({ secteur: e.target.value || undefined })} aria-label="Secteur">
          <option value="">Tous les secteurs</option>
          {CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </NativeSelect>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary" size="md">
              <SlidersHorizontal className="size-4" />
              Filtres{activeFilters ? ` (${activeFilters})` : ""}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[340px] p-3">
            <div className="grid gap-3 text-[13px]">
              <div className="grid grid-cols-2 gap-2">
                <NativeSelect value={q.website} onChange={(e) => set({ website: e.target.value as Q["website"] })} aria-label="Site">
                  <option value="any">Site : tous</option>
                  <option value="with">Avec site</option>
                  <option value="without">Sans site trouvé</option>
                  <option value="reachable">Accessible</option>
                  <option value="unreachable">Inaccessible</option>
                  <option value="unknown">Inconnu</option>
                </NativeSelect>
                <NativeSelect value={q.social} onChange={(e) => set({ social: e.target.value as Q["social"] })} aria-label="Réseaux">
                  <option value="any">Réseaux : tous</option>
                  <option value="with">Avec réseaux</option>
                  <option value="without">Sans réseau</option>
                </NativeSelect>
                <NativeSelect value={q.dep ?? ""} onChange={(e) => set({ dep: e.target.value || undefined })} aria-label="Département" className="col-span-2">
                  <option value="">Tous les départements</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ["phone", "Téléphone"],
                    ["email", "E-mail"],
                    ["notMobile", "Non adapté mobile"],
                    ["limited", "Présence limitée"],
                    ["actives", "Actives uniquement"],
                    ["showBlocked", "Inclure les opposés"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="flex items-center gap-2">
                    <Checkbox checked={q[k]} onCheckedChange={(v) => set({ [k]: v === true })} />
                    {label}
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["site_creation", "redesign", "social"] as const).map((k) => {
                  const on = q.potential.includes(k);
                  return (
                    <button key={k} onClick={() => set({ potential: on ? q.potential.filter((x) => x !== k) : [...q.potential, k] })} className={cn("rounded-md border px-2 py-1 text-xs", on ? "border-primary-line bg-primary-wash text-primary-soft" : "border-line text-muted")} aria-pressed={on}>
                      Potentiel {POTENTIAL_LABEL[k].toLowerCase()}
                    </button>
                  );
                })}
              </div>
              <div>
                <div className="flex justify-between text-xs text-muted">
                  <span>Score minimum</span>
                  <span className="tabular text-fg">{q.minScore}</span>
                </div>
                <input type="range" min={0} max={100} step={5} value={q.minScore} onChange={(e) => set({ minScore: Number(e.target.value) })} className="w-full accent-[#3b82f6]" aria-label="Score minimum" />
              </div>
              <Button variant="ghost" size="sm" onClick={() => setQ({ ...defaults, vue: q.vue, q: q.q })}>
                <X className="size-3.5" /> Réinitialiser les filtres
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        <div className="ml-auto flex items-center gap-1.5">
          {exportScope && (exportScope.scope !== "selection" || selected.size > 0) && (
            <Button variant="ghost" size="sm" onClick={() => setExportOpen(true)}>
              <Download className="size-3.5" /> Exporter
            </Button>
          )}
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

      <p className="text-xs text-subtle">
        <span className="tabular text-fg">{formatNumber(total)}</span> entreprise(s)
        {q.vue === "decouvertes" ? " découvertes, non suivies" : q.vue === "suivis" ? " suivies" : ""}
        {!q.showBlocked ? " · contacts opposés masqués" : ""}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <BulkActions ids={[...selected]} onClear={() => setSelected(new Set())} onDone={refresh} exportScope={exportScope ? { scope: "selection" } : undefined} />
        </div>
        {selected.size > 0 && extraBulk?.([...selected], () => {
          setSelected(new Set());
          refresh();
        })}
      </div>

      {view === "table" ? (
        <CompanyTable
          rows={rows}
          total={total}
          page={q.page}
          size={q.size}
          sort={q.sort}
          dir={q.dir}
          loading={loading}
          selected={selected}
          onSelect={setSelected}
          onSort={(sort, dir) => set({ sort, dir })}
          onPage={(page, size) => set({ page, size: size ?? q.size })}
          onChanged={refresh}
          dateColumn={dateColumn ?? (q.vue === "suivis" ? "saved_at" : "first_seen_at")}
          empty={emptyText ? <p className="px-6 py-14 text-center text-[13px] text-subtle">{emptyText}</p> : undefined}
        />
      ) : (
        <ProspectMap points={points} loading={loadingPoints} selected={selected} onSelect={setSelected} truncated={truncated} />
      )}

      {exportScope && <ExportDialog open={exportOpen} onOpenChange={setExportOpen} scope={selected.size ? { ...exportScope, ids: [...selected] } : exportScope} />}
    </div>
  );
}
