import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { ArrowLink } from "@/components/ui/button";
import { Steps } from "@/components/ui/steps";
import { MockupForm } from "@/components/forms/mockup-form";
import { FaqSection } from "@/components/home/faq-section";
import { contact } from "@/config/site";
import { formatPrice, offerById } from "@/config/offers";
import { pageMetadata } from "@/lib/seo";
import type { QA } from "@/content/faq";
import { metiers } from "@/content/metiers";
import { mockupSteps } from "@/content/mockup-steps";

export const metadata: Metadata = pageMetadata({
  title: "Maquette gratuite de votre site internet",
  description:
    "Découvrez gratuitement une première maquette de votre futur site internet, adaptée à votre entreprise. Agence web du Doubs.",
  path: "/maquette-gratuite",
});

const site = offerById("site").billing[0];
const [packSite, packSocial] = offerById("pack").billing;

const faq: QA[] = [
  {
    q: "La maquette est-elle vraiment gratuite ?",
    a: "Oui. La première maquette visuelle est offerte. Il s’agit d’une proposition pour vous aider à imaginer votre futur site, et non de la création gratuite d’un site complet.",
  },
  {
    q: "La maquette est-elle générée automatiquement ?",
    a: "Non. Elle est préparée par nos soins à partir des informations que vous nous transmettez sur votre entreprise et votre activité, puis nous vous la présentons.",
  },
  {
    q: "Quelles informations dois-je fournir ?",
    a: "Le nom de votre entreprise, votre secteur d’activité et une description de ce que vous faites. L’adresse de votre site actuel, votre logo ou vos couleurs sont utiles, mais facultatifs.",
  },
  {
    q: "Que se passe-t-il si la maquette me plaît ?",
    a: `Nous échangeons sur la création de votre site. Pour information, la création d’un site internet est proposée à ${formatPrice(site.amount)} en paiement unique (hors nom de domaine, hébergement et frais externes), ou dans le WEBPRO PACK avec la gestion des réseaux sociaux.`,
  },
];

const about = [
  {
    t: "Ce que c’est",
    d: "Une première proposition visuelle, conçue pour votre entreprise et votre activité, pour vous aider à imaginer votre futur site.",
  },
  {
    t: "Ce que ce n’est pas",
    d: "Ni la création gratuite d’un site complet, ni un modèle généré automatiquement : chaque maquette est préparée par nos soins.",
  },
  {
    t: "Pour qui",
    d: "Les entreprises, artisans, commerçants et indépendants de tout le Doubs et d’ailleurs, quel que soit leur secteur d’activité.",
  },
];

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "Maquette gratuite", path: "/maquette-gratuite" }]}
        compactTitle
        title={[
          { text: "Découvrez", br: "sm:max-lg:hidden xl:hidden" },
          { text: "gratuitement", br: "" },
          { text: "une première", br: "sm:max-lg:hidden xl:hidden" },
          { text: "maquette", br: "hidden sm:max-lg:inline xl:inline" },
          { text: "de votre", br: "sm:max-lg:hidden xl:hidden" },
          { text: "futur", br: "hidden xl:inline" },
          "site internet.",
        ]}
        lead={
          <p>
            Vous souhaitez savoir à quoi pourrait ressembler votre futur site internet ? WEBPRO&nbsp;AGENCY vous propose de découvrir
            gratuitement une première maquette visuelle adaptée à votre entreprise et à votre activité.
          </p>
        }
        mainClassName="lg:col-span-6 lg:pr-6 xl:pr-8"
        asideClassName="lg:col-span-6 lg:col-start-7"
        aside={
          <section
            id="formulaire"
            aria-labelledby="mk-form-title"
            className="sheet -mx-[var(--gutter)] scroll-mt-24 px-[var(--gutter)] py-10 sm:mx-0 sm:p-10 xl:p-12"
          >
            <h2 id="mk-form-title" className="text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] leading-[1.1] font-bold tracking-[-0.04em]">
              Parlez-nous de&nbsp;votre entreprise.
            </h2>
            <p className="mt-2 mb-8 text-mist">Plus vous nous en dites, plus la maquette vous ressemblera.</p>
            <MockupForm sectors={metiers.map(({ id, sector }) => ({ id, sector }))} />
          </section>
        }
        below={
          <div className="lg:mt-4">
            <h2 className="text-[1.35rem] leading-tight font-bold tracking-[-0.03em] text-paper">Comment ça se passe</h2>
            <Steps items={mockupSteps} className="mt-5" />
            <dl className="mt-10 space-y-6">
              {about.map((it) => (
                <div key={it.t}>
                  <dt className="font-semibold text-paper">{it.t}</dt>
                  <dd className="mt-1 measure-56 text-[0.95rem] leading-relaxed text-mist">{it.d}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-10 border-t border-line-strong pt-6 text-mist">
              Une question avant de remplir le formulaire ?
              <a
                href={`tel:${contact.phoneE164}`}
                className="mt-1 block w-fit py-1 text-[1.6rem] leading-tight font-bold tracking-[-0.04em] text-paper tabular-nums transition-colors hover:text-glow"
              >
                {contact.phoneDisplay}
              </a>
            </p>
          </div>
        }
      />

      <section aria-labelledby="mk-next" className="border-t border-line py-16 md:py-24">
        <div className="shell grid-12 items-end gap-y-8">
          <div className="col-span-4 md:col-span-12 lg:col-span-7">
            <h2 id="mk-next" className="t-h3 text-paper">
              Et si la maquette vous plaît ?
            </h2>
            <p className="t-lead mt-4 measure-54 text-mist">
              Nous créons votre site : <span className="text-paper">{formatPrice(site.amount)} en paiement unique</span>, ou{" "}
              {formatPrice(packSite.amount)} dans le WEBPRO&nbsp;PACK, avec la gestion de vos réseaux sociaux à{" "}
              {formatPrice(packSocial.amount)} par mois.
            </p>
          </div>
          <p className="col-span-4 flex flex-col items-start gap-3 md:col-span-12 lg:col-span-4 lg:col-start-9">
            <ArrowLink href="/creation-site-web">Voir ce que comprend un site</ArrowLink>
            <ArrowLink href="/tarifs">Comparer les tarifs</ArrowLink>
          </p>
        </div>
      </section>

      <FaqSection items={faq} title="Maquette gratuite : vos questions." />
    </>
  );
}
