import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { formatPrice, offerById, type BillingLine, type Offer } from "@/config/offers";
import { cn } from "@/lib/cn";

const contactHref = (o: Offer) => `/contact?offre=${encodeURIComponent(o.id)}`;

const period = (l: BillingLine) => (l.period === "once" ? "paiement unique" : "par mois");

function Price({ line, className }: { line: BillingLine; className?: string }) {
  return (
    <span className={cn("block", className)}>
      <span className="block text-[clamp(1.75rem,1.1rem+2.4vw,3.25rem)] leading-none font-bold tracking-[-0.05em] whitespace-nowrap text-paper tabular-nums">
        {formatPrice(line.amount)}
      </span>
      <span className="mt-2 block text-[0.95rem] text-mist">{period(line)}</span>
    </span>
  );
}

/**
 * Les trois offres dans un seul tableau : chaque prestation à l'unité, puis dans le WEBPRO PACK.
 * Un paiement unique et un paiement mensuel ne sont jamais additionnés ni confondus.
 * Tous les montants viennent de src/config/offers.ts. Les rôles ARIA conservent le tableau sur téléphone,
 * où chaque ligne se replie (l'intitulé au-dessus, les deux prix côte à côte).
 */
export function PricingTable({ className }: { className?: string }) {
  const pack = offerById("pack");
  const [packSite, packSocial] = pack.billing;
  const rows = [
    {
      offer: offerById("site"),
      name: "Création du site internet",
      detail:
        "Site vitrine au design personnalisé, adapté au téléphone, avec formulaire de contact, optimisation SEO de base et mise en ligne selon les conditions convenues.",
      packLine: packSite,
      cta: "Choisir le site seul",
    },
    {
      offer: offerById("social"),
      name: "Gestion des réseaux sociaux",
      detail:
        "Publications, visuels, montage vidéo, Reels, contenus courts et accompagnement éditorial, selon la formule choisie.",
      packLine: packSocial,
      cta: "Choisir les réseaux seuls",
    },
  ].filter((r) => r.offer.visible);

  const packCell = "bg-night px-4 sm:px-6 lg:px-9";
  return (
    <table role="table" className={cn("block w-full text-left lg:table lg:border-collapse", className)}>
      <caption className="sr-only">Tarifs des prestations, à l’unité et dans le WEBPRO PACK</caption>
      <thead role="rowgroup" className="block lg:table-header-group">
        <tr role="row" className="grid grid-cols-2 lg:table-row">
          <td className="hidden lg:table-cell lg:w-[44%]" />
          <th role="columnheader" scope="col" className="self-end pb-4 text-[1.05rem] font-semibold text-paper lg:w-[26%] lg:pb-6 lg:align-bottom">
            À l’unité
          </th>
          {pack.visible && (
            <th
              role="columnheader"
              scope="col"
              className={cn(packCell, "border-t-2 border-electric pt-5 pb-4 text-[1.05rem] font-semibold text-paper lg:pt-7 lg:pb-6")}
            >
              {pack.name}
              <span className="block text-[0.95rem] font-normal text-mist">les deux ensemble</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block lg:table-row-group">
        {rows.map((r) => (
          <tr key={r.offer.id} role="row" className="grid grid-cols-2 border-t border-line-strong lg:table-row">
            <th role="rowheader" scope="row" className="col-span-2 pt-7 pb-6 font-normal lg:py-10 lg:pr-12 lg:align-top">
              <span className="block text-[clamp(1.3rem,1.1rem+0.8vw,1.75rem)] leading-[1.1] font-bold tracking-[-0.035em] text-paper">
                {r.name}
              </span>
              <span className="mt-3 block measure-48 text-[0.95rem] leading-relaxed text-mist">{r.detail}</span>
            </th>
            <td role="cell" className="pt-5 pr-3 pb-7 lg:py-10 lg:align-top">
              <Price line={r.offer.billing[0]} />
              <Link
                href={contactHref(r.offer)}
                className="link-inline mt-4 inline-block py-1 text-[0.95rem] font-semibold text-balance lg:mt-6"
              >
                {r.cta}
              </Link>
            </td>
            {pack.visible && (
              <td role="cell" className={cn(packCell, "pt-5 pb-7 lg:py-10 lg:align-top")}>
                <Price line={r.packLine} />
              </td>
            )}
          </tr>
        ))}
        {pack.visible && (
          <tr role="row" className="grid grid-cols-2 lg:table-row">
            <td role="cell" colSpan={2} className="hidden lg:table-cell" />
            <td role="cell" className="col-span-2 bg-night p-4 sm:p-6 lg:px-9 lg:pt-0 lg:pb-9">
              <ButtonLink href={contactHref(pack)} className="w-full">
                Choisir le pack
              </ButtonLink>
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
