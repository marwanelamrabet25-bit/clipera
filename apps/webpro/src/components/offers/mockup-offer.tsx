import Image from "next/image";
import type { CSSProperties } from "react";
import { SectionLabel } from "@/components/ui/section-label";
import { Words } from "@/components/ui/words";
import { ButtonLink } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";
import { mockupExamples } from "@/content/mockups";
import { cn } from "@/lib/cn";

export const mockupSteps = [
  {
    t: "Vous présentez votre entreprise",
    d: "Votre activité, vos services, votre clientèle : quelques informations suffisent pour commencer.",
  },
  {
    t: "Nous préparons une première proposition",
    d: "Une maquette visuelle pensée pour votre entreprise et votre activité, conçue par nos soins.",
  },
  {
    t: "Nous en parlons ensemble",
    d: "Nous vous présentons la maquette et échangeons sur la suite, si elle vous plaît.",
  },
];

/** Pile de trois exemples de maquettes (entreprises fictives), décalés. Conçue pour un fond blanc. */
export function MockupStack({ className }: { className?: string }) {
  const order = [mockupExamples[1], mockupExamples[2], mockupExamples[0]].filter(Boolean);
  return (
    <figure className={cn("relative", className)}>
      <div className="relative aspect-[16/13.5]">
        {order.map((m, i) => (
          <div
            key={m.slug}
            data-reveal
            className="absolute overflow-hidden rounded-[8px] shadow-[0_30px_70px_-30px_rgba(5,6,8,0.55)] ring-1 ring-ink/10"
            style={
              {
                "--d": i * 120,
                width: `${76 + i * 6}%`,
                left: `${i * 9}%`,
                top: `${i * 13}%`,
                zIndex: i,
                filter: i === order.length - 1 ? undefined : `brightness(${0.82 + i * 0.08})`,
              } as CSSProperties
            }
          >
            <div className="flex h-6 items-center gap-1 bg-ink-2 px-2.5">
              <span className="size-1.5 rounded-full bg-paper/25" />
              <span className="size-1.5 rounded-full bg-paper/25" />
              <span className="size-1.5 rounded-full bg-paper/25" />
              <span className="ml-auto min-w-0 truncate pl-2 font-mono text-[0.75rem] text-mist">
                <span className="hidden sm:inline">Exemple fictif · </span>
                {m.sector.toLowerCase()}
              </span>
            </div>
            <div className="relative aspect-[16/10]">
              <Image
                src={m.images.desktop}
                alt={`Exemple de maquette pour un ${m.sector.toLowerCase()} (entreprise fictive)`}
                fill
                sizes="(min-width: 1024px) 40vw, 80vw"
                className="object-cover object-top"
              />
            </div>
          </div>
        ))}
      </div>
      <figcaption className="t-label mt-6 text-ink/60">
        Exemples de maquettes · entreprises fictives, pas des réalisations clients
      </figcaption>
    </figure>
  );
}

/**
 * Section d'accueil : l'offre de maquette gratuite, sur fond blanc.
 * Le blanc de la charte est réservé à cette offre : la « feuille blanche » du futur site.
 */
export function MockupOffer({ index = "02" }: { index?: string }) {
  return (
    <section id="maquette-gratuite" aria-labelledby="mockup-title" className="tone-light relative overflow-clip py-20 md:py-32">
      <div className="shell grid-12 relative items-center gap-y-14">
        <div className="col-span-4 md:col-span-12 lg:col-span-6">
          <SectionLabel index={index} tone="light">
            Maquette gratuite
          </SectionLabel>
          <Words
            id="mockup-title"
            className="t-h2 mt-8 max-w-[17ch] text-ink"
            parts={[
              "Découvrez",
              { text: "gratuitement", className: "text-electric" },
              "une première maquette de votre futur site internet.",
            ]}
          />
          <p data-reveal className="t-lead mt-8 max-w-[50ch] text-ink/70">
            Vous souhaitez savoir à quoi pourrait ressembler votre futur site internet ? WEBPRO AGENCY vous propose de découvrir
            gratuitement une première maquette visuelle adaptée à votre entreprise et à votre activité.
          </p>
          <ol className="mt-10 border-t border-ink/12">
            {mockupSteps.map((s, i) => (
              <li
                key={s.t}
                data-reveal
                style={{ "--d": i * 80 } as CSSProperties}
                className="grid grid-cols-[2.5rem_1fr] border-b border-ink/12 py-5"
              >
                <span className="font-mono text-sm text-deep">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="block font-semibold text-ink">{s.t}</span>
                  <span className="mt-1 block text-[0.95rem] text-ink/65">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>
          <p data-reveal className="mt-6 text-sm text-ink/60">
            Il s&apos;agit d&apos;une première proposition visuelle, préparée par nos soins : ce n&apos;est pas la création
            gratuite d&apos;un site complet.
          </p>
          <div data-reveal className="mt-10">
            <ButtonLink href={primaryCta.href}>{primaryCta.longLabel}</ButtonLink>
          </div>
        </div>
        <div className="col-span-4 md:col-span-12 lg:col-span-6">
          <MockupStack />
        </div>
      </div>
    </section>
  );
}

/** Bandeau court de rappel (pages intérieures), sur fond blanc comme l'offre de l'accueil. */
export function MockupBand({ className }: { className?: string }) {
  return (
    <section aria-labelledby="mockup-band-title" className={cn("tone-light py-16 md:py-20", className)}>
      <div className="shell flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div data-reveal>
          <p className="t-label text-deep">Offert</p>
          <h2
            id="mockup-band-title"
            className="mt-3 max-w-[26ch] text-[clamp(1.6rem,1.2rem+1.4vw,2.4rem)] leading-[1.1] font-bold tracking-[-0.035em] text-ink"
          >
            Découvrez gratuitement une première maquette de votre futur site.
          </h2>
          <p className="mt-3 max-w-[56ch] text-ink/70">
            Une première proposition visuelle, adaptée à votre entreprise et à votre activité.
          </p>
        </div>
        <div data-reveal className="shrink-0" style={{ "--d": 100 } as CSSProperties}>
          <ButtonLink href={primaryCta.href}>{primaryCta.longLabel}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
