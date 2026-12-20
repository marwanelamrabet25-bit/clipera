import Link from "next/link";
import { cn } from "@/lib/utils";

export type BarListItem = { label: string; value: number; href?: string; hint?: string };

/** Barres horizontales (une seule série) : libellé, longueur proportionnelle, valeur en bout. */
export function BarList({ items, empty = "Aucune donnée.", className }: { items: BarListItem[]; empty?: string; className?: string }) {
  if (!items.length || items.every((i) => i.value === 0)) return <p className="py-6 text-center text-[13px] text-subtle">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className={cn("grid gap-2", className)}>
      {items.map((i) => {
        const row = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="truncate text-muted group-hover:text-fg">{i.label}</span>
              <span className="tabular shrink-0 text-fg">{i.value.toLocaleString("fr-FR")}</span>
            </div>
            <div className="mt-1 h-2 rounded-r-[4px] bg-transparent">
              <div className="h-2 rounded-r-[4px] bg-series-1" style={{ width: `${Math.max(i.value > 0 ? 1.5 : 0, (i.value / max) * 100)}%` }} />
            </div>
          </>
        );
        return (
          <li key={i.label} title={i.hint ?? `${i.label} : ${i.value}`}>
            {i.href ? (
              <Link href={i.href} className="group block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                {row}
              </Link>
            ) : (
              <div className="group">{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
