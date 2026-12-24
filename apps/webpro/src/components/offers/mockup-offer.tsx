import { LivePlan } from "@/components/metiers/live-plan";
import { Group } from "@/components/ui/typo";
import { mockupSteps } from "@/content/mockup-steps";
import { ProjectStarter } from "./project-starter";

/**
 * Section d'accueil : l'offre de maquette gratuite.
 * Fond blanc : c'est la « feuille » du visiteur, celle où se dessine son futur site.
 * À droite, la feuille du visiteur se compose pendant qu'il complète la phrase.
 */
export function MockupOffer() {
  return (
    <section id="maquette-gratuite" aria-labelledby="mockup-title" className="tone-light relative overflow-clip">
      <div className="shell grid-12 relative">
        <div className="col-span-4 py-20 md:col-span-12 md:py-28 lg:col-span-7 xl:pr-16">
          <h2 id="mockup-title" className="t-h2 measure-20 text-ink">
            Découvrez gratuitement <Group className="min-[24rem]:inline-block">une première maquette</Group> de&nbsp;votre
            futur site internet.
          </h2>
          <p className="t-lead mt-7 measure-52 text-ink/75">
            Vous souhaitez savoir à quoi pourrait ressembler votre futur site internet ? WEBPRO&nbsp;AGENCY vous propose de découvrir
            gratuitement une première maquette visuelle adaptée à votre entreprise et à votre activité.
          </p>
          <div className="mt-12 md:mt-14">
            <ProjectStarter />
          </div>
          <p className="mt-6 measure-58 text-sm text-ink/65">
            Ce n’est pas la création gratuite d’un site complet, mais une première proposition visuelle, préparée par nos
            soins.
          </p>
        </div>

        <div className="relative -mx-[var(--gutter)] px-[var(--gutter)] col-span-4 bg-ink pt-10 text-paper md:col-span-12 lg:col-span-5 lg:mx-0 lg:bg-transparent lg:px-0 lg:pt-20">
          <div aria-hidden className="absolute inset-y-0 left-0 hidden w-[60vw] bg-ink lg:block" />
          <figure className="relative mx-auto flex h-full max-w-[25rem] flex-col lg:mx-0 lg:ml-[12%]">
            <figcaption className="mb-5 text-sm text-mist">
              Le plan de départ, avec vos mots. La maquette, c’est nous qui la dessinons.
            </figcaption>
            <div className="max-h-[27rem] overflow-clip lg:max-h-none lg:flex-1">
              <LivePlan className="lg:h-full" />
            </div>
          </figure>
        </div>
      </div>

      <div className="relative border-t border-ink/15 bg-paper">
        <ol className="shell grid lg:grid-cols-3">
          {mockupSteps.map((s, i) => (
            <li
              key={s.t}
              className="grid grid-cols-[2rem_1fr] border-ink/15 py-7 not-last:border-b lg:py-10 lg:pr-10 lg:not-last:border-r lg:not-last:border-b-0 lg:not-first:pl-10"
            >
              <span className="font-bold text-deep tabular-nums">{i + 1}</span>
              <span>
                <span className="block font-bold tracking-[-0.015em] text-balance text-ink">{s.t}</span>
                <span className="mt-1.5 block text-[0.95rem] leading-relaxed text-ink/70">{s.d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
