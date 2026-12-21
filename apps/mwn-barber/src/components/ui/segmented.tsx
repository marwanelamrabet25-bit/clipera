import Link from "next/link";
import { cn } from "@/lib/cn";

export type SegmentItem = { key: string; label: string; href?: string; count?: number };

/** Contrôle segmenté (vues, filtres). Défilable horizontalement sur mobile. */
export function Segmented({ items, active, onSelect, className, size = "md" }: {
  items: SegmentItem[]; active: string; onSelect?: (key: string) => void; className?: string; size?: "sm" | "md";
}) {
  return (
    <div className={cn("scrollbar-none -mx-1 flex overflow-x-auto px-1", className)} role="tablist">
      <div className="inline-flex gap-1 rounded-md border border-line bg-surface p-1">
        {items.map((it) => {
          const cls = cn(
            "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm font-medium transition-colors",
            size === "sm" ? "h-7 px-2.5 text-[13px]" : "h-8 px-3 text-[13px]",
            active === it.key ? "bg-overlay text-fg" : "text-fg-3 hover:text-fg",
          );
          const content = (
            <>
              {it.label}
              {it.count != null && it.count > 0 && <span className={cn("tnum", active === it.key ? "text-fg-2" : "text-fg-3")}>{it.count}</span>}
            </>
          );
          return it.href ? (
            <Link key={it.key} href={it.href} className={cls} role="tab" aria-selected={active === it.key} scroll={false}>
              {content}
            </Link>
          ) : (
            <button key={it.key} type="button" className={cls} role="tab" aria-selected={active === it.key} onClick={() => onSelect?.(it.key)}>
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
