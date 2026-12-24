"use client";

import { ChevronDown } from "lucide-react";
import { metiers } from "@/content/metiers";
import { updateProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";
import { cn } from "@/lib/cn";

/** Le choix du métier dans une phrase : liste native du téléphone ou de l'ordinateur, soulignée comme un mot à compléter. */
export function MetierSelect({ label = "Votre activité", tone = "dark", className }: { label?: string; tone?: "dark" | "light"; className?: string }) {
  const metier = useMetier();
  const light = tone === "light";
  return (
    <span className={cn("relative inline-block", className)}>
      <select
        aria-label={label}
        value={metier.id}
        onChange={(e) => updateProject({ metier: e.target.value })}
        className={cn(
          "w-full cursor-pointer appearance-none rounded-none border-b-2 border-electric bg-transparent py-0.5 pr-[1.5em] font-semibold [field-sizing:content] focus-visible:outline-offset-4",
          light ? "text-ink" : "text-paper [&>option]:bg-ink-2",
        )}
      >
        {metiers.map((m) => (
          <option key={m.id} value={m.id}>
            {m.tab}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-0 size-[1.05em] -translate-y-1/2" />
    </span>
  );
}
