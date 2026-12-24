import { ArrowLink } from "@/components/ui/button";
import { care } from "@/config/offers";
import { PricingFootnote } from "./offer-cards";
import { PricingTable } from "./pricing-table";

/** Section « Tarifs » de l'accueil. Tous les montants viennent de src/config/offers.ts. */
export function PricingSection() {
  return (
    <section id="tarifs" aria-labelledby="tarifs-title" className="py-20 md:py-32">
      <div className="shell">
        <div className="grid-12 items-end gap-y-6">
          <h2 id="tarifs-title" className="t-h2 col-span-4 text-paper md:col-span-12 lg:col-span-6">
            Des tarifs clairs, affichés d’avance.
          </h2>
          <p className="col-span-4 measure-46 text-mist md:col-span-12 lg:col-span-5 lg:col-start-8 lg:pb-2">
            Le site se paie une seule fois, les réseaux sociaux se paient chaque mois. Les deux montants restent toujours séparés.
          </p>
        </div>
        <PricingTable className="mt-12 md:mt-16" />
        {/* La seconde colonne reprend l'alignement de la colonne WEBPRO PACK du tableau. */}
        <div className="mt-8 grid gap-y-8 lg:grid-cols-[70%_30%]">
          <PricingFootnote />
          <div className="flex flex-col items-start gap-3 lg:pl-9">
            <ArrowLink href="/tarifs">Voir le détail des tarifs</ArrowLink>
            {care.status === "on-request" && (
              <ArrowLink href="/contact?offre=care" tone="quiet">
                Maintenance facultative — sur demande
              </ArrowLink>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
