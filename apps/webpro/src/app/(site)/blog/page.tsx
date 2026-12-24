import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";
import { ClosingCta } from "@/components/ui/closing-cta";
import { ColonTitle } from "@/components/ui/typo";
import { articles } from "@/content/articles";
import { JsonLd } from "@/components/seo/json-ld";
import { abs, pageMetadata, webPageJsonLd } from "@/lib/seo";

const TITLE = "Conseils pour votre présence en ligne";
const DESCRIPTION =
  "Google, site internet, réseaux sociaux : des conseils concrets et vérifiés pour les entreprises, artisans et commerçants du Doubs.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/blog" });

const fmt = (d: string) =>
  new Date(d).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "Conseils", path: "/blog" }]}
        title={[{ text: "Des conseils clairs", br: "" }, { text: "pour votre présence", br: "sm:hidden" }, "en ligne."]}
        lead={
          <p>
            Peu d’articles, mais utiles : des repères concrets, vérifiés et sans jargon, pour les professionnels du Doubs.
          </p>
        }
      />
      <section aria-label="Articles" className="shell pb-20 md:pb-32">
        <ul className="border-t border-line-strong">
          {articles.map((a) => (
            <li key={a.slug} className="border-b border-line-strong">
              <Link href={`/blog/${a.slug}`} className="group grid-12 gap-y-4 py-9 md:py-12">
                <p className="col-span-4 text-[0.95rem] text-mist md:col-span-3 md:pt-2">
                  <time dateTime={a.published}>{fmt(a.published)}</time>
                  <span className="block">{a.readingMinutes} min de lecture</span>
                </p>
                <div className="col-span-4 md:col-span-8">
                  <h2 className="measure-28 text-[clamp(1.5rem,1.2rem+1.4vw,2.5rem)] leading-[1.08] font-bold tracking-[-0.04em] text-paper transition-colors group-hover:text-glow">
                    <ColonTitle text={a.title} />
                  </h2>
                  <p className="mt-4 measure-60 text-mist">{a.excerpt}</p>
                </div>
                <ArrowRight
                  aria-hidden
                  className="hidden size-6 self-center justify-self-end text-mist transition-[transform,color] duration-300 group-hover:translate-x-1 group-hover:text-glow md:block"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <ClosingCta />
      <JsonLd
        data={{
          ...webPageJsonLd({ type: "CollectionPage", name: TITLE, description: DESCRIPTION, path: "/blog" }),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: articles.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/blog/${a.slug}`), name: a.title })),
          },
        }}
      />
    </>
  );
}
