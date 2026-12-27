import type { NextConfig } from "next";

const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321");
const dev = process.env.NODE_ENV === "development";

/** Sources autorisées. Stripe ne l'est que sur la page où l'on saisit sa carte. */
const politique = (stripe: boolean) => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${stripe ? " https://js.stripe.com https://*.js.stripe.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabase.origin}${stripe ? " https://*.stripe.com" : ""}`,
  `connect-src 'self' ${supabase.origin}${dev ? " ws:" : ""}${stripe ? " https://api.stripe.com https://checkout.stripe.com" : ""}`,
  `frame-src 'self' blob: ${supabase.origin}${stripe ? " https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://checkout.stripe.com" : ""}`,
  `media-src 'self' blob:`,
  "font-src 'self' data:",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Ce que les moteurs de recherche peuvent lire. L'accueil n'y figure pas : la règle ci-dessous exige au moins un caractère après « / ». */
const PUBLIC = ["blog", "mentions-legales", "conditions", "confidentialite", "captures", "icons", "partage\\.png", "robots\\.txt", "sitemap\\.xml", "_next", "favicon\\.ico"];

const nextConfig: NextConfig = {
  agentRules: false,
  logging: { serverFunctions: false }, // jamais de saisies personnelles dans les journaux
  allowedDevOrigins: ["127.0.0.1"],
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: politique(false) },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
        ],
      },
      { source: `/((?!(?:${PUBLIC.join("|")})(?:/|$)).+)`, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }, // l'application reste hors des moteurs de recherche
      { source: "/captures/:fichier*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }, // le nom des images change avec leur contenu
      { source: "/abonnement", headers: [{ key: "Content-Security-Policy", value: politique(true) }] }, // après la règle générale : la dernière l'emporte
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};

export default nextConfig;
