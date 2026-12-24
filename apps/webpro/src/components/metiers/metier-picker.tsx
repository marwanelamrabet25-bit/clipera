"use client";

import { useId } from "react";
import { metiers } from "@/content/metiers";
import { updateProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";
import { cn } from "@/lib/cn";

/**
 * « Vous êtes… » : le visiteur choisit son métier, les plans de page et les idées de publications suivent.
 * Boutons radio natifs : flèches du clavier, lecteurs d'écran et mode sans animation fonctionnent sans code particulier.
 */
export function MetierPicker({ legend = "Vous êtes", tone = "dark", className }: { legend?: string; tone?: "dark" | "light"; className?: string }) {
  const name = useId();
  const current = useMetier();
  const light = tone === "light";
  return (
    <fieldset className={className}>
      <legend className="sr-only">{legend} : choisissez votre activité</legend>
      <div className="flex flex-wrap gap-x-5">
        <span aria-hidden className={cn("pt-2.5 pb-2 text-[0.95rem] leading-tight font-semibold md:max-lg:basis-full md:max-lg:pb-0", light ? "text-ink" : "text-paper")}>
          {legend}
        </span>
        {metiers.map((m) => (
          <label key={m.id} className="relative">
            <input
              type="radio"
              name={name}
              value={m.id}
              checked={m.id === current.id}
              onChange={() => updateProject({ metier: m.id })}
              className="peer absolute inset-0 z-10 cursor-pointer opacity-0"
            />
            <span
              className={cn(
                "block border-b-2 border-transparent pt-2.5 pb-1.5 text-[0.95rem] leading-tight transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-glow",
                light
                  ? "text-ink/65 peer-checked:border-electric peer-checked:text-ink peer-hover:text-ink"
                  : "text-mist peer-checked:border-electric peer-checked:text-paper peer-hover:text-paper",
              )}
            >
              {m.tab}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
