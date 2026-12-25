import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";
import { articles } from "@/content/articles";

/**
 * Pages publiques et date de leur dernière modification de contenu.
 * Google ne tient compte de cette date que si elle est juste : la changer quand le contenu de la page change,
 * jamais « pour faire frais ». Les articles prennent leur date dans src/content/articles.ts.
 */
const pages: Record<string, string> = {
  "/": "2026-12-25",
  "/creation-site-web": "2026-12-25",
  "/gestion-reseaux-sociaux": "2026-12-24",
  "/maquette-gratuite": "2026-12-24",
  "/tarifs": "2026-12-24",
  "/a-propos": "2026-12-24",
  "/contact": "2026-12-24",
  "/blog": "2026-11-26",
  "/mentions-legales": "2026-12-25",
  "/politique-confidentialite": "2026-12-24",
};

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...Object.entries(pages).map(([path, date]) => ({ url: abs(path), lastModified: date })),
    ...articles.map((a) => ({ url: abs(`/blog/${a.slug}`), lastModified: a.updated ?? a.published })),
  ];
}
