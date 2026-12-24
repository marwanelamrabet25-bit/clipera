"use client";

import type { CSSProperties } from "react";
import { useProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";
import { cn } from "@/lib/cn";
import { KeepWords } from "@/components/ui/typo";
import { MetierSelect } from "./metier-select";

/** Les quatre temps d'une vidéo courte. Les plans (metier.reel) changent avec l'activité, le rôle de chacun reste le même. */
const beats = [
  { time: "0 à 3 s", t: "Accrocher", d: "Les premières secondes décident si l’on continue à regarder.", focus: ["50%", "38%"] },
  { time: "3 à 8 s", t: "Montrer le geste", d: "Votre savoir-faire, de près. Avec des sous-titres : beaucoup regardent sans le son.", focus: ["33.4%", "50%"] },
  { time: "8 à 12 s", t: "Donner le résultat", d: "Ce que votre client obtient, filmé simplement.", focus: ["66.6%", "33.4%"] },
  { time: "12 à 15 s", t: "Donner une suite", d: "Appeler, réserver, passer en boutique : une seule prochaine étape.", focus: null },
];

/** Le storyboard d'un Reel de quinze secondes, plan par plan, pour l'activité choisie. */
export function ReelStoryboard() {
  const metier = useMetier();
  const chosen = useProject().metier;
  return (
    <figure data-live={chosen ? "" : undefined}>
      <figcaption className="mb-6 flex flex-wrap items-baseline gap-x-2 text-mist">
        <span>Exemple de déroulé pour l’activité</span>
        <MetierSelect />
      </figcaption>
      <ol className="grid gap-x-4 gap-y-6 md:grid-cols-4 lg:gap-x-5">
        {beats.map((b, i) => {
          const last = i === beats.length - 1;
          return (
            <li key={b.t} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-5 md:block">
              <div className="@container">
                <div
                  className={cn(
                    "relative flex aspect-[9/16] flex-col justify-between overflow-hidden rounded-[6px] p-[7%]",
                    last ? "bg-electric text-ink" : "bg-night text-paper ring-1 ring-line",
                  )}
                >
                  {b.focus && (
                    <>
                      <svg aria-hidden viewBox="0 0 90 90" preserveAspectRatio="none" className="absolute inset-0 size-full">
                        <path
                          d="M30 0V90M60 0V90M0 30H90M0 60H90"
                          fill="none"
                          stroke="currentColor"
                          strokeOpacity="0.18"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                      <span
                        aria-hidden
                        className="absolute top-[var(--fy)] left-[var(--fx)] size-[17cqw] -translate-1/2 border border-glow"
                        style={{ "--fx": b.focus[0], "--fy": b.focus[1] } as CSSProperties}
                      />
                    </>
                  )}
                  <span className="relative text-[clamp(0.8rem,6cqw,0.95rem)] leading-none font-semibold tabular-nums">{b.time}</span>
                  <span
                    key={metier.id}
                    className={cn(
                      "swap relative -m-[8%] block p-[8%] text-[clamp(0.95rem,8cqw,1.35rem)] leading-[1.2] font-bold tracking-[-0.025em]",
                      !last && "bg-night",
                    )}
                  >
                    {metier.reel[i]}
                  </span>
                </div>
              </div>
              <div className="self-center md:mt-5">
                <h3 className="text-[1.15rem] leading-snug font-semibold tracking-[-0.02em] text-paper">{b.t}</h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-mist">
                  <KeepWords text={b.d} />
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
