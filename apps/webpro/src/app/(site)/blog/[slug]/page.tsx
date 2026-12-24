import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { ArrowLink } from "@/components/ui/button";
import { ClosingCta } from "@/components/ui/closing-cta";
import { KeepWords, titleGroups } from "@/components/ui/typo";
import { JsonLd } from "@/components/seo/json-ld";
import { articles, articleBySlug } from "@/content/articles";
import { abs, ORG_ID, pageMetadata } from "@/lib/seo";
import { brand } from "@/config/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = articleBySlug(slug);
  if (!a) return {};
  const meta = pageMetadata({
    title: a.metaTitle,
    description: a.description,
    path: `/blog/${a.slug}`,
  });
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      publishedTime: a.published,
      modifiedTime: a.updated ?? a.published,
    },
  };
}

const fmt = (d: string) =>
  new Date(d).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const a = articleBySlug(slug);
  if (!a) notFound();
  // « Sujet : précision » : sur grand écran, le titre se coupe après les deux-points.
  const [subject, detail] = a.title.split(/(?<=:) /);
  const toc = a.body.filter((b): b is Extract<typeof b, { type: "h2" }> => b.type === "h2");

  return (
    <>
      <PageHero
        crumbs={[
          { name: "Conseils", path: "/blog" },
          { name: a.title, path: `/blog/${a.slug}` },
        ]}
        compactTitle
        title={[subject, detail].filter(Boolean).flatMap((side, i) =>
          titleGroups(side).map((text, j, all) => ({
            text,
            group: true,
            br: i === 0 && detail && j === all.length - 1 ? "hidden md:inline" : undefined,
          })),
        )}
        lead={
          <>
            <p>{a.excerpt}</p>
            <p className="mt-5 text-[0.95rem]">
              Publié le <time dateTime={a.published}>{fmt(a.published)}</time>
              {a.updated && (
                <>
                  , mis à jour le <time dateTime={a.updated}>{fmt(a.updated)}</time>
                </>
              )}
              , {a.readingMinutes} min de lecture
            </p>
          </>
        }
        mainClassName="lg:col-span-10"
        className="!pb-12 md:!pb-16"
      />
      <article className="shell">
        <div className="grid-12 gap-y-12 border-t border-line pt-10 pb-20 md:pt-14 md:pb-28">
        <aside className="col-span-4 md:col-span-12 lg:col-span-3">
          <nav aria-label="Sommaire" className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <p className="font-semibold text-paper">Sommaire</p>
            <ol className="mt-3 text-[0.95rem]">
              {toc.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="inline-block py-1 leading-snug text-mist transition-colors hover:text-paper">
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
        <div className="col-span-4 md:col-span-12 lg:col-span-7 lg:col-start-5">
          <div className="space-y-6 text-[1.125rem] leading-[1.75] text-mist">
            {a.body.map((b, i) => {
              switch (b.type) {
                case "p":
                  return (
                    <p key={i}>
                      <KeepWords text={b.text} />
                    </p>
                  );
                case "h2":
                  return (
                    <h2
                      key={i}
                      id={b.id}
                      className="!mt-16 text-[clamp(1.5rem,1.25rem+0.9vw,2.1rem)] leading-tight font-bold tracking-[-0.03em] text-paper"
                    >
                      {b.text}
                    </h2>
                  );
                case "ul":
                  return (
                    <ul key={i} className="space-y-2.5">
                      {b.items.map((it) => (
                        <li key={it} className="flex gap-4">
                          <span aria-hidden className="mt-[0.68em] size-1.5 shrink-0 bg-electric" />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  );
                case "note":
                  return (
                    <aside key={i} className="!my-10 bg-night p-6 md:p-8">
                      <p className="font-semibold text-paper">{b.title}</p>
                      <p className="mt-2 text-[1.02rem] leading-relaxed">{b.text}</p>
                    </aside>
                  );
                case "table":
                  return (
                    <table key={i} className="!my-10 w-full border-t border-line-strong text-left text-[0.92rem] leading-snug sm:text-[1rem]">
                      <thead className="text-paper">
                        <tr>
                          {b.head.map((h, hi) =>
                            h ? (
                              <th key={hi} scope="col" className="py-3.5 pr-3 align-bottom font-semibold last:pr-0 sm:pr-6">
                                {h}
                              </th>
                            ) : (
                              <td key={hi} />
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {b.rows.map((r) => (
                          <tr key={r[0]} className="border-t border-line-strong align-top">
                            {r.map((c, ci) =>
                              ci === 0 ? (
                                <th key={ci} scope="row" className="py-3.5 pr-3 font-semibold text-paper sm:pr-6">
                                  {c}
                                </th>
                              ) : (
                                <td key={ci} className="py-3.5 pr-3 last:pr-0 sm:pr-6">
                                  {c}
                                </td>
                              ),
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  );
              }
            })}
          </div>

          {a.sources.length > 0 && (
            <div className="mt-16 border-t border-line-strong pt-7">
              <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em] text-paper">Sources</h2>
              <ul className="mt-4 space-y-2 text-[0.95rem]">
                {a.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-inline">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-12 border-t border-line-strong pt-7">
            <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em] text-paper">Pour aller plus loin</h2>
            <ul className="mt-4 flex flex-col items-start gap-3">
              {a.related.map((r) => (
                <li key={r.href}>
                  <ArrowLink href={r.href}>{r.label}</ArrowLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
        </div>
      </article>
      <ClosingCta />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          description: a.description,
          datePublished: a.published,
          dateModified: a.updated ?? a.published,
          inLanguage: "fr-FR",
          mainEntityOfPage: abs(`/blog/${a.slug}`),
          isPartOf: { "@id": `${abs("/blog")}#page` },
          keywords: a.tags.join(", "),
          author: { "@type": "Organization", "@id": ORG_ID, name: brand.name },
          publisher: { "@id": ORG_ID },
          image: abs("/opengraph-image"),
        }}
      />
    </>
  );
}
