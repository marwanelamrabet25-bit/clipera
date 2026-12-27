import Link from "next/link";
import { notFound } from "next/navigation";
import { Donnees } from "@/components/site/donnees";
import { Commencer } from "@/components/site/formule";
import { jourLong, PageTexte } from "@/components/site/texte";
import { ARTICLES, trouver } from "@/content/blog";
import { nb } from "@/content/typo";
import { donneesArticle, metadonnees } from "@/lib/seo";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));
export async function generateMetadata({ params }: P) { const a = trouver((await params).slug); return a ? metadonnees({ titre: a.seo, description: a.description, chemin: `/blog/${a.slug}`, article: a }) : {}; }
export default async function Page({ params }: P) {
  const a = trouver((await params).slug); if (!a) notFound();
  const autres = ARTICLES.filter((x) => x.slug !== a.slug);
  return (
    <article><Donnees valeur={donneesArticle(a)} />
      <PageTexte titre={a.titre} intro={a.intro} sections={a.sections} surtitre={<><Link href="/blog" className="font-medium text-brand-ink hover:underline">Blog</Link> · {a.theme} · {a.misAJour ? `Mis à jour le ${jourLong(a.misAJour)}` : `Publié le ${jourLong(a.publie)}`} · {`${a.minutes}\u00a0min de lecture`}</>} apres={<div className="max-w-[42rem]">
        <section aria-labelledby="sources" className="mt-14 border-t border-line-2 pt-7 text-[0.9375rem] leading-6 text-ink-2"><h2 id="sources" className="font-medium text-navy">Sources</h2><ul className="mt-3 grid gap-2">{a.sources.map((s) => <li key={s.href}><a href={s.href} target="_blank" rel="noopener noreferrer" className="underline decoration-brand-line underline-offset-[3px] hover:text-brand-ink">{nb(s.titre)}</a></li>)}</ul>{a.reserve && <p className="mt-5 text-muted">{nb(a.reserve)}</p>}</section>
        <section className="mt-12 rounded-2xl bg-navy px-6 py-8 text-white sm:px-9 sm:py-10"><h2 className="text-h3 font-semibold">{nb("Prenez un dossier en cours. Essayez avec celui-là.")}</h2><p className="mt-3 text-corps text-white/75">{nb("Trente jours gratuits, aucun prélèvement aujourd’hui, résiliation en ligne.")}</p><Commencer lieu="blog" ton="clair" className="mt-6">Commencer mes 30 jours gratuits</Commencer></section>
        <nav aria-labelledby="a-lire" className="mt-14"><h2 id="a-lire" className="text-h3 font-semibold text-navy">À lire aussi</h2><ul className="mt-4 border-b border-line-2">{autres.map((x) => <li key={x.slug} className="border-t border-line-2"><Link href={`/blog/${x.slug}`} className="block py-5 text-corps font-medium text-navy transition-colors hover:text-brand-ink">{nb(x.titre)}</Link></li>)}</ul></nav>
      </div>} />
    </article>
  );
}
