import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cadre } from "@/components/site/cadre";
import { Donnees } from "@/components/site/donnees";
import { jourLong } from "@/components/site/texte";
import { ARTICLES } from "@/content/blog";
import { nb } from "@/content/typo";
import { donneesBlog, metadonnees } from "@/lib/seo";
export const metadata = metadonnees({ titre: "Blog immobilier : clients, mandats, visites | PILOT IMMO", description: "Des repères concrets pour suivre vos clients, vos mandats et vos visites. Peu d’articles, relus et sourcés.", chemin: "/blog" });
export default function Page() {
  return (
    <div className="bg-white pb-20 pt-10 sm:pt-14 lg:pb-28 lg:pt-18"><Donnees valeur={donneesBlog()} /><Cadre>
      <header className="max-w-[44rem]"><h1 className="text-h2 font-semibold text-navy">Le métier, côté pratique.</h1><p className="mt-5 text-chapo text-ink-2">Des repères pour suivre vos clients, vos mandats et vos visites. Peu d’articles, relus et sourcés.</p></header>
      <ul className="mt-12 border-b border-line-2 lg:mt-16">{ARTICLES.map((a) => (
        <li key={a.slug} className="border-t border-line-2"><Link href={`/blog/${a.slug}`} className="group grid gap-x-12 gap-y-3 py-8 lg:grid-cols-12 lg:py-10">
          <p className="text-[0.9375rem] leading-6 text-muted lg:col-span-3 lg:pt-1"><span className="font-medium text-brand-ink">{a.theme}</span><span className="lg:mt-1 lg:block"><span className="lg:hidden"> · </span>{jourLong(a.misAJour ?? a.publie)}</span></p>
          <div className="lg:col-span-9"><h2 className="max-w-[44rem] text-h3 font-semibold text-navy transition-colors group-hover:text-brand-ink lg:text-[1.625rem]">{nb(a.titre)}</h2><p className="mt-3 max-w-[42rem] text-corps text-ink-2">{nb(a.description)}</p><span className="mt-4 inline-flex items-center gap-1.5 text-[0.9375rem] font-medium text-brand-ink">Lire l’article<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden /><span className="ml-2 font-normal text-muted">{a.minutes} min</span></span></div>
        </Link></li>))}</ul>
    </Cadre></div>
  );
}
