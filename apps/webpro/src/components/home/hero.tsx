import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { Words } from "@/components/ui/words";
import { ButtonLink } from "@/components/ui/button";
import { OrbitUnderline } from "@/components/visuals/orbit";
import { MetierPicker } from "@/components/metiers/metier-picker";
import { LivePlan } from "@/components/metiers/live-plan";
import { DemoLink } from "@/components/metiers/demo-link";
import { contact, serviceArea } from "@/config/site";
import { primaryCta } from "@/config/navigation";
import { formatPrice, offerById } from "@/config/offers";

/** Les offres dès le premier écran : montants lus dans src/config/offers.ts. */
function offerLinks() {
  const site = offerById("site").billing[0];
  const social = offerById("social").billing[0];
  const [packSite, packSocial] = offerById("pack").billing;
  return [
    { href: "/creation-site-web", label: "Site internet", price: formatPrice(site.amount), note: "paiement unique" },
    { href: "/gestion-reseaux-sociaux", label: "Réseaux sociaux", price: formatPrice(social.amount), note: "par mois" },
    { href: "/tarifs", label: "WEBPRO PACK", price: formatPrice(packSite.amount), note: `puis ${formatPrice(packSocial.amount)} par mois` },
    { href: "/maquette-gratuite", label: "Première maquette", price: "Gratuite", note: "avant de vous décider" },
  ];
}

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative pt-[calc(var(--header-h)+2rem)] lg:pt-[calc(var(--header-h)+3.25rem)]">
      <div className="shell grid-12 gap-y-14">
        <div className="col-span-4 flex flex-col md:col-span-12 lg:col-span-6 lg:pt-2.5">
          <Words
            as="h1"
            id="hero-title"
            delay={120}
            before={
              <span className="mb-6 block text-[0.95rem] leading-normal font-semibold tracking-normal text-mist">
                Agence web dans le Doubs (25)
              </span>
            }
            className="text-[clamp(2.2rem,11.2vw,3.2rem)] leading-[1] font-bold tracking-[-0.05em] text-paper sm:text-[clamp(3.2rem,8.4vw,4.5rem)] lg:text-[clamp(3rem,4.75vw,4.45rem)]"
            parts={[
              { text: "Votre entreprise", br: "" },
              { text: "mérite une", br: "sm:hidden" },
              { text: "présence", br: "hidden sm:inline" },
              { text: "en ligne", br: "sm:hidden" },
              {
                text: "à sa hauteur.",
                className: "text-electric",
                decoration: <OrbitUnderline className="-bottom-[0.2em] left-0 h-[0.3em] w-[96%]" />,
              },
            ]}
          />

          <p className="enter t-lead mt-9 measure-30 text-mist sm:measure-42" style={{ "--d": 320 } as CSSProperties}>
            Nous accompagnons les professionnels dans la création de leur site internet, leur communication digitale et la mise en
            valeur de leur activité.
          </p>

          <div className="enter mt-9 flex flex-col gap-x-8 gap-y-5 sm:flex-row sm:flex-wrap sm:items-center" style={{ "--d": 400 } as CSSProperties}>
            <ButtonLink href={primaryCta.href}>{primaryCta.longLabel}</ButtonLink>
            <p className="text-mist">
              ou appelez le{" "}
              <a href={`tel:${contact.phoneE164}`} className="link-inline font-semibold whitespace-nowrap">
                {contact.phoneDisplay}
              </a>
            </p>
          </div>

          <p className="enter mt-9 text-sm text-mist lg:mt-auto lg:pt-9" style={{ "--d": 460 } as CSSProperties}>
            {serviceArea.summary}
          </p>
        </div>

        <figure className="enter-soft col-span-4 md:col-span-12 lg:col-span-6 xl:pl-6">
          <MetierPicker />
          {/* La forme suit la place disponible, comme le plan : page de téléphone sous 28rem, page d’ordinateur au-dessus. */}
          <div className="@container mt-5">
            <div className="aspect-[1/1.86] @min-[23.5rem]:aspect-[1/1.8] @min-[28rem]:aspect-[1/0.88]">
              <LivePlan announce />
            </div>
          </div>
          <figcaption className="mt-4 text-sm text-balance text-mist">
            Exemple de plan : votre nom, vos photos et vos textes y prendront leur place.
          </figcaption>
          <DemoLink className="mt-3" />
        </figure>
      </div>

      <nav aria-label="Nos offres" className="shell mt-16 lg:mt-14">
        <ul className="grid border-t border-line sm:grid-cols-2 xl:grid-cols-4">
          {offerLinks().map((l) => (
            <li
              key={l.href}
              className="border-b border-line sm:odd:border-r sm:even:pl-6 sm:odd:pr-6 xl:border-r xl:border-b-0 xl:px-6 xl:first:pl-0 xl:last:border-r-0 xl:last:pr-0"
            >
              <Link
                href={l.href}
                className="group grid h-full grid-cols-[1fr_auto_1rem] items-center gap-x-4 py-4 sm:grid-cols-[1fr_1rem] sm:content-start sm:py-6"
              >
                <span className="text-[1rem] font-semibold text-paper sm:text-[0.95rem] sm:text-mist sm:transition-colors sm:group-hover:text-paper">
                  {l.label}
                </span>
                <span className="text-right text-[1.35rem] leading-none font-bold tracking-[-0.04em] text-paper tabular-nums sm:order-1 sm:col-span-2 sm:mt-3 sm:text-left sm:text-[1.75rem]">
                  {l.price}
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-4 text-mist transition-[translate,color] duration-300 group-hover:translate-x-1 group-hover:text-electric"
                />
                <span className="col-span-3 mt-0.5 text-sm text-mist sm:order-2 sm:col-span-2 sm:mt-2">{l.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
