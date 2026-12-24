"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { MetierSelect } from "@/components/metiers/metier-select";
import { primaryButton } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { updateProject, useProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";

const blank =
  "w-full min-w-0 rounded-none border-b-2 border-electric bg-transparent py-0.5 font-semibold text-ink placeholder:font-medium placeholder:text-ink/60 focus-visible:outline-offset-4";

/**
 * Le début de la demande de maquette, écrit comme une phrase à compléter.
 * Les réponses restent dans l'onglet : elles composent le plan affiché à côté, puis préremplissent le formulaire.
 * Les champs n'ont pas de `name` : sans JavaScript, le bouton mène simplement au formulaire, sans rien dans l'adresse.
 */
export function ProjectStarter() {
  const router = useRouter();
  const metier = useMetier();
  const { entreprise, commune } = useProject();

  function start(e: FormEvent) {
    e.preventDefault();
    updateProject({ metier: metier.id });
    router.push(primaryCta.href);
  }

  return (
    <form action={primaryCta.href} onSubmit={start}>
      <div className="grid gap-y-4 text-[clamp(1.25rem,1.05rem+0.8vw,1.7rem)] leading-tight tracking-[-0.025em] sm:grid-cols-[auto_1fr] sm:items-baseline sm:gap-x-7 sm:gap-y-5">
        <label htmlFor="ps-entreprise">Mon entreprise s’appelle</label>
        <input
          id="ps-entreprise"
          value={entreprise}
          onChange={(e) => updateProject({ entreprise: e.target.value })}
          placeholder="Votre entreprise"
          autoComplete="organization"
          maxLength={60}
          className={blank}
        />
        <span aria-hidden>Mon activité</span>
        <MetierSelect tone="light" label="Mon activité" className="w-full" />
        <label htmlFor="ps-commune">Ma commune</label>
        <input
          id="ps-commune"
          value={commune}
          onChange={(e) => updateProject({ commune: e.target.value })}
          placeholder={metier.page.title[1].replace(/^(à|dans)\s/, "")}
          autoComplete="address-level2"
          maxLength={40}
          className={blank}
        />
      </div>
      <button
        type="submit"
        className={cn(primaryButton, "mt-10 w-full sm:w-auto")}
      >
        {primaryCta.longLabel}
        <ArrowRight aria-hidden className="size-[1.1rem] transition-transform duration-300 group-hover/btn:translate-x-1" />
      </button>
    </form>
  );
}
