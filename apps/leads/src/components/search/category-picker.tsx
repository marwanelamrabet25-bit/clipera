"use client";

import { Ban, ChevronDown, Search, Star, X } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/overlays";
import { CATEGORIES, CATEGORY_GROUPS, getCategory, searchCategories } from "@/domain/categories/catalog";
import { cn } from "@/lib/utils";

const FAV_KEY = "wl_fav_categories";
const EMPTY: string[] = [];

// Favoris stockés dans le navigateur, lus via un store externe (pas d'effet de synchronisation).
const favListeners = new Set<() => void>();
let favCache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };
function readFavs(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(FAV_KEY);
  } catch {
    return EMPTY;
  }
  if (raw === favCache.raw) return favCache.value;
  let value = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) value = parsed.filter((s): s is string => typeof s === "string" && Boolean(getCategory(s)));
  } catch {
    value = EMPTY;
  }
  favCache = { raw, value };
  return value;
}
function writeFavs(next: string[]) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(next));
  } catch {
    // Stockage indisponible (navigation privée stricte) : les favoris ne sont pas conservés.
  }
  for (const l of favListeners) l();
}
function subscribeFavs(cb: () => void) {
  favListeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === FAV_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    favListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function CategoryPicker({
  included,
  excluded,
  allActivities,
  onChange,
}: {
  included: string[];
  excluded: string[];
  allActivities: boolean;
  onChange: (v: { categories: string[]; excludedCategories: string[]; allActivities: boolean }) => void;
}) {
  const [q, setQ] = useState("");
  const [mode, setMode] = useState<"include" | "exclude">("include");
  const favs = useSyncExternalStore(subscribeFavs, readFavs, () => EMPTY);
  const [openGroups, setOpenGroups] = useState<string[]>(["Restauration", "Beauté & bien-être", "Bâtiment & artisans"]);

  const toggleFav = (slug: string) => writeFavs(favs.includes(slug) ? favs.filter((f) => f !== slug) : [...favs, slug]);

  const results = useMemo(() => (q.trim() ? searchCategories(q) : null), [q]);

  const click = (slug: string) => {
    if (mode === "include") {
      // Choisir un secteur précis désactive « Tous les commerces & artisans locaux ».
      const on = !allActivities && included.includes(slug);
      const base = allActivities ? [] : included;
      onChange({ categories: on ? base.filter((s) => s !== slug) : [...base, slug].slice(0, 40), excludedCategories: excluded.filter((s) => s !== slug), allActivities: false });
    } else {
      const on = excluded.includes(slug);
      onChange({ categories: included.filter((s) => s !== slug), excludedCategories: on ? excluded.filter((s) => s !== slug) : [...excluded, slug].slice(0, 40), allActivities });
    }
  };

  const chip = (slug: string) => {
    const c = getCategory(slug);
    if (!c) return null;
    const inc = included.includes(slug);
    const exc = excluded.includes(slug);
    return (
      <span key={slug} className="group inline-flex items-center">
        <button
          type="button"
          onClick={() => click(slug)}
          title={c.osm.length ? undefined : "Absent d'OpenStreetMap : seul SIRENE sera interrogé"}
          className={cn(
            "rounded-l-md border py-1 pl-2 pr-1.5 text-xs transition-colors",
            inc && "border-primary-line bg-primary-wash text-primary-soft",
            exc && "border-danger/40 bg-danger-wash text-danger-soft line-through",
            !inc && !exc && "border-line text-muted hover:border-line-strong hover:text-fg",
          )}
          aria-pressed={inc || exc}
        >
          {c.label}
        </button>
        <button type="button" onClick={() => toggleFav(slug)} className={cn("rounded-r-md border border-l-0 px-1 py-1", inc ? "border-primary-line" : exc ? "border-danger/40" : "border-line")} aria-label={favs.includes(slug) ? "Retirer des favoris" : "Ajouter aux favoris"}>
          <Star className={cn("size-3", favs.includes(slug) ? "fill-warning text-warning" : "text-subtle opacity-50 group-hover:opacity-100")} />
        </button>
      </span>
    );
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un secteur (coiffeur, garage, plombier…)" className="pl-8" />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-line p-0.5 text-xs">
          <button type="button" onClick={() => setMode("include")} className={cn("rounded-md px-2 py-1", mode === "include" ? "bg-overlay text-fg" : "text-muted")} aria-pressed={mode === "include"}>
            Inclure
          </button>
          <button type="button" onClick={() => setMode("exclude")} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1", mode === "exclude" ? "bg-overlay text-fg" : "text-muted")} aria-pressed={mode === "exclude"}>
            <Ban className="size-3" /> Exclure
          </button>
        </div>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch checked={allActivities} onCheckedChange={(v) => onChange({ categories: v ? [] : included, excludedCategories: excluded, allActivities: v })} />
          Tous les commerces &amp; artisans locaux
        </label>
      </div>

      {(included.length > 0 || excluded.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {included.map(chip)}
          {excluded.map(chip)}
          <button type="button" onClick={() => onChange({ categories: [], excludedCategories: [], allActivities })} className="inline-flex items-center gap-1 text-xs text-subtle hover:text-fg">
            <X className="size-3" /> Tout effacer
          </button>
        </div>
      )}

      {favs.length > 0 && !results && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Favoris</p>
          <div className="flex flex-wrap gap-1.5">{favs.map(chip)}</div>
        </div>
      )}

      <div className="max-h-72 overflow-y-auto rounded-lg border border-line">
        {results ? (
          <div className="flex flex-wrap gap-1.5 p-3">{results.length ? results.map((c) => chip(c.slug)) : <p className="text-xs text-subtle">Aucun secteur trouvé. Utilisez le mot-clé ci-dessous.</p>}</div>
        ) : (
          CATEGORY_GROUPS.map((g) => {
            const open = openGroups.includes(g);
            const cats = CATEGORIES.filter((c) => c.group === g);
            const count = cats.filter((c) => included.includes(c.slug)).length;
            return (
              <div key={g} className="border-b border-line last:border-0">
                <button type="button" onClick={() => setOpenGroups((o) => (open ? o.filter((x) => x !== g) : [...o, g]))} className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] hover:bg-hover/50" aria-expanded={open}>
                  <span>
                    {g} <span className="text-xs text-subtle">({cats.length})</span>
                  </span>
                  <span className="flex items-center gap-2">
                    {count > 0 && <span className="rounded bg-primary-wash px-1.5 text-[11px] text-primary-soft">{count}</span>}
                    <ChevronDown className={cn("size-4 text-subtle transition-transform", open && "rotate-180")} />
                  </span>
                </button>
                {open && <div className="flex flex-wrap gap-1.5 px-3 pb-3">{cats.map((c) => chip(c.slug))}</div>}
              </div>
            );
          })
        )}
      </div>
      {mode === "exclude" && <p className="text-xs text-subtle">Mode exclusion : cliquez sur un secteur pour l&apos;exclure des résultats.</p>}
    </div>
  );
}
