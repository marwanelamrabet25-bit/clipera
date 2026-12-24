"use client";

import { useProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";
import { MetierSelect } from "./metier-select";
import { aCommune } from "./page-plan";

/**
 * L'aperçu d'une page dans Google, avec le métier et la commune du visiteur : ce que le SEO de base prépare.
 * C'est un exemple de rédaction : aucune position n'est promise ni suggérée.
 */
export function SearchPreview() {
  const metier = useMetier();
  const { metier: chosen, entreprise, commune } = useProject();
  const lieu = commune.trim() ? aCommune(commune) : metier.page.title[1];
  const name = entreprise.trim() || "Votre entreprise";
  const notes = [
    { t: "Le titre", d: "Le métier et le lieu d’abord, dans la longueur que Google affiche." },
    { t: "La description", d: "Ce que vous faites, et ce que l’on trouve sur la page. Une par page, jamais recopiée." },
  ];
  return (
    <figure>
      <figcaption className="mb-5 flex flex-wrap items-baseline gap-x-2 text-mist">
        <span>Exemple d’aperçu dans Google pour l’activité</span>
        <MetierSelect />
      </figcaption>
      <div className="bg-paper p-6 text-ink sm:p-8" data-live={chosen ? "" : undefined}>
        <p className="flex items-center gap-3 text-sm leading-tight">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[0.8rem] font-bold text-paper">
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold">{name}</span>
            <span className="block text-ink/65">votre-entreprise.fr</span>
          </span>
        </p>
        <p key={`${metier.id}-t`} className="swap mt-4 text-[clamp(1.25rem,1rem+1.1vw,1.6rem)] leading-tight font-semibold tracking-[-0.02em] text-deep">
          {metier.page.title[0]} {lieu} | {name}
        </p>
        <p key={`${metier.id}-d`} className="swap mt-2 measure-60 text-[0.98rem] leading-relaxed text-ink/75">
          {metier.meta.replace("{lieu}", lieu)}
        </p>
      </div>
      <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {notes.map((n) => (
          <div key={n.t} className="border-t-2 border-electric pt-3">
            <dt className="font-semibold text-paper">{n.t}</dt>
            <dd className="mt-1 text-[0.95rem] leading-relaxed text-mist">{n.d}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
