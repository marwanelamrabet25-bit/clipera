"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Segmented } from "@/components/ui/segmented";
import { euros } from "@/lib/format";
import { cn } from "@/lib/cn";

export type ChartBucket = {
  key: string;
  /** Étiquette d'axe (courte). */
  tick: string;
  /** Étiquette d'axe très courte, pour les petits écrans (année : J F M…). */
  tickNarrow?: string;
  /** Étiquette affichée sur l'axe ; sinon visible seulement dans l'infobulle et le tableau. */
  showTick: boolean;
  /** Libellé complet (infobulle, tableau). */
  label: string;
  completed: number;
  revenueCents: number;
};

type Measure = "completed" | "revenue";

/** Pas « ronds » pour l'axe : 1, 2, 5 × 10ⁿ ; jamais moins de 1 pour un nombre de rendez-vous. */
function niceScale(max: number, integer: boolean): { top: number; step: number } {
  if (max <= 0) return { top: integer ? 4 : 40, step: integer ? 1 : 10 };
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  const s = integer ? Math.max(1, Math.ceil(step)) : step;
  return { top: Math.ceil(max / s) * s, step: s };
}

/**
 * Rendez-vous terminés par jour ou par mois : une seule série, une seule échelle.
 * Le sélecteur bascule la mesure (nombre ou chiffre réalisé), jamais les deux superposées.
 */
export function StatsChart({ buckets, unit }: {
  buckets: ChartBucket[];
  /** « jour » ou « mois » : sert au titre. */
  unit: "jour" | "mois";
}) {
  const [measure, setMeasure] = useState<Measure>("completed");
  const [active, setActive] = useState<number | null>(null);
  const [focusIdx, setFocusIdx] = useState(0);
  const bars = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();

  const value = (b: ChartBucket) => (measure === "completed" ? b.completed : b.revenueCents / 100);
  const format = (b: ChartBucket) =>
    measure === "completed" ? `${b.completed} rendez-vous` : euros(b.revenueCents);
  const max = Math.max(0, ...buckets.map(value));
  const { top, step } = niceScale(max, measure === "completed");
  const ticks: number[] = [];
  for (let t = 0; t <= top + 1e-9; t += step) ticks.push(t);
  const empty = max === 0;

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let next = i;
    if (e.key === "ArrowRight") next = Math.min(buckets.length - 1, i + 1);
    else if (e.key === "ArrowLeft") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = buckets.length - 1;
    else return;
    e.preventDefault();
    setFocusIdx(next);
    setActive(next);
    bars.current[next]?.focus();
  };

  const tickLabel = (t: number) => (measure === "completed" ? String(t) : `${t} €`);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-[15px] font-semibold text-fg">
          {measure === "completed" ? "Rendez-vous terminés" : "Chiffre réalisé"} par {unit}
        </h2>
        <Segmented
          size="sm"
          active={measure}
          onSelect={(k) => setMeasure(k as Measure)}
          items={[{ key: "completed", label: "Rendez-vous" }, { key: "revenue", label: "Chiffre" }]}
        />
      </div>

      <div className="flex gap-2" role="group" aria-labelledby={titleId}>
        {/* Axe vertical */}
        <div className="relative h-48 w-9 shrink-0 sm:h-56" aria-hidden="true">
          {ticks.map((t) => (
            <span
              key={t}
              className="tnum absolute right-0 -translate-y-1/2 text-[11px] leading-none text-fg-3"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {tickLabel(t)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-48 sm:h-56" onMouseLeave={() => setActive(null)}>
            {/* Grille fine */}
            {ticks.map((t) => (
              <div
                key={t}
                aria-hidden="true"
                className={cn("absolute inset-x-0 border-t", t === 0 ? "border-line-strong" : "border-line")}
                style={{ bottom: `${(t / top) * 100}%` }}
              />
            ))}
            {empty && (
              <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-4 text-center text-sm text-fg-3">
                Aucun rendez-vous terminé sur cette période.
              </p>
            )}
            <div className="absolute inset-0 flex items-stretch gap-[2px]">
              {buckets.map((b, i) => {
                const v = value(b);
                const h = top > 0 ? (v / top) * 100 : 0;
                const isActive = active === i;
                return (
                  <div key={b.key} className="relative flex min-w-0 flex-1 justify-center">
                    <button
                      ref={(el) => { bars.current[i] = el; }}
                      type="button"
                      tabIndex={i === focusIdx ? 0 : -1}
                      aria-label={`${b.label} : ${format(b)}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => { setActive(i); setFocusIdx(i); }}
                      onBlur={() => setActive((a) => (a === i ? null : a))}
                      onKeyDown={(e) => onKey(e, i)}
                      className={cn(
                        "group flex h-full w-full items-end justify-center rounded-sm outline-none",
                        "focus-visible:bg-overlay/60",
                        isActive && "bg-overlay/40",
                      )}
                    >
                      {v > 0 && (
                        <span
                          className={cn("block w-[72%] max-w-6 rounded-t-[4px] bg-blue transition-[filter]", isActive && "brightness-125")}
                          style={{ height: `${h}%`, minHeight: 2 }}
                        />
                      )}
                    </button>
                    {isActive && (
                      <div
                        role="presentation"
                        className={cn(
                          // À côté de la colonne, en haut du graphique : ne masque jamais la barre survolée.
                          "pointer-events-none absolute top-0 z-10 w-max max-w-[180px] rounded-sm border border-line-strong bg-overlay px-2.5 py-1.5",
                          i < buckets.length / 2 ? "left-[calc(100%+4px)]" : "right-[calc(100%+4px)]",
                        )}
                      >
                        <div className="tnum text-[14px] font-semibold text-fg">{format(b)}</div>
                        <div className="text-[12px] text-fg-3">{b.label}</div>
                        {measure === "completed" && b.completed > 0 && (
                          <div className="tnum text-[12px] text-fg-3">{euros(b.revenueCents)}</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Axe horizontal */}
          <div className="mt-2 flex gap-[2px]" aria-hidden="true">
            {buckets.map((b) => {
              const show = b.showTick;
              return (
                <div key={b.key} className="min-w-0 flex-1 text-center text-[11px] leading-tight text-fg-3">
                  {show && (
                    b.tickNarrow ? (
                      <>
                        <span className="sm:hidden">{b.tickNarrow}</span>
                        <span className="hidden sm:inline">{b.tick}</span>
                      </>
                    ) : (
                      <span className="whitespace-nowrap">{b.tick}</span>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <details className="group mt-5 border-t border-line pt-3">
        <summary className="cursor-pointer select-none text-[13px] text-fg-2 hover:text-fg">Voir le tableau</summary>
        <div className="mt-3 max-h-80 overflow-y-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-fg-3">
                <th scope="col" className="py-1.5 font-medium">{unit === "jour" ? "Jour" : "Mois"}</th>
                <th scope="col" className="py-1.5 text-right font-medium">Terminés</th>
                <th scope="col" className="py-1.5 text-right font-medium">Chiffre réalisé</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.key} className="border-t border-line">
                  <td className="py-1.5 text-fg-2">{b.label}</td>
                  <td className="tnum py-1.5 text-right text-fg">{b.completed}</td>
                  <td className="tnum py-1.5 text-right text-fg">{euros(b.revenueCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
