"use client";

import { useProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";
import { cn } from "@/lib/cn";
import { PagePlan } from "./page-plan";

/** Le plan de page du métier choisi, avec le nom et la commune saisis par le visiteur s'il les a donnés. */
export function LivePlan({ className, announce }: { className?: string; announce?: boolean }) {
  const metier = useMetier();
  const { metier: chosen, entreprise, commune } = useProject();
  const p = metier.page;
  return (
    <>
      <div
        role="img"
        aria-label={`Exemple de plan d’une page d’accueil pour ${metier.pour} : le titre « ${p.title.join(" ")} », un bouton « ${p.primary} », vos photos, puis ${p.blocks.map((b) => b.t.toLowerCase()).join(", ")}.`}
        data-live={chosen ? "" : undefined}
        className={cn("h-full", className)}
      >
        <PagePlan metier={metier} entreprise={entreprise} commune={commune} className="h-full" />
      </div>
      {announce && (
        <p className="sr-only" aria-live="polite">
          {chosen ? `Plan affiché : ${metier.tab}. ${p.title.join(" ")}.` : ""}
        </p>
      )}
    </>
  );
}
