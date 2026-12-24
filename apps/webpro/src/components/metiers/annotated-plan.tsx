"use client";

import { useProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";
import { DemoLink } from "./demo-link";
import { MetierSelect } from "./metier-select";
import { Mark, PagePlan } from "./page-plan";

/** Ce que comprend la création d'un site, montré sur la page elle-même : chaque repère renvoie à la liste. */
const notes = [
  { t: "Design personnalisé", d: "Vos couleurs, votre logo et votre ton. Pas un modèle de plus." },
  { t: "Optimisation SEO de base", d: "Le métier et la commune dès le titre, des pages bien structurées, des descriptions rédigées." },
  { t: "Formulaires de contact", d: "Un bouton clair pour chaque demande. Les messages arrivent dans votre boîte mail." },
  { t: "Conception graphique", d: "Une mise en page soignée, facile à lire, où vos photos prennent leur place." },
  { t: "Présentation des activités", d: "Vos prestations expliquées simplement, pour que chacun trouve ce qui le concerne." },
  { t: "Adaptation mobile", d: "La même page, recomposée pour le téléphone et la tablette." },
  { t: "Mise en ligne", d: "La publication du site, selon les conditions convenues ensemble." },
];

export function AnnotatedPlan() {
  const metier = useMetier();
  const { metier: chosen, entreprise, commune } = useProject();
  const live = chosen ? "" : undefined;
  return (
    <div className="grid-12 gap-y-12">
      <figure className="relative col-span-4 md:col-span-12 lg:order-last lg:col-span-8 lg:pl-8">
        <figcaption className="mb-6 flex flex-wrap items-baseline gap-x-2 text-mist">
          <span>Exemple de plan pour l’activité</span>
          <MetierSelect />
        </figcaption>
        <div
          role="img"
          aria-label={`Plan annoté d’une page d’accueil pour ${metier.pour}, sur ordinateur et sur téléphone. Les repères 1 à 7 correspondent à la liste.`}
          data-live={live}
        >
          <div className="relative lg:mr-[12%]">
            <PagePlan metier={metier} entreprise={entreprise} commune={commune} marks />
            <span className="relative mt-5 flex items-center gap-3 text-[0.95rem] font-semibold text-paper lg:absolute lg:top-full lg:left-0">
              <span className="grid size-[1.55rem] place-items-center bg-electric text-[0.85rem] leading-none font-bold text-ink">7</span>
              votre-entreprise.fr
            </span>
          </div>
          {/* Remontée proportionnelle à la largeur : le téléphone commence toujours sous le bouton de la page d’ordinateur. */}
          <span className="relative -mt-[37%] ml-auto hidden w-[15.5rem] ring-[10px] ring-ink lg:block">
            <Mark n={6} side="right" className="right-0" />
            <PagePlan metier={metier} entreprise={entreprise} commune={commune} />
          </span>
        </div>
        <DemoLink className="mt-8" />
      </figure>

      <ol className="col-span-4 border-t border-line-strong md:col-span-12 md:columns-2 md:gap-x-8 lg:col-span-4 lg:columns-1">
        {notes.map((n, i) => (
          <li key={n.t} className="grid break-inside-avoid grid-cols-[2.4rem_1fr] border-b border-line-strong py-4">
            <span aria-hidden className="grid size-[1.55rem] place-items-center bg-electric text-[0.85rem] leading-none font-bold text-ink">
              {i + 1}
            </span>
            <div>
              <h3 className="leading-snug font-semibold tracking-[-0.015em] text-paper">{n.t}</h3>
              <p className="mt-1 text-[0.95rem] leading-relaxed text-mist">{n.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
