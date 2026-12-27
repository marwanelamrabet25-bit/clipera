import type { MetadataRoute } from "next";
import { ARTICLES } from "@/content/blog";
import { societeComplete } from "@/content/societe";
import { adresse } from "@/lib/seo";
/** Les pages publiques, et elles seules. Une date n'est donnée que lorsqu'elle est exacte : celle des articles. Les pages légales y entrent quand l'identité de l'éditeur est complète. */
export default function sitemap(): MetadataRoute.Sitemap {
  const dates = ARTICLES.map((a) => a.misAJour ?? a.publie).sort();
  return [{ url: adresse("/") }, { url: adresse("/blog"), lastModified: dates.at(-1) }, ...ARTICLES.map((a) => ({ url: adresse(`/blog/${a.slug}`), lastModified: a.misAJour ?? a.publie })),
    ...(societeComplete() ? ["/conditions", "/confidentialite", "/mentions-legales"].map((c) => ({ url: adresse(c) })) : [])];
}
