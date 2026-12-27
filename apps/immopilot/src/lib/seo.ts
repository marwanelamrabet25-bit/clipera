import type { Metadata } from "next";
import { FORMULES } from "@/content/offre";
import { SOCIETE } from "@/content/societe";
/** Adresse publique du site, sans barre finale. Elle suit NEXT_PUBLIC_SITE_URL : rien d'autre à changer le jour du nom de domaine. */
export const ADRESSE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100").replace(/\/+$/, "");
export const adresse = (chemin: string) => (chemin === "/" ? `${ADRESSE}/` : `${ADRESSE}${chemin}`);
export const IMAGE = { url: "/partage.png", width: 1200, height: 630, alt: "PILOT IMMO : gardez le fil de chaque dossier. Le tableau de bord du logiciel." };
/** Titre, description, adresse de référence et aperçu de partage d'une page publique. */
export function metadonnees({ titre, description, chemin, index = true, article }: { titre: string; description: string; chemin: string; index?: boolean; article?: { publie: string; misAJour?: string } }): Metadata {
  return {
    metadataBase: new URL(ADRESSE), title: { absolute: titre }, description, alternates: { canonical: chemin }, robots: { index, follow: true },
    openGraph: { title: titre, description, url: chemin, siteName: "PILOT IMMO", locale: "fr_FR", images: [IMAGE], ...(article ? { type: "article", publishedTime: article.publie, modifiedTime: article.misAJour ?? article.publie } : { type: "website" }) },
    twitter: { card: "summary_large_image", title: titre, description, images: [IMAGE.url] },
  };
}
const ORGANISATION = { "@type": "Organization", "@id": `${ADRESSE}/#organisation`, name: "PILOT IMMO", url: adresse("/"), logo: adresse("/icons/icon-512.png"), ...(SOCIETE.contactEmail && { email: SOCIETE.contactEmail }) };
/** Données structurées de la page d'accueil. Aucune note ni aucun avis : il n'y en a pas encore. */
export const donneesAccueil = (description: string, questions: { q: string; r: string }[]) => ({
  "@context": "https://schema.org",
  "@graph": [
    ORGANISATION,
    { "@type": "WebSite", "@id": `${ADRESSE}/#site`, url: adresse("/"), name: "PILOT IMMO", inLanguage: "fr-FR", publisher: { "@id": ORGANISATION["@id"] } },
    { "@type": "SoftwareApplication", name: "PILOT IMMO", url: adresse("/"), description, applicationCategory: "BusinessApplication", operatingSystem: "Navigateur web", inLanguage: "fr-FR", image: adresse(IMAGE.url), publisher: { "@id": ORGANISATION["@id"] },
      offers: Object.values(FORMULES).map((f) => ({ "@type": "Offer", name: `Accès complet, abonnement ${f.titre.toLowerCase()}`, price: (f.centimes / 100).toFixed(2), priceCurrency: "EUR", url: adresse("/#tarifs"), priceSpecification: { "@type": "UnitPriceSpecification", price: (f.centimes / 100).toFixed(2), priceCurrency: "EUR", unitCode: f.intervalle === "month" ? "MON" : "ANN", billingDuration: 1 } })) },
    { "@type": "FAQPage", mainEntity: questions.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.r } })) },
  ],
});
const fil = (etapes: [string, string][]) => ({ "@type": "BreadcrumbList", itemListElement: etapes.map(([name, chemin], i) => ({ "@type": "ListItem", position: i + 1, name, item: adresse(chemin) })) });
export const donneesArticle = (a: { titre: string; description: string; slug: string; publie: string; misAJour?: string }) => ({
  "@context": "https://schema.org",
  "@graph": [ORGANISATION, { "@type": "Article", headline: a.titre, description: a.description, inLanguage: "fr-FR", datePublished: a.publie, dateModified: a.misAJour ?? a.publie, image: adresse(IMAGE.url), mainEntityOfPage: adresse(`/blog/${a.slug}`), author: { "@id": ORGANISATION["@id"] }, publisher: { "@id": ORGANISATION["@id"] } }, fil([["Accueil", "/"], ["Blog", "/blog"], [a.titre, `/blog/${a.slug}`]])],
});
export const donneesBlog = () => ({ "@context": "https://schema.org", "@graph": [fil([["Accueil", "/"], ["Blog", "/blog"]])] });
