import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { DoubsMap } from "@/components/visuals/doubs-map";
import { OrbitUnderline } from "@/components/visuals/orbit";
import { ClosingCta } from "@/components/ui/closing-cta";
import { FounderBlock } from "@/components/ui/founder";
import { Group, KeepWords, ServiceTitle } from "@/components/ui/typo";
import { JsonLd } from "@/components/seo/json-ld";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";
import { brand } from "@/config/site";
import { services } from "@/config/services";

const TITLE = "Agence web à Pierrefontaine-les-Varans";
const DESCRIPTION =
  "WEBPRO AGENCY, agence digitale à Pierrefontaine-les-Varans : notre vision, nos valeurs et notre accompagnement des pros de tout le Doubs.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/a-propos" });

const values = [
  {
    t: "Proximité",
    d: "Un interlocuteur joignable, qui prend le temps de comprendre votre activité et votre territoire.",
  },
  {
    t: "Clarté",
    d: "Des explications simples, des propositions détaillées, aucun jargon inutile.",
  },
  {
    t: "Exigence",
    d: "Le même soin sur chaque page et chaque publication, sur ordinateur comme sur téléphone.",
  },
  {
    t: "Honnêteté",
    d: "Pas de première place garantie sur Google ni d’abonnés promis : des engagements réalistes.",
  },
];

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "À propos", path: "/a-propos" }]}
        compactTitle
        // Sur téléphone, le nom se coupe toujours après « Pierrefontaine- », avec ou sans la police du site : la page ne bouge pas.
        titleClassName="max-sm:max-w-[10.5em]"
        title={[
          { text: "Une agence digitale", br: "" },
          { text: "à\u00a0Pierrefontaine-", tight: true },
          "les-Varans.",
        ]}
        lead={
          <p>
            <KeepWords text={brand.referenceSentence} />
          </p>
        }
        actions={<ButtonLink href="/contact">Faisons connaissance</ButtonLink>}
        mainClassName="lg:col-span-7 min-[90rem]:col-span-6 min-[90rem]:-mr-6"
        asideClassName="lg:col-span-5 lg:col-start-8 min-[90rem]:col-span-6 min-[90rem]:col-start-7"
        aside={<DoubsMap priority />}
        className="overflow-clip"
      />

      <section aria-labelledby="manifesto" className="tone-light py-20 md:py-32">
        <div className="shell">
          <h2 id="manifesto" className="text-[0.95rem] font-semibold text-ink/70">
            Notre conviction
          </h2>
          <p
            data-observe=""
            className="mt-6 measure-28 text-[clamp(1.9rem,1rem+3.6vw,4.6rem)] leading-[1.06] font-bold tracking-[-0.045em] text-ink md:measure-26"
          >
            Nous pensons qu’une présence en ligne de qualité ne devrait pas être réservée aux grandes entreprises. Chaque
            professionnel mérite une communication{" "}
            <span className="relative inline-block whitespace-nowrap">
              à la hauteur
              <OrbitUnderline className="-bottom-[0.2em] left-0 h-[0.32em] w-full" delay={300} />
            </span>{" "}
            de son savoir-faire.
          </p>
        </div>
      </section>

      <section aria-labelledby="about-who" className="py-20 md:py-28">
        <div className="shell">
          <div className="grid-12 gap-y-12">
            <div className="col-span-4 md:col-span-12 lg:col-span-5">
              <h2 id="about-who" className="t-h2 measure-14 text-paper">
                Deux métiers, un même objectif.
              </h2>
              <div className="mt-7 measure-48 space-y-5 text-mist">
                <p>
                  WEBPRO&nbsp;AGENCY accompagne les professionnels dans la création, l’amélioration et le développement de leur
                  présence numérique : un artisan, un commerçant ou une petite entreprise doit pouvoir compter sur une image
                  soignée et sur un interlocuteur proche, qui parle simplement.
                </p>
                <p>
                  Notre signature résume cet engagement : <Group className="inline-block text-paper">« {brand.tagline} »</Group>
                </p>
              </div>
              <FounderBlock className="mt-10" />
            </div>
            <ul className="col-span-4 border-t border-line-strong md:col-span-12 lg:col-span-6 lg:col-start-7">
              {services.map((s) => (
                <li key={s.slug} className="border-b border-line-strong">
                  <Link href={s.href} className="group/sv flex items-center justify-between gap-6 py-7 md:py-9">
                    <span>
                      <span className="block text-[clamp(1.5rem,1.2rem+1.2vw,2.15rem)] leading-[1.08] font-bold tracking-[-0.04em] text-paper transition-colors group-hover/sv:text-glow">
                        <ServiceTitle text={s.title} />
                      </span>
                      <span className="mt-2 block measure-52 text-mist">{s.pitch}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-6 shrink-0 text-mist transition-[transform,color] duration-300 group-hover/sv:translate-x-1 group-hover/sv:text-glow"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="about-values" className="border-t border-line py-20 md:py-28">
        <div className="shell grid-12 gap-y-12">
          <h2 id="about-values" className="t-h2 col-span-4 measure-12 text-paper md:col-span-12 lg:col-span-5">
            Ce qui guide notre travail.
          </h2>
          <dl className="col-span-4 grid gap-x-10 gap-y-9 sm:grid-cols-2 md:col-span-12 lg:col-span-6 lg:col-start-7">
            {values.map((v) => (
              <div key={v.t}>
                <dt className="text-[1.35rem] leading-tight font-bold tracking-[-0.03em] text-paper">{v.t}</dt>
                <dd className="mt-2 measure-38 text-mist">{v.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <ClosingCta
        title="Faisons connaissance."
        text="Parlez-nous de votre activité : un premier échange suffit souvent à y voir plus clair."
      />
      <JsonLd data={webPageJsonLd({ type: "AboutPage", name: TITLE, description: DESCRIPTION, path: "/a-propos" })} />
    </>
  );
}
