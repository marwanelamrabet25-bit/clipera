import type { CSSProperties } from "react";
import { CalendarDays, MapPin, Menu, Phone, ShoppingBag } from "lucide-react";
import type { Metier } from "@/content/metiers";
import { cn } from "@/lib/cn";
import { PhotoSlot } from "./photo-slot";

/** « à Valdahon », « au Russey », « aux Fins » : la préposition suit l'article de la commune. */
export function aCommune(commune: string) {
  const c = commune.trim();
  if (/^le\s/i.test(c)) return `au ${c.slice(3)}`;
  if (/^les\s/i.test(c)) return `aux ${c.slice(4)}`;
  return `à ${c}`;
}

const icons = { phone: Phone, calendar: CalendarDays, pin: MapPin, bag: ShoppingBag };

/** Corps du titre selon sa plus longue ligne : « à Pierrefontaine-les-Varans » tient dans la même page que « à Ornans ». */
function titleSizes(lines: string[]): CSSProperties {
  const n = Math.max(...lines.map((l) => l.length));
  const fit = (room: number, min: number, max: number) => `${Math.min(max, Math.max(min, room / n)).toFixed(2)}em`;
  return { "--tel": fit(43, 1.75, 2.75), "--ecran": fit(47, 2, 3.5) } as CSSProperties;
}

/** Repère d'annotation, posé sur le bord de la feuille (comme une correction dans la marge). */
export function Mark({ n, side = "left", className }: { n: number; side?: "left" | "right"; className?: string }) {
  return (
    <span
      className={cn(
        "absolute top-0 z-10 grid size-[1.55rem] place-items-center bg-electric text-[0.85rem] leading-none font-bold text-ink tabular-nums",
        side === "left" ? "-left-[1.5em] -translate-x-1/2 @min-[28rem]:-left-[2em]" : "-right-[1.5em] translate-x-1/2 @min-[28rem]:-right-[2em]",
        className,
      )}
    >
      {n}
    </span>
  );
}

/**
 * Le plan d'une page d'accueil, écrit avec de vrais mots : ce qu'elle dit, dans quel ordre, pour quel métier.
 * Ce n'est ni un site existant ni un modèle : tout s'adresse au visiteur (« Votre entreprise », « Vos chantiers »).
 *
 * Le dessin réagit à la largeur de son conteneur, pas à celle de l'écran : en dessous de 28rem, il prend
 * sa forme téléphone (comme le ferait le site). Toutes les tailles sont en em, à partir de la largeur.
 */
export function PagePlan({
  metier,
  entreprise,
  commune,
  marks,
  className,
}: {
  metier: Metier;
  entreprise?: string;
  commune?: string;
  /** Affiche les repères 1 à 6 (voir AnnotatedPlan). */
  marks?: boolean;
  className?: string;
}) {
  const p = metier.page;
  const lines = commune?.trim() ? [p.title[0], aCommune(commune)] : (p.lines ?? p.title);
  const name = entreprise?.trim() || "Votre entreprise";
  const Icon = icons[p.icon];
  return (
    <div className={cn("@container bg-paper text-ink", className)}>
      <div className="flex h-full flex-col p-[1.5em] text-[calc(100cqw/24)] leading-[1.45] @min-[28rem]:p-[2em] @min-[28rem]:text-[calc(100cqw/46)]">
        <span className="relative flex items-center justify-between gap-[1.5em]">
          {marks && <Mark n={1} />}
          {marks && <Mark n={6} side="right" className="@min-[28rem]:hidden" />}
          <span className="min-w-0 truncate text-[1.12em] font-extrabold tracking-[-0.03em]">{name}</span>
          <span className="hidden gap-[1.5em] text-[0.92em] whitespace-nowrap text-ink/70 @min-[28rem]:flex">
            {p.blocks.map((b) => (
              <span key={b.t} className="swap">
                {b.t}
              </span>
            ))}
          </span>
          <Menu className="size-[1.3em] shrink-0 @min-[28rem]:hidden" strokeWidth={2} />
        </span>

        <span className="relative mt-[1.7em] grid gap-[1.1em] @min-[28rem]:mt-[2.6em] @min-[28rem]:grid-cols-[1.35fr_1fr] @min-[28rem]:items-end @min-[28rem]:gap-[2em]">
          {marks && <Mark n={2} className="mt-[0.4em]" />}
          <span
            key={`${metier.id}-t`}
            style={titleSizes(lines)}
            className="swap block text-[length:var(--tel)] leading-[0.98] font-bold tracking-[-0.05em] @min-[28rem]:text-[length:var(--ecran)]"
          >
            <span className="block">{lines[0]}</span>
            <span className="block">{lines[1]}</span>
          </span>
          <span key={`${metier.id}-l`} className="swap relative block">
            <span className="block text-[1em] text-ink/75 @min-[28rem]:text-[0.98em]">{p.line}</span>
            <span className="mt-[1.1em] flex flex-wrap items-center gap-x-[1.3em] gap-y-[0.7em]">
              <span className="relative flex w-full items-center justify-between gap-[0.7em] bg-electric px-[1.1em] py-[0.8em] leading-none font-semibold text-ink @min-[28rem]:w-auto">
                {marks && (
                  <Mark
                    n={3}
                    side="right"
                    className="top-1/2 -translate-y-1/2 @min-[28rem]:right-auto @min-[28rem]:left-full @min-[28rem]:ml-2.5 @min-[28rem]:translate-x-0"
                  />
                )}
                {p.primary}
                <Icon className="size-[1em] @min-[28rem]:hidden" />
              </span>
              <span className="border-b border-ink/40 pb-[0.1em] text-[0.95em] font-semibold @min-[28rem]:hidden">{p.secondary}</span>
            </span>
          </span>
        </span>

        <span className="relative mt-[1.6em] grid min-h-[8em] flex-1 grid-cols-[1fr] gap-[0.7em] @min-[28rem]:mt-[2.2em] @min-[28rem]:min-h-[13em] @min-[28rem]:grid-cols-[1.75fr_1fr]">
          {marks && <Mark n={4} />}
          <PhotoSlot label={p.photos[0]} main />
          <PhotoSlot label={p.photos[1]} className="hidden @min-[28rem]:block" />
        </span>

        <span className="relative mt-[1.4em] grid @min-[28rem]:mt-[1.6em] @min-[28rem]:grid-cols-3 @min-[28rem]:gap-[1.4em]">
          {marks && <Mark n={5} />}
          {p.blocks.map((b, i) => (
            <span key={`${metier.id}-${i}`} className="swap block border-t border-ink/20 py-[0.7em] @min-[28rem]:pb-0">
              <span className="block font-bold tracking-[-0.02em]">{b.t}</span>
              <span className="hidden text-[0.92em] leading-[1.4] text-ink/70 @min-[28rem]:mt-[0.25em] @min-[28rem]:block">{b.d}</span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
