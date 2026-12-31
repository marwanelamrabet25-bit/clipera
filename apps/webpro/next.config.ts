import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Politique de sécurité du contenu : les ressources du site lui-même et la balise de mesure Google, chargée seulement
 * après l'accord du visiteur (src/lib/google-tag.ts). Adresses : developers.google.com/tag-platform/security/guides/csp
 * doubleclick.net est volontairement absent : il ne sert qu'à la publicité personnalisée, la mesure fonctionne sans.
 * 'unsafe-inline' reste nécessaire pour les scripts d'hydratation de Next.js et les données structurées.
 */
const csp = [
  "default-src 'self'",
  // Statistiques Vercel : servies par le site lui-même en production (/_vercel/insights), version de test en développement.
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com",
  "font-src 'self'",
  `connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com${isDev ? " ws: wss:" : ""}`,
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/**
 * L'adresse technique fournie par Vercel affiche le même site que le domaine : elle renvoie vers le domaine,
 * pour qu'une seule adresse circule et soit référencée. La règle n'existe que si le domaine public est défini
 * (sinon l'adresse se redirigerait vers elle-même) et ne touche pas les prévisualisations, qui ont leur propre adresse.
 */
const VERCEL_HOST = "webpro-agency.vercel.app";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
const canonicalHostRedirect =
  siteUrl && !siteUrl.includes("localhost") && new URL(siteUrl).hostname !== VERCEL_HOST
    ? [
        {
          source: "/:path*",
          has: [{ type: "host" as const, value: VERCEL_HOST }],
          destination: `${siteUrl}/:path*`,
          permanent: true,
        },
      ]
    : [];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Styles écrits dans la page (13 Ko compressés) : un aller-retour réseau de moins avant le premier affichage.
    // Mesuré en 4G lente, voir docs/CHECKLISTS.md. Les pages suivantes utilisent le fichier CSS habituel.
    inlineCss: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    deviceSizes: [390, 640, 828, 1080, 1280, 1600, 1920, 2560],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Variantes d'URL fréquentes → pages officielles (redirections permanentes).
  async redirects() {
    return [
      ...canonicalHostRedirect,
      { source: "/services", destination: "/#expertises", permanent: false },
      // Contenus vidéo : intégrés à la gestion des réseaux sociaux.
      { source: "/creation-contenu", destination: "/gestion-reseaux-sociaux#videos", permanent: true },
      { source: "/creation-de-contenu", destination: "/gestion-reseaux-sociaux#videos", permanent: true },
      // Pas de page réalisations tant qu'il n'y a pas de projets clients réels : renvoi temporaire vers les démonstrations.
      { source: "/realisations", destination: "/creation-site-web#demonstrations", permanent: false },
      { source: "/realisations/:slug*", destination: "/creation-site-web#demonstrations", permanent: false },
      { source: "/realisation", destination: "/creation-site-web#demonstrations", permanent: false },
      { source: "/portfolio", destination: "/creation-site-web#demonstrations", permanent: false },
      { source: "/maquette", destination: "/maquette-gratuite", permanent: true },
      // Anciennes pages d'exemples, remplacées par les trois sites de démonstration.
      { source: "/apercu", destination: "/creation-site-web#demonstrations", permanent: false },
      { source: "/apercu/:path*", destination: "/creation-site-web#demonstrations", permanent: false },
      { source: "/prix", destination: "/tarifs", permanent: true },
      { source: "/offres", destination: "/tarifs", permanent: true },
      { source: "/creation-site-internet", destination: "/creation-site-web", permanent: true },
      { source: "/reseaux-sociaux", destination: "/gestion-reseaux-sociaux", permanent: true },
      { source: "/agence", destination: "/a-propos", permanent: true },
      { source: "/devis", destination: "/contact", permanent: true },
      { source: "/contactez-nous", destination: "/contact", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
