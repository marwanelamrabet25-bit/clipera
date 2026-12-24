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
  title: "WEBPRO AGENCY · Agence web dans le Doubs (25)",
  absoluteTitle: true,
  description:
    "WEBPRO AGENCY, agence web à Pierrefontaine-les-Varans : sites internet, réseaux sociaux, maquette gratuite.",
  path: "/",
  defaultImage: true,
});

/**
 * Accueil : qui, pour qui, combien (héros) → quoi (deux prestations) → essayer (maquette, fond blanc)
 * → combien (tableau des tarifs) → où et avec qui (carte du Doubs) → comment (méthode) → questions → contact (fond bleu).
 */
export default function Home() {
  return (
    <>
      <Hero />
      <Expertises />
      <MockupOffer />
      <PricingSection />
      <Local />
      <MethodCompact />
      {/* Questions déjà balisées sur les pages dédiées : une question ne doit porter ses données structurées qu'une fois. */}
      <FaqSection items={homeFaq} structured={false} />
      <ClosingCta />
      <JsonLd data={offerCatalogJsonLd()} />
    </>
  );
}
