import { Check } from "lucide-react";
import { ArrowLink } from "@/components/ui/button";
import { Group, ServiceTitle } from "@/components/ui/typo";
import { care, formatPrice, offerById, packMonthlySaving, vatNote, type Offer } from "@/config/offers";
import { cn } from "@/lib/cn";

/** Contenu d'une offre : ce qui est compris, ligne par ligne, puis ce qui reste à préciser. */
function OfferContents({ offer }: { offer: Offer }) {
  return (
    <section aria-labelledby={`contenu-${offer.id}`} className="flex flex-col">
      <h3
        id={`contenu-${offer.id}`}
        className="text-[clamp(1.5rem,1.2rem+1.2vw,2.15rem)] leading-[1.08] font-bold tracking-[-0.04em] text-ink"
      >
        <ServiceTitle text={offer.name} />
      </h3>
      <p className="mt-3 measure-46 text-ink/75">{offer.description}</p>
      <ul className="mt-7 border-t border-ink/20 text-balance">
        {offer.includes.map((it) => (
          <li key={it} className="border-b border-ink/20 py-3 leading-snug font-medium text-ink">
            {it}
          </li>
        ))}
      </ul>
      {[...offer.notIncluded, ...offer.conditions].map((n) => (
        <p key={n} className="mt-5 measure-60 text-sm leading-relaxed text-ink/70">
          {n}
        </p>
      ))}
    </section>
  );
}

/** Page Tarifs : le contenu détaillé des deux prestations, puis le pack qui les réunit. */
export function OfferDetails() {
  const singles = [offerById("site"), offerById("social")].filter((o) => o.visible);
  const pack = offerById("pack");
  const [packSite, packSocial] = pack.billing;
  return (
    <section aria-labelledby="offres-contenu" className="tone-light py-20 md:py-28">
      <div className="shell">
        <h2 id="offres-contenu" className="t-h2 measure-16 text-ink">
          Ce que comprend chaque prestation.
        </h2>
        <div className="mt-12 grid gap-x-12 gap-y-16 md:mt-16 md:grid-cols-2 lg:gap-x-20">
          {singles.map((o) => (
            <OfferContents key={o.id} offer={o} />
          ))}
        </div>
        {pack.visible && (
          <div className="mt-14 border-t-2 border-electric pt-7 md:mt-20 md:grid md:grid-cols-2 md:gap-x-12 lg:gap-x-20">
            <h3 className="text-[clamp(1.5rem,1.2rem+1.2vw,2.15rem)] leading-[1.08] font-bold tracking-[-0.04em] text-ink">
              {pack.name}
              <span className="block font-medium text-ink/70">les deux ensemble</span>
            </h3>
            <div className="mt-5 measure-52 md:mt-1">
              <p className="t-lead text-ink">
                Tout ce qui précède, en deux paiements distincts : {formatPrice(packSite.amount)} une seule fois pour le site, puis{" "}
                {formatPrice(packSocial.amount)} par mois pour les réseaux sociaux.
              </p>
              <p className="mt-3 text-ink/75">
                Soit {formatPrice(packMonthlySaving())} de moins chaque mois que la gestion des réseaux sociaux seule.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Option de maintenance WEBPRO CARE : facultative ; « sur demande » tant que ses conditions ne sont pas validées. */
export function CareOption({ className }: { className?: string }) {
  if (care.status === "hidden") return null;
  const published = care.status === "published";
  return (
    <aside aria-labelledby="care-title" className={cn("grid-12 gap-y-6 bg-night p-6 md:p-10", className)}>
      <div className="col-span-4 md:col-span-7">
        <h3 id="care-title" className="text-[clamp(1.35rem,1.15rem+0.8vw,1.8rem)] leading-tight font-bold tracking-[-0.035em] text-paper">
          {published ? (
            care.name
          ) : (
            <>
              <Group>Maintenance facultative,</Group> <Group>sur demande</Group>
            </>
          )}
        </h3>
        <p className="mt-3 measure-58 text-mist">
          {published
            ? care.description
            : `Une option de maintenance (${care.name.replace(" ", "\u00a0")}) peut compléter votre site. Elle n’est jamais obligatoire ; ses conditions vous sont précisées sur demande.`}
        </p>
        {published && (
          <ul className="mt-5 grid gap-x-6 gap-y-1.5 text-[0.95rem] text-paper sm:grid-cols-2">
            {care.includes.map((it) => (
              <li key={it} className="flex gap-2.5">
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-electric" />
                {it}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="col-span-4 md:col-span-4 md:col-start-9">
        {published && (
          <p className="mb-4">
            <span className="text-[2rem] font-bold tracking-[-0.04em] text-paper">{formatPrice(care.monthly)}</span>
            <span className="ml-2 text-mist">par mois</span>
          </p>
        )}
        <p className="text-sm leading-relaxed text-mist">{care.notIncluded}</p>
        <p className="mt-4">
          <ArrowLink href="/contact?offre=care">{published ? "Ajouter cette option" : "Se renseigner"}</ArrowLink>
        </p>
      </div>
    </aside>
  );
}

/** Mention fiscale (si renseignée) et rappel des frais externes. */
export function PricingFootnote() {
  return (
    <p className="measure-78 text-sm leading-relaxed text-mist">
      {vatNote ? `${vatNote}. ` : ""}Les montants « par mois » sont facturés chaque mois ; les paiements uniques ne sont facturés
      qu’une fois. Les frais externes (nom de domaine, hébergement, licences éventuelles) sont distincts et précisés avant la
      mise en ligne.
    </p>
  );
}
