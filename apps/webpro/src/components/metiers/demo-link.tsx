"use client";

import { useMetier } from "@/lib/use-metier";
import { cn } from "@/lib/cn";

/**
 * Lien vers la vraie démonstration en ligne du métier affiché, avec la mention obligatoire.
 * Rien ne s'affiche tant que `demo` vaut `null` dans src/content/metiers.ts (c'est le cas aujourd'hui pour les neuf métiers).
 */
export function DemoLink({ className }: { className?: string }) {
  const { demo } = useMetier();
  if (!demo) return null;
  return (
    <p className={cn("text-sm text-mist", className)}>
      <a href={demo.url} target="_blank" rel="noopener" className="link-inline font-semibold">
        {demo.label}
        <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
      </a>
      <span className="mt-1 block">Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY.</span>
    </p>
  );
}
