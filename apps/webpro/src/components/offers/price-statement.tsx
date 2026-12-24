import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { formatPrice, offerById, type Offer } from "@/config/offers";
import { PricingFootnote } from "./offer-cards";

/** Le prix d'une prestation, posé en grand et en toutes lettres, avec l'alternative du WEBPRO PACK. */
export function PriceStatement({
  offerId,
  title,
  cta,
  children,
}: {
  offerId: Exclude<Offer["id"], "pack">;
  title: string;
  cta: { href: string; label: string };
  /** Phrase sur le WEBPRO PACK. */
  children: ReactNode;
}) {
  const line = offerById(offerId).billing[0];
  return (
    <section id="tarifs" aria-labelledby="tarifs-title" className="border-t border-line py-20 md:py-28">
      <div className="shell grid-12 items-end gap-y-10">
        <div className="col-span-4 md:col-span-12 lg:col-span-7">
          <h2 id="tarifs-title" className="t-h3 text-paper">
            {title}
          </h2>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <span className="text-[clamp(4.5rem,2rem+11.5vw,11rem)] leading-[0.85] font-bold tracking-[-0.07em] whitespace-nowrap text-paper tabular-nums">
              {formatPrice(line.amount)}
            </span>
            <span className="t-lead text-mist">{line.period === "once" ? "en paiement unique" : "par mois"}</span>
          </p>
        </div>
        <div className="col-span-4 md:col-span-12 lg:col-span-4 lg:col-start-9">
          <div className="text-mist">{children}</div>
          <div className="mt-7 flex flex-col gap-3">
            <ButtonLink href={cta.href}>{cta.label}</ButtonLink>
            <ButtonLink href="/tarifs" variant="outline">
              Comparer les offres
            </ButtonLink>
          </div>
        </div>
        <div className="col-span-4 border-t border-line pt-6 md:col-span-12">
          <PricingFootnote />
        </div>
      </div>
    </section>
  );
}
