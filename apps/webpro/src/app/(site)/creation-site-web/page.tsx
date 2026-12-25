import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { ButtonLink, ArrowLink } from "@/components/ui/button";
import { Essentials } from "@/components/ui/essentials";
import { HonestNote } from "@/components/ui/honest-note";
import { DemoStrip, DemoTitle } from "@/components/demos/demo-strip";
import { AnnotatedPlan } from "@/components/metiers/annotated-plan";
import { SearchPreview } from "@/components/metiers/search-preview";
import { Method } from "@/components/home/method";
import { FaqSection } from "@/components/home/faq-section";
import { ClosingCta } from "@/components/ui/closing-cta";
import { Group, KeepWords } from "@/components/ui/typo";
import { PriceStatement } from "@/components/offers/price-statement";
import { JsonLd } from "@/components/seo/json-ld";
import { pageMetadata, serviceJsonLd } from "@/lib/seo";
import { formatPrice, offerById } from "@/config/offers";
import { primaryCta } from "@/config/navigation";
import { demosMention } from "@/content/demos";
import { metiers } from "@/content/metiers";
import { faqItems, priceSentences, type QA } from "@/content/faq";

const PATH = "/creation-site-web";
const sitePrice = offerById("site").billing[0].amount;
const [packSite, packSocial] = offerById("pack").billing;
const DESCRIPTION = `Création de sites vitrines pour les professionnels du Doubs : design personnalisé, adapté au mobile, SEO de base. ${formatPrice(sitePrice)}, en paiement unique.`;

export const metadata: Metadata = pageMetadata({
  title: "Création de site internet dans le Doubs",
  description: DESCRIPTION,
  path: PATH,
});

const seo = [
  "Une structure de titres claire sur chaque page",
  "Un titre et une description uniques par page",
  "Des adresses de pages lisibles",
  "Un affichage rapide, y compris sur mobile",
  "Des contenus rédigés autour de votre métier et de votre secteur",
  "Un plan du site transmis à Google (sitemap)",
];

const faq: QA[] = [
  {
    q: "Combien coûte la création d’un site internet ?",
    a: `${priceSentences.site} ${priceSentences.external}`,
  },
  {
    q: "Combien de temps faut-il pour créer un site ?",
    a: "Cela dépend surtout du nombre de pages et de la disponibilité des contenus (textes, photos). Un calendrier vous est proposé une fois le projet défini ensemble.",
  },
  {
    q: "Dois-je fournir les textes et les photos ?",
    a: "Vous connaissez votre métier mieux que personne : vos informations sont la base. Nous vous aidons à les présenter clairement, et la création de visuels fait partie de nos prestations réseaux sociaux. Nous définissons ensemble ce que chacun prépare.",
  },
  {
    q: "Le nom de domaine et l’hébergement sont-ils compris ?",
    a: "Non : ils sont distincts du prix de création. Nous vous expliquons les options possibles et les précisons avant la mise en ligne, tout comme les licences éventuelles et les frais externes.",
  },
  faqItems.replaceSite,
  {
    q: "Puis-je voir une maquette avant de me décider ?",
    a: "Oui : demandez votre maquette gratuite. Il s’agit d’une première proposition visuelle adaptée à votre entreprise, pas de la création gratuite d’un site complet.",
  },
];

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "Création de sites internet", path: PATH }]}
        title={[
          { text: "Création", br: "sm:hidden" },
          { text: "de sites internet", br: "" },
          { text: "pour les professionnels", br: "sm:max-lg:hidden" },
          "du Doubs.",
        ]}
        titleClassName="max-sm:text-[length:clamp(1.7rem,8.5vw,2.15rem)]"
        mainClassName="lg:col-span-8"
        lead={
          <p>
            Des sites vitrines clairs, rapides et soignés, qui présentent votre activité et facilitent la prise de contact. Pour
            les artisans, commerçants, indépendants et entreprises.
          </p>
        }
        actions={
          <>
            <ButtonLink href={primaryCta.href}>{primaryCta.longLabel}</ButtonLink>
            <ButtonLink href="/contact?offre=site" variant="outline">
              Demander un devis
            </ButtonLink>
          </>
        }
        aside={
          <Essentials
            items={[
              { t: "Le tarif", d: `${formatPrice(sitePrice)}, en paiement unique` },
              { t: "Avant de vous décider", d: "Une première maquette, gratuite" },
              { t: "À prévoir en plus", d: "Le nom de domaine et l’hébergement" },
              { t: "Où", d: "Tout le Doubs, et partout en France" },
            ]}
          />
        }
      />

      <section id="prestations" aria-labelledby="sw-included" className="overflow-clip border-t border-line py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-6">
            <h2 id="sw-included" className="t-h2 col-span-4 measure-18 text-paper md:col-span-12 lg:col-span-6">
              Un site vitrine complet, expliqué sur une page.
            </h2>
            <p className="t-lead col-span-4 measure-50 text-mist md:col-span-12 lg:col-span-5 lg:col-start-8">
              Avant d’appeler, vos clients regardent ce que vous faites, où vous intervenez et comment vous joindre. Votre
              site répond à ces questions en quelques secondes.
            </p>
          </div>
          <div className="mt-14 md:mt-20">
            <AnnotatedPlan />
          </div>
        </div>
      </section>

      <section id="demonstrations" aria-labelledby="sw-demos" className="border-t border-line py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-6">
            <h2 id="sw-demos" className="t-h2 col-span-4 text-paper md:col-span-12 lg:col-span-7">
              <DemoTitle />
            </h2>
            <p className="t-lead col-span-4 measure-50 text-mist md:col-span-12 lg:col-span-5 lg:col-start-8">
              Un artisan, un restaurant, un salon de coiffure. Chaque site est dessiné pour son métier, sans modèle commun :
              parcourez-les sur votre téléphone ou sur un ordinateur.
            </p>
          </div>
          <DemoStrip className="mt-12 md:mt-16" />
          <p className="mt-10 text-sm text-mist">
            <KeepWords text={demosMention} />
          </p>
        </div>
      </section>

      <section aria-labelledby="sw-metiers" className="tone-light py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-6">
            <h2 id="sw-metiers" className="t-h2 col-span-4 measure-17 text-ink md:col-span-12 lg:col-span-6">
              Chaque métier a ses questions.
            </h2>
            <p className="t-lead col-span-4 measure-50 text-ink/75 md:col-span-12 lg:col-span-5 lg:col-start-8">
              Un restaurant, une menuiserie et un institut de beauté n’ont pas besoin du même site. Voici ce que vos clients
              cherchent en premier, et donc par quoi nous commençons.
            </p>
          </div>
          <ul className="mt-12 border-t border-ink/20 md:mt-16">
            {metiers.map((m) => (
              <li
                key={m.id}
                className="grid gap-x-8 gap-y-2 border-b border-ink/20 py-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-baseline md:py-6"
              >
                <h3 className="text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-tight font-bold tracking-[-0.035em] text-ink">
                  {m.tab}
                  <span className="mt-1 block text-[0.95rem] font-normal tracking-normal text-ink/65">{m.who}</span>
                </h3>
                <p className="measure-60 text-ink/85">{m.seek}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 measure-60 text-ink/75">
            Votre activité n’est pas dans la liste ? Le principe reste le même : nous partons des questions de vos clients.
          </p>
        </div>
      </section>

      <section aria-labelledby="sw-seo" className="py-20 md:py-28">
        <div className="shell grid-12 gap-y-14">
          <div className="col-span-4 md:col-span-12 lg:col-span-5">
            <h2 id="sw-seo" className="t-h2 measure-14 text-paper">
              Pensé pour être trouvé sur Google.
            </h2>
            <p className="t-lead mt-7 measure-46 text-mist">
              Une optimisation SEO de base est comprise dans la création. Un site bien structuré, rapide et rédigé pour vos clients
              est mieux compris par les moteurs de recherche, notamment pour les recherches locales du type « menuisier{" "}
              <span className="whitespace-nowrap">Pierrefontaine-les-Varans</span> » ou « coiffeur Pontarlier ».
            </p>
            <ul className="mt-9 border-t border-line text-balance">
              {seo.map((it) => (
                <li key={it} className="border-b border-line py-3 text-paper">
                  {it}
                </li>
              ))}
            </ul>
            <p className="mt-7">
              <ArrowLink href="/blog/visibilite-locale-google-entreprise-doubs">
                Lire : la visibilité locale sur Google, les bases
              </ArrowLink>
            </p>
          </div>
          <div className="col-span-4 md:col-span-12 lg:col-span-6 lg:col-start-7">
            <SearchPreview />
            <HonestNote title="Ce que nous ne promettons pas" className="mt-12">
              <p>
                Une première place garantie. Le positionnement dépend aussi de la concurrence, de l’ancienneté du site, des
                avis clients et de la qualité des contenus dans le temps.
              </p>
            </HonestNote>
          </div>
        </div>
      </section>

      <PriceStatement
        offerId="site"
        title={"La création de\u00a0votre\u00a0site internet"}
        cta={{ href: "/contact?offre=site", label: "Demander un devis" }}
      >
        <p>
          Ou {formatPrice(packSite.amount)} dans le <span className="whitespace-nowrap text-paper">WEBPRO PACK</span>, avec la gestion de vos réseaux
          sociaux à {formatPrice(packSocial.amount)} par mois.
        </p>
      </PriceStatement>
      <Method headingId="sw-method" />
      <FaqSection items={faq} title="Création de site : vos questions." />
      <ClosingCta
        title={
          <>
            Parlons <Group>de votre futur site.</Group>
          </>
        }
        text="Décrivez votre activité et vos besoins : nous revenons vers vous pour en discuter."
      />
      <JsonLd
        data={serviceJsonLd({
          name: "Création de sites internet",
          serviceType: "Création de site internet vitrine",
          description: DESCRIPTION,
          path: PATH,
          offerIds: ["site", "pack"],
        })}
      />
    </>
  );
}
