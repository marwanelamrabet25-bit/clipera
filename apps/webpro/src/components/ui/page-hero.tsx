import type { CSSProperties, ReactNode } from "react";
import { Words } from "./words";
import { Breadcrumbs } from "./breadcrumbs";
import { cn } from "@/lib/cn";

type Part = string | { text: string; className?: string; decoration?: ReactNode; br?: string; group?: boolean; tight?: boolean };

/** En-tête des pages intérieures : fil d'Ariane, H1, chapô, actions et, à droite, ce qui aide à décider. */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  lead,
  actions,
  aside,
  asideClassName,
  mainClassName,
  below,
  compactTitle,
  titleClassName,
  className,
}: {
  crumbs: { name: string; path: string }[];
  /** Surtitre : il fait partie du H1 (mots-clés de la page) et s'affiche sans attendre. */
  eyebrow?: string;
  title: Part[];
  lead?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  /** Colonnes de l'aparté (remplace « lg:col-span-4 lg:col-start-9 »). */
  asideClassName?: string;
  mainClassName?: string;
  /** Suite de la colonne de gauche. Sur téléphone, elle passe après l'aparté (le formulaire, par exemple). */
  below?: ReactNode;
  /** Titres longs : une taille en dessous. */
  compactTitle?: boolean;
  /** Ajustement de taille sur un écran donné, quand une ligne du titre y manque de place pour quelques pixels. */
  titleClassName?: string;
  className?: string;
}) {
  const mainCols = mainClassName ?? (aside ? "lg:col-span-7" : "lg:col-span-9");
  return (
    <section className={cn("pt-[calc(var(--header-h)+1.25rem)] pb-16 md:pt-[calc(var(--header-h)+2rem)] md:pb-24", className)}>
      <div className="shell">
        <Breadcrumbs items={crumbs} />
        <div className={cn("grid-12 mt-9 gap-y-12 md:mt-14", Boolean(below) && "lg:grid-rows-[auto_1fr]")}>
          <div className={cn("col-span-4 md:col-span-12", mainCols)}>
            <Words
              as="h1"
              delay={60}
              parts={title}
              before={
                eyebrow && (
                  <span className="mb-5 block text-[0.95rem] leading-normal font-semibold tracking-normal text-mist">{eyebrow}</span>
                )
              }
              className={cn(compactTitle ? "t-h2" : "t-h1", titleClassName, "text-paper")}
            />
            {lead && (
              <div className="enter t-lead mt-7 measure-30 text-mist sm:measure-54" style={{ "--d": 260 } as CSSProperties}>
                {lead}
              </div>
            )}
            {actions && (
              <div className="enter mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap" style={{ "--d": 320 } as CSSProperties}>
                {actions}
              </div>
            )}
          </div>
          {aside && (
            <div
              className={cn(
                "enter-soft col-span-4 md:col-span-12",
                asideClassName ?? "lg:col-span-4 lg:col-start-9",
                Boolean(below) && "lg:row-span-2 lg:row-start-1",
              )}
            >
              {aside}
            </div>
          )}
          {below && <div className={cn("col-span-4 md:col-span-12", mainCols)}>{below}</div>}
        </div>
      </div>
    </section>
  );
}
