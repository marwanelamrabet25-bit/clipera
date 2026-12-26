"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

/** Onglets portés par l'adresse : partageables, et le bouton Retour fonctionne. */
export function LinkTabs({ tabs, param = "onglet", className }: { tabs: { key: string; label: string; count?: number }[]; param?: string; className?: string }) {
  const path = usePathname(); const sp = useSearchParams(); const cur = sp.get(param) ?? tabs[0].key;
  return (
    <nav aria-label="Sections" className={cn("no-scrollbar -mx-4 mb-5 flex gap-1 overflow-x-auto border-b px-4 md:mx-0 md:px-0", className)}>
      {tabs.map((t, i) => { const on = cur === t.key; const q = new URLSearchParams(param === "onglet" ? "" : sp.toString()); if (i) q.set(param, t.key); else q.delete(param); q.delete("page"); const s = q.toString();
        return <Link key={t.key} href={s ? `${path}?${s}` : path} scroll={false} aria-current={on ? "page" : undefined} className={cn("relative flex h-10 shrink-0 items-center gap-1.5 px-2.5 text-base transition-colors max-md:h-11", on ? "font-medium text-navy after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand" : "text-muted hover:text-ink")}>{t.label}{!!t.count && <span className={cn("num rounded-full px-1.5 text-xs", on ? "bg-brand-wash text-brand-ink" : "bg-sunken text-muted")}>{t.count}</span>}</Link>; })}
    </nav>
  );
}
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode; title?: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-line-2 bg-sunken p-0.5">
      {options.map((o) => <button key={o.value} type="button" title={o.title} aria-pressed={value === o.value} aria-label={o.title} onClick={() => onChange(o.value)} className={cn("flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-sm transition-colors max-md:h-9 [&_svg]:size-4", value === o.value ? "bg-surface font-medium text-ink shadow-xs" : "text-muted hover:text-ink")}>{o.label}</button>)}
    </div>
  );
}
