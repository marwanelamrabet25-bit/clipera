"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Columns3, Download, ListFilter, Loader2, MoreHorizontal, Search, SearchX, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PAGE_SIZE } from "@/lib/list-params";
import type { Option } from "@/lib/constants";
import { Button } from "../ui/button";
import { Checkbox, inputStyles } from "../ui/field";
import { EmptyState } from "../ui/misc";
import { Menu, Popover, type MenuItem } from "../ui/overlay";

export type Column<T> = { key: string; label: string; sort?: string; cell: (r: T) => React.ReactNode; className?: string; right?: boolean; hidden?: boolean; fixed?: boolean };
export type Filter = { key: string; label: string; options: Option[]; single?: boolean };
type Items<T> = (r: T) => (MenuItem | false | null | undefined | "")[];

/** Paramètres d'adresse partagés par les listes : chaque vue filtrée a son propre lien. */
export function useQuery() {
  const router = useRouter(); const path = usePathname(); const sp = useSearchParams(); const [pending, start] = useTransition();
  const set = useCallback((patch: Record<string, string | null>) => { const q = new URLSearchParams(sp.toString()); if (!("page" in patch)) q.delete("page"); for (const [k, v] of Object.entries(patch)) if (v) q.set(k, v); else q.delete(k); const s = q.toString(); start(() => router.replace(s ? `${path}?${s}` : path, { scroll: false })); }, [router, path, sp]);
  return { sp, set, pending };
}

export function SearchBox({ placeholder, className }: { placeholder: string; className?: string }) {
  const { sp, set, pending } = useQuery(); const cur = sp.get("q") ?? ""; const [v, setV] = useState(cur); const t = useRef<ReturnType<typeof setTimeout>>(undefined); const sent = useRef(cur);
  useEffect(() => { if (cur !== sent.current) { sent.current = cur; setV(cur); } }, [cur]);
  const go = (x: string) => { setV(x); clearTimeout(t.current); t.current = setTimeout(() => { sent.current = x.trim(); set({ q: x.trim() || null }); }, 220); };
  return <span className={cn("relative block", className)}>{pending ? <Loader2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" /> : <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />}<input type="search" aria-label={placeholder} value={v} onChange={(e) => go(e.target.value)} placeholder={placeholder} className={cn(inputStyles, "pl-9 [&::-webkit-search-cancel-button]:hidden", v && "pr-9")} />{v && <button type="button" aria-label="Effacer la recherche" onClick={() => go("")} className="absolute right-0 top-0 grid h-full w-9 place-items-center text-muted hover:text-ink"><X className="size-3.5" /></button>}</span>;
}

export function Filters({ filters }: { filters: Filter[] }) {
  const { sp, set } = useQuery(); const get = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const n = filters.filter((f) => get(f.key).length).length;
  return (
    <><Popover className="w-[min(360px,calc(100vw-1rem))] p-0" trigger={<Button className={cn(n > 0 && "border-brand-line text-brand-ink")}><ListFilter />Filtres{n > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-brand-wash px-1 text-xs">{n}</span>}</Button>}>
      <div className="scroll-soft max-h-[60dvh] space-y-4 overflow-y-auto p-4">{filters.map((f) => <fieldset key={f.key}><legend className="mb-2 text-sm font-medium">{f.label}</legend><div className="flex flex-wrap gap-1.5">{f.options.map((o) => { const on = get(f.key).includes(o.value); return <button key={o.value} type="button" aria-pressed={on} onClick={() => { const cur = get(f.key); set({ [f.key]: (f.single ? (on ? [] : [o.value]) : on ? cur.filter((x) => x !== o.value) : [...cur, o.value]).join(",") || null }); }} className={cn("h-8 rounded-md border px-2.5 text-sm max-md:h-10", on ? "border-brand bg-brand-wash font-medium text-brand-ink" : "border-line-2 text-ink-2 hover:bg-canvas")}>{o.label}</button>; })}</div></fieldset>)}</div>
      {n > 0 && <div className="border-t p-2"><Button variant="ghost" size="sm" className="w-full" onClick={() => set(Object.fromEntries(filters.map((f) => [f.key, null])))}>Effacer les filtres</Button></div>}
    </Popover>
      <span className="flex flex-wrap gap-1.5 max-md:hidden">{filters.flatMap((f) => { const v = get(f.key); return v.length ? [<button key={f.key} type="button" onClick={() => set({ [f.key]: null })} className="flex h-9 items-center gap-1.5 rounded-md bg-brand-wash px-2.5 text-sm text-brand-ink hover:bg-[#dfeaff]" aria-label={`Retirer le filtre ${f.label}`}>{f.label} : {v.map((x) => f.options.find((o) => o.value === x)?.label ?? x).join(", ")}<X className="size-3.5" /></button>] : []; })}</span></>
  );
}

export function Pager({ total }: { total: number }) {
  const { sp, set } = useQuery(); const page = Math.max(1, parseInt(sp.get("page") ?? "1") || 1); const pages = Math.max(1, Math.ceil(total / PAGE_SIZE)); if (total <= PAGE_SIZE) return null;
  return <nav aria-label="Pagination" className="flex items-center justify-between gap-3 px-1 pt-3 text-sm text-muted"><span className="num">{((page - 1) * PAGE_SIZE + 1).toLocaleString("fr-FR")} à {Math.min(page * PAGE_SIZE, total).toLocaleString("fr-FR")} sur {total.toLocaleString("fr-FR")}</span><span className="flex items-center gap-1"><Button size="iconSm" aria-label="Page précédente" disabled={page <= 1} onClick={() => set({ page: page > 2 ? String(page - 1) : null })}><ChevronLeft /></Button><span className="num px-2">{page} / {pages}</span><Button size="iconSm" aria-label="Page suivante" disabled={page >= pages} onClick={() => set({ page: String(page + 1) })}><ChevronRight /></Button></span></nav>;
}

const COL_EVENT = "immopilot:colonnes";
const useHidden = (id: string, def: string) => {
  const raw = useSyncExternalStore((f) => { window.addEventListener(COL_EVENT, f); return () => window.removeEventListener(COL_EVENT, f); }, () => { try { return localStorage.getItem(`colonnes:${id}`) ?? def; } catch { return def; } }, () => def);
  return [raw.split(",").filter(Boolean), (h: string[]) => { try { localStorage.setItem(`colonnes:${id}`, h.join(",") || ","); } catch { /* préférence non conservée */ } window.dispatchEvent(new Event(COL_EVENT)); }] as const;
};

export function DataTable<T extends { id: string }>({ id, rows, total, columns, href, onOpen, card, menu, bulk, search, filters, exportable, empty, toolbar, body }: {
  id: string; rows: T[]; total: number; columns: Column<T>[]; href?: (r: T) => string; onOpen?: (r: T) => void; card: (r: T) => React.ReactNode; menu?: Items<T>; bulk?: (ids: string[], clear: () => void) => React.ReactNode; search: string; filters?: Filter[]; exportable?: string; empty: React.ReactNode; toolbar?: React.ReactNode; body?: React.ReactNode;
}) {
  const { sp, set, pending } = useQuery(); const router = useRouter(); const [sel, setSel] = useState<string[]>([]);
  const [hidden, setHidden] = useHidden(id, columns.filter((c) => c.hidden).map((c) => c.key).join(",")); const cols = useMemo(() => columns.filter((c) => c.fixed || !hidden.includes(c.key)), [columns, hidden]);
  const picked = sel.filter((x) => rows.some((r) => r.id === x)); const clear = () => setSel([]); const tri = sp.get("tri") ?? "";
  const filtered = !!sp.get("q") || (filters ?? []).some((f) => sp.get(f.key)); const open = (r: T) => (onOpen ? onOpen(r) : href && router.push(href(r)));
  const exportUrl = () => { const q = new URLSearchParams(sp.toString()); q.set("liste", exportable!); q.delete("page"); return `/api/export?${q}`; };
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchBox placeholder={search} className="min-w-0 flex-1 md:max-w-72" />{!!filters?.length && <Filters filters={filters} />}
        <span className="ml-auto flex items-center gap-2">{toolbar}
          {!body && <Popover align="end" className="w-56 p-1.5" trigger={<Button variant="ghost" size="icon" aria-label="Choisir les colonnes" className="max-md:hidden"><Columns3 /></Button>}><p className="px-2 pb-1 pt-1.5 text-xs text-muted">Colonnes affichées</p>{columns.filter((c) => !c.fixed).map((c) => { const on = !hidden.includes(c.key); return <label key={c.key} className="flex cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-1.5 hover:bg-sunken"><Checkbox label={c.label} checked={on} onChange={() => setHidden(on ? [...hidden, c.key] : hidden.filter((h) => h !== c.key))} />{c.label}</label>; })}</Popover>}
          {exportable && <Button variant="ghost" size="icon" asChild className="max-md:hidden"><a href={exportUrl()} download aria-label="Exporter la liste filtrée (CSV)" title="Exporter la liste filtrée (CSV)"><Download /></a></Button>}</span>
      </div>
      {!rows.length ? <div className="rounded-lg border bg-surface">{filtered ? <EmptyState icon={SearchX} title="Aucun résultat" action={<Button onClick={() => set(Object.fromEntries([["q", null], ...(filters ?? []).map((f) => [f.key, null])]))}>Tout afficher</Button>}>Aucune ligne ne correspond à cette recherche.</EmptyState> : empty}</div>
        : body ?? <>
          <div className={cn("relative overflow-hidden rounded-lg border bg-surface transition-opacity max-md:hidden", pending && "opacity-60")}>
            <div className="scroll-soft overflow-x-auto"><table className="w-full border-collapse text-left">
              <thead><tr className="h-10 border-b bg-canvas/70 text-sm text-muted">
                {bulk && <th className="w-11 pl-4"><Checkbox label="Tout sélectionner" checked={picked.length === rows.length ? true : picked.length ? "indeterminate" : false} onChange={(v) => setSel(v ? rows.map((r) => r.id) : [])} /></th>}
                {cols.map((c) => { const on = c.sort && tri.replace("-", "") === c.sort; const desc = tri.startsWith("-"); return <th key={c.key} scope="col" aria-sort={on ? (desc ? "descending" : "ascending") : undefined} className={cn("whitespace-nowrap px-3 font-medium first:pl-4", c.right && "text-right")}>{c.sort ? <button type="button" className={cn("inline-flex items-center gap-1 hover:text-ink", on && "text-ink")} onClick={() => set({ tri: !on ? c.sort! : desc ? null : `-${c.sort}` })}>{c.label}{on && (desc ? <ArrowDown className="size-3.5" /> : <ArrowUp className="size-3.5" />)}</button> : c.label}</th>; })}
                {menu && <th className="w-12"><span className="sr-only">Actions</span></th>}</tr></thead>
              <tbody>{rows.map((r) => <Row key={r.id} r={r} cols={cols} href={href?.(r)} open={() => open(r)} menu={menu} selected={bulk ? picked.includes(r.id) : undefined} toggle={() => setSel(picked.includes(r.id) ? picked.filter((x) => x !== r.id) : [...picked, r.id])} />)}</tbody>
            </table></div>
          </div>
          <ul className="divide-y overflow-hidden rounded-lg border bg-surface md:hidden">{rows.map((r) => <li key={r.id} className="flex items-center"><div className="min-w-0 flex-1">{href ? <Link href={href(r)} className="block px-4 py-3 active:bg-canvas">{card(r)}</Link> : <button type="button" onClick={() => open(r)} className="block w-full px-4 py-3 text-left active:bg-canvas">{card(r)}</button>}</div>{menu && <Menu items={menu(r)} trigger={<Button variant="ghost" size="icon" aria-label="Actions" className="mr-1"><MoreHorizontal /></Button>} />}</li>)}</ul></>}
      <Pager total={total} />
      {bulk && picked.length > 0 && <div role="toolbar" aria-label="Actions groupées" className="fixed inset-x-0 bottom-6 z-30 mx-auto flex w-fit items-center gap-1 rounded-lg bg-surface p-1.5 pl-4 shadow-pop duration-200 animate-in fade-in slide-in-from-bottom-2 max-md:hidden"><span className="num mr-2 text-sm font-medium">{picked.length} sélectionné{picked.length > 1 ? "s" : ""}</span>{bulk(picked, clear)}<Button variant="ghost" size="iconSm" aria-label="Annuler la sélection" onClick={clear}><X /></Button></div>}
    </div>
  );
}

function Row<T extends { id: string }>({ r, cols, href, open, menu, selected, toggle }: { r: T; cols: Column<T>[]; href?: string; open: () => void; menu?: Items<T>; selected?: boolean; toggle: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <tr className={cn("group border-b transition-colors last:border-0 hover:bg-canvas", selected && "bg-brand-wash/50 hover:bg-brand-wash/70", "cursor-pointer")}
      onClick={(e) => { if ((e.target as HTMLElement).closest("a,button,[role=menu],[role=checkbox]") || window.getSelection()?.toString()) return; if (e.metaKey || e.ctrlKey) { if (href) window.open(href, "_blank"); } else open(); }}
      onContextMenu={(e) => { if (menu && btn.current) { e.preventDefault(); btn.current.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); } }}>
      {selected !== undefined && <td className="w-11 pl-4"><Checkbox label="Sélectionner la ligne" checked={selected} onChange={toggle} /></td>}
      {cols.map((c, i) => <td key={c.key} className={cn("h-13 max-w-72 px-3 py-2 first:pl-4", c.right && "num text-right", c.className)}>{i === 0 && href ? <Link href={href} className="block outline-offset-4">{c.cell(r)}</Link> : c.cell(r)}</td>)}
      {menu && <td className="w-12 pr-2 text-right"><Menu items={menu(r)} trigger={<Button ref={btn} variant="ghost" size="iconSm" aria-label="Actions" className="opacity-60 group-hover:opacity-100"><MoreHorizontal /></Button>} /></td>}
    </tr>
  );
}
