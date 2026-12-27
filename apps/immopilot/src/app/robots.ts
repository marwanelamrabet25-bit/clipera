import type { MetadataRoute } from "next";
import { adresse } from "@/lib/seo";
/** L'application n'est pas bloquée ici : elle porte un « noindex » (voir next.config.ts), que les moteurs doivent pouvoir lire. */
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: adresse("/sitemap.xml") }; }
