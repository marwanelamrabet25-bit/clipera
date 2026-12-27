import { Fragment, type ReactNode } from "react";
import { accueil, SEO } from "@/content/accueil";
import { EXPERIENCE, ORDRE, type Section, type Variante } from "@/content/experience";
import { donneesAccueil } from "@/lib/seo";
import { Donnees } from "./donnees";
import { SectionAvis, SectionChangement, SectionConfiance, SectionDemonstration, SectionFaq, SectionFinale, SectionHero, SectionJournee, SectionProbleme, SectionTarifs, SectionVente } from "./sections";
import { VersionVue } from "./vue";

/** La page d'accueil. Pendant un test A/B, une version peut changer le premier écran, l'écran de départ de la démonstration ou l'ordre des sections : voir src/content/experience.ts. */
export function Accueil({ version = EXPERIENCE.variantes[0] }: { version?: Variante }) {
  const hero = { ...accueil.hero, ...version.hero };
  const sections: Record<Section, ReactNode> = { probleme: <SectionProbleme />, changement: <SectionChangement />, vente: <SectionVente />, demonstration: <SectionDemonstration premier={version.demonstration} bouton={hero.bouton} />, journee: <SectionJournee />, tarifs: <SectionTarifs />, confiance: <SectionConfiance />, avis: <SectionAvis />, faq: <SectionFaq /> };
  return (
    <><Donnees valeur={donneesAccueil(SEO.description, accueil.faq.questions)} /><VersionVue id={EXPERIENCE.active ? version.id : null} />
      <SectionHero textes={hero} />{(version.ordre ?? ORDRE).map((s) => <Fragment key={s}>{sections[s]}</Fragment>)}<SectionFinale /></>
  );
}
