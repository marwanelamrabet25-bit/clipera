"use client";

import { useMetier } from "@/lib/use-metier";
import { cn } from "@/lib/cn";

/**
 * Sous le plan de page : le site de démonstration du métier affiché s'il existe (src/content/metiers.ts → `demo`),
 * sinon un renvoi vers la rangée des trois démonstrations de la page. Même hauteur dans les deux cas : rien ne bouge
 * quand le visiteur change de métier.
 */
export function DemoLink({ className }: { className?: string }) {
  const { demo } = useMetier();
  return (
    <p className={cn("min-h-[2lh] text-sm text-mist sm:min-h-0", className)}>
      {demo ? (
        <>
          <a href={demo.url} target="_blank" rel="noopener" className="link-inline font-semibold">
            Voir {demo.nom}, un site de démonstration
            <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
          </a>{" "}
          <span className="whitespace-nowrap">(entreprise fictive)</span>
        </>
      ) : (
        <a href="#demonstrations" className="link-inline font-semibold">
          Voir trois sites de démonstration
        </a>
      )}
    </p>
  );
}
