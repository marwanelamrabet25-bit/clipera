import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { ArrowLink, ButtonLink } from "@/components/ui/button";
import { HonestNote } from "@/components/ui/honest-note";
import { Steps } from "@/components/ui/steps";
import { Group, KeepWords } from "@/components/ui/typo";
import { PostTrio } from "@/components/metiers/post-trio";
import { ReelStoryboard } from "@/components/metiers/reel-storyboard";
import { FaqSection } from "@/components/home/faq-section";
import { ClosingCta } from "@/components/ui/closing-cta";
import { PriceStatement } from "@/components/offers/price-statement";
import { JsonLd } from "@/components/seo/json-ld";
import { pageMetadata, serviceJsonLd } from "@/lib/seo";
import { formatPrice, offerById } from "@/config/offers";
import { metiers } from "@/content/metiers";
import { priceSentences, type QA } from "@/content/faq";

const PATH = "/gestion-reseaux-sociaux";
const socialPrice = offerById("social").billing[0].amount;
const [packSite, packSocial] = offerById("pack").billing;
const DESCRIPTION = `Publications, visuels, montage vidéo et Reels : une présence régulière sur les réseaux sociaux pour les entreprises du Doubs. ${formatPrice(socialPrice)}/mois.`;

export const metadata: Metadata = pageMetadata({
  title: "Gestion réseaux sociaux dans le Doubs",
  description: DESCRIPTION,
  path: PATH,
});

/** Les neuf prestations de la catégorie, rangées dans l'ordre du travail. */
const groups = [
  {
    t: "Créer",
    items: [
      { t: "Publications", d: "Nouveautés, coulisses, conseils, événements : ce qui fait la vie de votre entreprise." },
      { t: "Visuels", d: "Aux couleurs de votre entreprise, reconnaissables d’une publication à l’autre." },
      { t: "Contenus courts", d: "Stories, annonces, formats rapides pour garder le lien." },
    ],
  },
  {
    t: "Monter",
    items: [
      { t: "Montage vidéo", d: "Vos images assemblées : découpage, titres, sous-titres." },
      { t: "Reels", d: "Des formats verticaux courts, pensés pour être regardés jusqu’au bout." },
      { t: "Vidéos promotionnelles", d: "Votre entreprise, un service ou un événement, en quelques dizaines de secondes." },
    ],
  },
  {
    t: "Organiser",
    items: [
      { t: "Préparation des contenus", d: "Textes, accroches et formats préparés avant d’être publiés." },
      { t: "Accompagnement éditorial", d: "Quoi publier, à quel rythme, sur quel ton : une ligne claire et tenable." },
      { t: "Gestion des publications", d: "L’organisation et la mise en ligne, selon la formule choisie." },
    ],
  },
];

const steps = [
  {
    t: "On fait le point",
    d: "Vos comptes actuels, vos clients, ce que vous voulez montrer et le temps que vous pouvez y consacrer.",
  },
  {
    t: "On définit la formule",
    d: "Les thèmes, le ton, le style visuel, le nombre de publications et de vidéos, les réseaux concernés.",
  },
  {
    t: "On prépare, vous validez",
    d: "Les publications et vidéos sont préparées à l’avance, validées selon le mode convenu, puis publiées.",
  },
];

const faq: QA[] = [
  {
    q: "Combien coûte la gestion des réseaux sociaux ?",
    a: `${priceSentences.social} ${priceSentences.pack}`,
  },
  {
    q: "Les vidéos et les Reels sont-ils compris ?",
    a: "Oui : la création de visuels, le montage vidéo, les Reels, les vidéos promotionnelles et les contenus courts font partie de la gestion des réseaux sociaux. Leur nombre est défini avec vous selon la formule choisie.",
  },
  {
    q: "Sur quels réseaux sociaux intervenez-vous ?",
    a: "Sur les réseaux utilisés par les entreprises locales, comme Instagram, Facebook ou TikTok. Les réseaux concernés sont choisis avec vous selon votre activité et votre clientèle.",
  },
  {
    q: "Pouvez-vous monter des vidéos que j’ai déjà filmées ?",
    a: "Oui, le montage vidéo fait partie de la prestation : vous nous transmettez vos images, nous les transformons en contenu prêt à publier.",
  },
  {
    q: "Est-ce que je garde la main sur mes comptes ?",
    a: "Oui. Vos comptes restent les vôtres : vous en gardez la propriété et les accès. Le mode de validation des publications est défini ensemble au démarrage.",
  },
];

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "Gestion des réseaux sociaux", path: PATH }]}
        title={[
          { text: "Gestion", br: "sm:max-lg:hidden" },
          { text: "des réseaux sociaux", br: "" },
          { text: "pour les entreprises", br: "sm:max-lg:hidden" },
          "du Doubs.",
        ]}
        lead={
          <p>
            Publications, visuels, vidéos, Reels : nous vous aidons à entretenir une présence régulière et cohérente, sans y
            passer vos soirées. <span className="whitespace-nowrap">À {formatPrice(socialPrice)} par mois.</span>
          </p>
        }
        actions={
          <>
            <ButtonLink href="/contact?offre=social">Parlons de vos réseaux</ButtonLink>
            <ButtonLink href="#prestations" variant="outline" icon="none">
              Ce qui est compris
            </ButtonLink>
          </>
        }
        aside={<PostTrio />}
        asideClassName="lg:col-span-6 lg:col-start-7 xl:pl-6"
        mainClassName="lg:col-span-6"
      />

      <section id="prestations" aria-labelledby="rs-what" className="border-t border-line py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-6">
            <h2 id="rs-what" className="t-h2 col-span-4 measure-17 text-paper md:col-span-12 lg:col-span-6">
              <Group>Une seule prestation</Group> <Group>pour vos publications</Group> <Group>et vos vidéos.</Group>
            </h2>
            <p className="t-lead col-span-4 measure-50 text-mist md:col-span-12 lg:col-span-5 lg:col-start-8">
              Un profil régulièrement alimenté montre que votre entreprise est active et donne un aperçu concret de votre travail.
              Votre site informe, vos réseaux font vivre votre activité au quotidien.
            </p>
          </div>
          <div className="mt-14 grid gap-x-10 gap-y-12 md:mt-20 lg:grid-cols-3">
            {groups.map((g) => (
              <section key={g.t} aria-labelledby={`rs-${g.t}`}>
                <h3
                  id={`rs-${g.t}`}
                  className="border-b-2 border-paper pb-4 text-[clamp(1.7rem,1.25rem+1.7vw,2.6rem)] leading-none font-bold tracking-[-0.045em] text-paper"
                >
                  {g.t}
                </h3>
                <dl>
                  {g.items.map((it) => (
                    <div key={it.t} className="border-b border-line-strong py-5">
                      <dt className="font-semibold tracking-[-0.015em] text-paper">{it.t}</dt>
                      <dd className="mt-1 measure-44 text-[0.95rem] leading-relaxed text-mist"><KeepWords text={it.d} /></dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section id="videos" aria-labelledby="rs-video" className="border-t border-line py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-6">
            <h2 id="rs-video" className="t-h2 col-span-4 measure-18 text-paper md:col-span-12 lg:col-span-7">
              Montage vidéo et Reels : quinze secondes, plan par plan.
            </h2>
            <p className="t-lead col-span-4 measure-50 text-mist md:col-span-12 lg:col-span-5 lg:col-start-8">
              Une bonne vidéo courte se prépare avant d’être filmée. Vos images suffisent souvent : nous les découpons, nous
              ajoutons les titres et les <span className="whitespace-nowrap">sous-titres.</span>
            </p>
          </div>
          <div className="mt-14 md:mt-16">
            <ReelStoryboard />
          </div>
          <p className="mt-10 measure-70 text-[0.95rem] text-mist">
            Selon le contenu, le format change : vertical pour les Reels et les stories, portrait ou carré pour les publications,
            horizontal pour une vidéo de présentation.
          </p>
        </div>
      </section>

      <section aria-labelledby="rs-who" className="tone-light py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-6">
            <h2 id="rs-who" className="t-h2 col-span-4 measure-17 text-ink md:col-span-12 lg:col-span-7">
              <Group>Quoi publier</Group> <Group>quand on est artisan</Group> <Group>ou commerçant ?</Group>
            </h2>
            <p className="t-lead col-span-4 measure-50 text-ink/75 md:col-span-12 lg:col-span-5 lg:col-start-8">
              Du Haut-Doubs à Besançon, chaque activité a quelque chose à montrer. Voici des pistes par métier. Le nombre de
              publications, lui, se définit avec vous.
            </p>
          </div>
          <ul className="mt-12 grid gap-x-10 border-t border-ink/20 sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
            {metiers.map((m) => (
              <li key={m.id} className="border-b border-ink/20 py-6">
                <h3 className="text-[1.35rem] leading-tight font-bold tracking-[-0.035em] text-ink">{m.tab}</h3>
                <ul className="mt-2.5 space-y-1 text-[0.95rem] text-ink/75">
                  {m.posts.map((p) => (
                    <li key={p.t}>{p.t}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <p className="mt-8">
            <ArrowLink href="/blog/site-internet-ou-reseaux-sociaux" tone="light">
              Lire : site internet ou réseaux sociaux, faut-il choisir ?
            </ArrowLink>
          </p>
        </div>
      </section>

      <section aria-labelledby="rs-how" className="py-20 md:py-28">
        <div className="shell grid-12 gap-y-12">
          <div className="col-span-4 md:col-span-12 lg:col-span-5">
            <h2 id="rs-how" className="t-h2 measure-13 text-paper">
              Une voix, un style, une régularité.
            </h2>
            <p className="mt-7 measure-46 text-mist">
              Couleurs, typographies, ton, cadrages : quand chaque publication respecte les mêmes règles, votre entreprise devient
              reconnaissable avant même que l’on lise son nom.
            </p>
          </div>
          <div className="col-span-4 md:col-span-12 lg:col-span-6 lg:col-start-7">
            <Steps items={steps} large />
            <HonestNote title="Ce que nous ne promettons pas" className="mt-10">
              <p>
                Un nombre d’abonnés, de « j’aime » ou de ventes. Nous construisons une présence régulière, soignée et
                fidèle à votre image : c’est elle qui, dans la durée, inspire confiance.
              </p>
            </HonestNote>
          </div>
        </div>
      </section>

      <PriceStatement
        offerId="social"
        title={"La gestion de\u00a0vos\u00a0réseaux sociaux"}
        cta={{ href: "/contact?offre=social", label: "Parlons de vos réseaux" }}
      >
        <p>
          Ou {formatPrice(packSocial.amount)} par mois dans le <span className="whitespace-nowrap text-paper">WEBPRO PACK</span>, avec la création de
          votre site à {formatPrice(packSite.amount)} en paiement unique.
        </p>
        <p className="mt-3">
          Le nombre de publications, de vidéos et les réseaux concernés sont définis avec vous avant le démarrage.
        </p>
      </PriceStatement>
      <FaqSection items={faq} title="Réseaux sociaux : vos questions." />
      <ClosingCta
        title={"Faisons vivre votre\u00a0activité en ligne."}
        text="Parlez-nous de votre entreprise et de vos comptes actuels : nous vous proposons la formule adaptée."
      />
      <JsonLd
        data={serviceJsonLd({
          name: "Gestion des réseaux sociaux",
          serviceType: "Gestion des réseaux sociaux, création de visuels et de vidéos",
          description: DESCRIPTION,
          path: PATH,
          offerIds: ["social", "pack"],
        })}
      />
    </>
  );
}
