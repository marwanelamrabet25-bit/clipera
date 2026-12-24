import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { ArrowLink } from "@/components/ui/button";
import { CareOption, OfferDetails, PricingFootnote } from "@/components/offers/offer-cards";
import { PricingTable } from "@/components/offers/pricing-table";
import { FaqSection } from "@/components/home/faq-section";
import { KeepWords } from "@/components/ui/typo";
import { ClosingCta } from "@/components/ui/closing-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { care, externalCosts, formatPrice, offerById, packMonthlySaving } from "@/config/offers";
import { primaryCta } from "@/config/navigation";
import { offerCatalogJsonLd, pageMetadata } from "@/lib/seo";
import type { QA } from "@/content/faq";

export const metadata: Metadata = pageMetadata({
  title: "Tarifs : site internet et réseaux sociaux",
  description: `Site internet à ${formatPrice(offerById("site").billing[0].amount)} en paiement unique, réseaux sociaux à ${formatPrice(offerById("social").billing[0].amount)} par mois, WEBPRO PACK : des tarifs clairs pour les entreprises du Doubs.`,
  path: "/tarifs",
});

const externalDetails: Record<(typeof externalCosts)[number], string> = {
  "Nom de domaine": "L’adresse de votre site (ex. votre-entreprise.fr), enregistrée à votre nom auprès d’un registraire.",
  Hébergement: "Le service qui rend votre site accessible en ligne. Plusieurs solutions existent selon les besoins.",
  "Licences éventuelles":
    "Certaines polices, photos ou outils peuvent nécessiter une licence payante. Nous vous prévenons avant.",
  "Frais externes": "Tout autre service tiers éventuel (outil spécifique, prestataire externe), toujours précisé à l’avance.",
};

export default function Page() {
  const site = offerById("site").billing[0];
  const social = offerById("social").billing[0];
  const [packSite, packSocial] = offerById("pack").billing;
  const faq: QA[] = [
    {
      q: "Y a-t-il un abonnement obligatoire pour le site internet ?",
      a: `Non. La création du site internet est un paiement unique de ${formatPrice(site.amount)}. Le nom de domaine, l’hébergement, les licences éventuelles et les frais externes sont distincts et vous sont précisés avant la mise en ligne.`,
    },
    {
      q: "Le WEBPRO PACK se paie-t-il en une seule fois ?",
      a: `Non, il comprend deux paiements distincts : ${formatPrice(packSite.amount)} une seule fois pour la création du site, puis ${formatPrice(packSocial.amount)} par mois pour la gestion des réseaux sociaux, soit ${formatPrice(packMonthlySaving())} de moins chaque mois que l’offre réseaux sociaux seule (${formatPrice(social.amount)} par mois).`,
    },
    {
      q: "Combien de publications et de vidéos sont comprises ?",
      a: "Le nombre de publications, de vidéos et les réseaux concernés sont définis avec vous selon la formule choisie, avant le démarrage. Tout est écrit dans la proposition.",
    },
    {
      q: "Quelle est la durée d’engagement ?",
      a: "Les conditions de la gestion des réseaux sociaux (durée, résiliation) vous sont précisées dans la proposition commerciale, avant toute signature.",
    },
    {
      q: "La maintenance est-elle obligatoire ?",
      a:
        care.status === "published"
          ? `Non. ${care.name} est une option facultative à ${formatPrice(care.monthly)} par mois.`
          : `Non. Une option de maintenance facultative (${care.name}) peut être proposée sur demande ; elle n’est jamais obligatoire.`,
    },
  ];

  return (
    <>
      <PageHero
        crumbs={[{ name: "Tarifs", path: "/tarifs" }]}
        eyebrow="Tarifs des sites internet et des réseaux sociaux"
        title={["Des tarifs clairs, sans surprise."]}
        lead={
          <p>
            Un site internet en paiement unique, une gestion des réseaux sociaux au mois, ou les deux réunis dans le WEBPRO&nbsp;PACK.
            Chaque montant est affiché tel qu’il sera facturé.
          </p>
        }
        className="!pb-10 md:!pb-14"
      />

      <section aria-label="Offres" className="shell pb-20 md:pb-28">
        <PricingTable />
        {/* La seconde colonne reprend l'alignement de la colonne WEBPRO PACK du tableau (30 %, marge intérieure de 36 px). */}
        <div className="mt-8 grid gap-y-7 lg:grid-cols-[70%_30%] lg:items-start">
          <PricingFootnote />
          <p className="measure-34 lg:pl-9">
            <span className="block text-mist">Vous hésitez encore ? La première maquette est gratuite.</span>
            <ArrowLink href={primaryCta.href} className="mt-1">
              {primaryCta.longLabel}
            </ArrowLink>
          </p>
        </div>
      </section>

      <OfferDetails />

      <section aria-labelledby="tf-external" className="py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-10">
            <div className="col-span-4 md:col-span-12 lg:col-span-5">
              <h2 id="tf-external" className="t-h2 measure-13 text-paper">
                Ce qui est facturé à part.
              </h2>
              <p className="t-lead mt-7 measure-42 text-mist">
                Ces frais ne dépendent pas de nous. Ils sont distincts de nos prestations et toujours précisés avant la mise en
                ligne.
              </p>
            </div>
            <dl className="col-span-4 border-t border-line-strong md:col-span-12 lg:col-span-6 lg:col-start-7">
              {externalCosts.map((c) => (
                <div key={c} className="grid gap-x-8 gap-y-1 border-b border-line-strong py-5 sm:grid-cols-[13rem_1fr] md:py-6">
                  <dt className="text-[1.15rem] leading-snug font-semibold tracking-[-0.02em] text-paper">{c}</dt>
                  <dd className="text-mist">
                    <KeepWords text={externalDetails[c]} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <CareOption className="mt-16 md:mt-24" />
        </div>
      </section>

      <FaqSection items={faq} title="Tarifs : vos questions." />
      <ClosingCta
        title="Une question sur nos offres ?"
        text="Écrivez-nous ou appelez-nous : nous vous aidons à choisir la formule adaptée à votre activité."
      />
      <JsonLd data={offerCatalogJsonLd()} />
    </>
  );
}
