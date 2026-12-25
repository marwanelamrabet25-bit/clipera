import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { INDEXABLE, SITE_URL, brand } from "@/config/site";
import "./globals.css";

const manrope = localFont({
  src: "../fonts/Manrope-Variable-latin.woff2",
  variable: "--font-manrope",
  weight: "200 800",
  display: "swap",
  // Polices de remplacement aux proportions de Manrope : voir globals.css.
  fallback: ["ManropeRepli", "ManropeRepliAndroid", "system-ui", "sans-serif"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${brand.name} — Agence web à Pierrefontaine-les-Varans, Doubs`,
    template: `%s · ${brand.name}`,
  },
  description: brand.description,
  applicationName: brand.name,
  authors: [{ name: brand.name }],
  creator: brand.name,
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: { siteName: brand.name, locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image" },
  robots: INDEXABLE ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  // Vérification Google Search Console / Bing Webmaster Tools (balise meta), si les codes sont fournis.
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? {
          other: {
            "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION,
          },
        }
      : {}),
  },
};

export const viewport: Viewport = {
  themeColor: "#050608",
  colorScheme: "dark",
};

/** Marque le document comme « JS actif » avant l'affichage : les animations d'entrée ne masquent jamais le contenu sans JavaScript.
 *  Filet de sécurité : si le code du site n'a pas démarré après 4 secondes (fichier perdu sur un mauvais réseau), la marque est retirée
 *  et tout le contenu s'affiche. RevealObserver signale le démarrage avec l'attribut data-ready. */
const jsFlag = `(function(d){d.classList.add('js');setTimeout(function(){d.hasAttribute('data-ready')||d.classList.remove('js')},4000)})(document.documentElement)`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={manrope.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: jsFlag }} />
      </head>
      <body>
        {children}
        {/* Statistiques de visite Vercel Web Analytics : sans cookie, actives seulement sur le site déployé. */}
        <Analytics />
      </body>
    </html>
  );
}
