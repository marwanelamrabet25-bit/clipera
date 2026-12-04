import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { ButtonLink, ArrowLink } from "@/components/ui/button";
import { SectionLabel } from "@/components/ui/section-label";
import { MockupForm } from "@/components/forms/mockup-form";
import { mockupSteps } from "@/components/offers/mockup-offer";
import { FaqSection } from "@/components/home/faq-section";
import { contact } from "@/config/site";
import { formatPrice, offerById } from "@/config/offers";
import { pageMetadata } from "@/lib/seo";
import type { QA } from "@/content/faq";

export const metadata: Metadata = pageMetadata({
  title: "Maquette gratuite de votre site internet",
  description:
    "Découvrez gratuitement une première maquette visuelle de votre futur site internet, adaptée à votre entreprise. WEBPRO AGENCY, agence web dans le Doubs.",
  path: "/maquette-gratuite",
});

const faq: QA[] = [
  {
    q: "La maquette est-elle vraiment gratuite ?",
    a: "Oui. La première maquette visuelle est offerte. Il s'agit d'une proposition pour vous aider à imaginer votre futur site, et non de la création gratuite d'un site complet.",
  },
  {
    q: "La maquette est-elle générée automatiquement ?",
    a: "Non. Elle est préparée par nos soins à partir des informations que vous nous transmettez sur votre entreprise et votre activité, puis nous vous la présentons.",
  },
  {
    q: "Quelles informations dois-je fournir ?",
    a: "Le nom de votre entreprise, votre secteur d'activité et une description de ce que vous faites. L'adresse de votre site actuel, votre logo ou vos couleurs sont utiles, mais facultatifs.",
  },
  {
    q: "Que se passe-t-il si la maquette me plaît ?",
    a: `Nous échangeons sur la création de votre site. Pour information, la création d'un site internet est proposée à ${formatPrice(offerById("site").billing[0].amount)} en paiement unique (hors nom de domaine, hébergement et frais externes), ou dans le WEBPRO PACK avec la gestion des réseaux sociaux.`,
  },
];

export default function Page() {
  const site = offerById("site").billing[0];
  const [packSite, packSocial] = offerById("pack").billing;
  return (
    <>
      <PageHero
        crumbs={[{ name: "Maquette gratuite", path: "/maquette-gratuite" }]}
        eyebrow="Offert · Première maquette"
        title={[
          "Découvrez gratuitement une première maquette",
          { text: "de votre futur site internet.", className: "text-slate" },
        ]}
        lead={
          <p>
            Vous souhaitez savoir à quoi pourrait ressembler votre futur site internet ? WEBPRO AGENCY vous propose de découvrir
            gratuitement une première maquette visuelle adaptée à votre entreprise et à votre activité.
          </p>
        }
        actions={
          <>
            <ButtonLink href="#formulaire">Demander ma maquette gratuite</ButtonLink>
            <ButtonLink href="/tarifs" variant="outline">
              Voir les tarifs
            </ButtonLink>
          </>
        }
      />

      <section
        id="formulaire"
        aria-labelledby="mk-form-title"
        className="scroll-mt-24 border-t border-line bg-ink-2/40 py-20 md:py-28"
      >
        <div className="shell grid-12 gap-y-12">
          <div className="col-span-4 md:col-span-12 lg:col-span-4 lg:row-start-1">
            <SectionLabel index="01">Votre demande</SectionLabel>
            <h2 id="mk-form-title" className="t-h2 mt-6 max-w-[12ch] text-paper">
              Parlez-nous de <span className="text-slate">votre entreprise.</span>
            </h2>
            <p className="mt-6 max-w-[38ch] text-mist">Plus vous nous en dites, plus la maquette vous ressemblera.</p>
          </div>

          <div className="col-span-4 md:col-span-12 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
            <MockupForm />
          </div>

          <div className="col-span-4 md:col-span-12 lg:col-span-4 lg:row-start-2">
            <p className="t-label text-slate">Comment ça se passe</p>
            <ol className="mt-5 border-t border-line">
              {mockupSteps.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[2.25rem_1fr] border-b border-line py-4">
                  <span className="font-mono text-sm text-electric">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-base leading-snug font-semibold text-paper">{s.t}</h3>
                    <p className="mt-1 text-[0.95rem] text-mist">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <dl className="mt-8 space-y-5 text-[0.95rem]">
              <div>
                <dt className="t-label text-electric">Ce que c&apos;est</dt>
                <dd className="mt-2 text-paper">
                  Une première proposition visuelle, conçue pour votre entreprise et votre activité, pour vous aider à imaginer
                  votre futur site.
                </dd>
              </div>
              <div>
                <dt className="t-label text-slate">Ce que ce n&apos;est pas</dt>
                <dd className="mt-2 text-mist">
                  Ni la création gratuite d&apos;un site complet, ni un modèle généré automatiquement : chaque maquette est
                  préparée par nos soins.
                </dd>
              </div>
              <div>
                <dt className="t-label text-slate">Pour qui</dt>
                <dd className="mt-2 text-mist">
                  Les entreprises, artisans, commerçants et indépendants de Pierrefontaine-les-Varans, du Haut-Doubs et de tout le
                  Doubs, quel que soit leur secteur d&apos;activité.
                </dd>
              </div>
            </dl>
            <p className="mt-8 text-mist">Une question avant de remplir le formulaire ?</p>
            <p className="mt-1">
              <a
                href={`tel:${contact.phoneE164}`}
                className="inline-block py-1 text-[1.3rem] font-bold tracking-[-0.02em] text-paper hover:text-glow"
              >
                {contact.phoneDisplay}
              </a>
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Et ensuite" className="border-t border-line py-20">
        <div className="shell flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="t-label text-slate">Et ensuite ?</p>
            <p className="mt-4 max-w-[52ch] text-[1.25rem] leading-snug text-paper">
              Si la maquette vous plaît : création du site à {formatPrice(site.amount)} en paiement unique, ou WEBPRO PACK (site à{" "}
              {formatPrice(packSite.amount)} en paiement unique, puis réseaux sociaux à {formatPrice(packSocial.amount)}/mois).
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
            <ArrowLink href="/creation-site-web">La création de sites internet</ArrowLink>
            <ArrowLink href="/tarifs">Détail des tarifs</ArrowLink>
          </div>
        </div>
      </section>

      <FaqSection items={faq} index="03" title="Maquette gratuite :" titleMuted="vos questions." />
    </>
  );
}
