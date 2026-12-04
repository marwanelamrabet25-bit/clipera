import type { CSSProperties, ReactNode } from "react";
import { SectionLabel } from "@/components/ui/section-label";
import { Words } from "@/components/ui/words";
import { ArrowLink } from "@/components/ui/button";
import { services, type Service } from "@/config/services";
import { cn } from "@/lib/cn";
import { SocialVisual, WebVisual } from "@/components/visuals/service-visuals";

const visuals: Record<Service["slug"], ReactNode> = {
  "creation-site-web": <WebVisual />,
  "gestion-reseaux-sociaux": <SocialVisual />,
};

const linkLabels: Record<Service["slug"], string> = {
  "creation-site-web": "Découvrir la création de sites",
  "gestion-reseaux-sociaux": "Voir la gestion des réseaux sociaux",
};

/** Approche + les deux expertises : le texte d'introduction du brief ouvre directement sur les prestations. */
export function Expertises({ index = "01" }: { index?: string }) {
  return (
    <section id="expertises" aria-labelledby="expertises-title" className="relative border-t border-line py-20 md:py-32">
      <div className="shell">
        <div className="grid-12 gap-y-8">
          <div className="col-span-4 md:col-span-3">
            <SectionLabel index={index}>Expertises</SectionLabel>
          </div>
          <div className="col-span-4 md:col-span-9">
            <Words
              id="expertises-title"
              className="t-h2 max-w-[16ch] text-paper"
              parts={["Le digital, au service de", { text: "votre activité.", className: "text-slate" }]}
            />
            <p data-reveal className="t-lead mt-8 max-w-[58ch] text-mist" style={{ "--d": 100 } as CSSProperties}>
              Votre présence en ligne joue un rôle essentiel dans la manière dont vos clients découvrent votre entreprise,
              comprennent vos services et prennent contact avec vous.{" "}
              <span className="text-paper">
                WEBPRO AGENCY vous accompagne dans la création d&apos;une communication digitale cohérente, professionnelle et
                adaptée à vos objectifs.
              </span>
            </p>
          </div>
        </div>

        <div className="mt-16 md:mt-24">
          {services.map((s, i) => {
            const reverse = i % 2 === 1;
            return (
              <article
                key={s.slug}
                aria-labelledby={`exp-${s.slug}`}
                className="grid-12 items-center gap-y-14 border-t border-line py-14 first:border-t-0 first:pt-0 last:pb-0 md:py-20"
              >
                <div className={cn("col-span-4 md:col-span-12 lg:col-span-5", reverse && "lg:order-2 lg:col-start-8")}>
                  <p data-reveal className="flex items-baseline gap-4">
                    <span className="font-mono text-[clamp(3rem,2rem+3vw,5rem)] leading-none font-light tracking-[-0.06em] text-electric">
                      {s.index}
                    </span>
                    <span className="t-label text-slate">/ {String(services.length).padStart(2, "0")}</span>
                  </p>
                  <h3
                    id={`exp-${s.slug}`}
                    data-reveal
                    className="mt-6 text-[clamp(1.9rem,1.4rem+1.8vw,3rem)] leading-[1.02] font-bold tracking-[-0.04em] text-paper"
                  >
                    {s.title}
                  </h3>
                  <p data-reveal className="t-lead mt-6 max-w-[40ch] text-mist" style={{ "--d": 80 } as CSSProperties}>
                    {s.pitch}
                  </p>
                  <ul
                    data-reveal
                    className="mt-8 grid gap-x-6 border-t border-line pt-6 text-[0.95rem] sm:grid-cols-2"
                    style={{ "--d": 160 } as CSSProperties}
                  >
                    {s.items.map((it) => (
                      <li key={it} className="flex items-baseline gap-2.5 py-1.5 text-paper/90">
                        <span aria-hidden className="h-px w-3 shrink-0 translate-y-[-0.3em] bg-electric" />
                        {it}
                      </li>
                    ))}
                  </ul>
                  <div data-reveal className="mt-10" style={{ "--d": 220 } as CSSProperties}>
                    <ArrowLink href={s.href}>{linkLabels[s.slug]}</ArrowLink>
                  </div>
                </div>
                <div
                  className={cn(
                    "col-span-4 md:col-span-12 lg:col-span-6",
                    reverse ? "lg:order-1 lg:col-start-1" : "lg:col-start-7",
                  )}
                >
                  {visuals[s.slug]}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
