import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { Expertises } from "@/components/home/expertises";
import { MethodCompact } from "@/components/home/method-compact";
import { Local } from "@/components/home/local";
import { FaqSection } from "@/components/home/faq-section";
import { MockupOffer } from "@/components/offers/mockup-offer";
import { PricingSection } from "@/components/offers/pricing-section";
import { ClosingCta } from "@/components/ui/closing-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { homeFaq } from "@/content/faq";
import { offerCatalogJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Agence web Doubs · WEBPRO AGENCY, Pierrefontaine-les-Varans",
  absoluteTitle: true,
  description:
    "Agence digitale à Pierrefontaine-les-Varans : création de sites internet et gestion des réseaux sociaux pour les professionnels du Doubs. Maquette gratuite.",
  path: "/",
  defaultImage: true,
});

/**
 * Accueil : qui (héros + offres chiffrées) → quoi (2 expertises) → essayer sans risque (maquette, fond blanc)
 * → combien (tarifs) → où et avec qui (ancrage local) → comment (méthode) → questions → contact.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <Expertises index="01" />
      <MockupOffer index="02" />
      <PricingSection index="03" />
      <Local index="04" />
      <MethodCompact index="05" />
      <FaqSection items={homeFaq} index="06" />
      <ClosingCta orbit />
      <JsonLd data={offerCatalogJsonLd()} />
    </>
  );
}
