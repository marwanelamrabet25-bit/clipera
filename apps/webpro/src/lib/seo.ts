import type { Metadata } from "next";
import { SITE_URL, activeSocials, brand, contact, founder, founderIsComplete, location, serviceArea } from "@/config/site";
import { offerById, visibleOffers, type Offer } from "@/config/offers";

export const abs = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

type PageMeta = {
  /** Title complet (≤ 60 caractères recommandés). Le nom de l'agence est ajouté par le gabarit sauf si `absoluteTitle`. */
  title: string;
  absoluteTitle?: boolean;
  description: string;
  path: string;
  /** Image Open Graph spécifique (sinon : image générée pour la route). */
  noindex?: boolean;
  /** Pages sans image de partage propre (pas de fichier opengraph-image dans leur dossier) : image générale du site. */
  defaultImage?: boolean;
};

/** Construit les métadonnées d'une page : title unique, description, canonical, Open Graph. */
export function pageMetadata({ title, absoluteTitle, description, path, noindex, defaultImage }: PageMeta): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${brand.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    // Une image déclarée ici remplace celle du fichier opengraph-image de la page : n'ajouter l'image générale
    // (app/opengraph-image.tsx) qu'aux pages qui n'ont pas la leur.
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: brand.name,
      locale: "fr_FR",
      type: "website",
      ...(defaultImage
        ? {
            images: [
              {
                url: "/opengraph-image",
                width: 1200,
                height: 630,
                alt: `${brand.name} — agence web à Pierrefontaine-les-Varans, Doubs`,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(defaultImage ? { images: ["/opengraph-image"] } : {}),
    },
    // Clé absente (et non `undefined`) quand la page est indexable : la règle du layout racine s'applique.
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/* ─── Données structurées (JSON-LD) ───────────────────────────────────── */

export const ORG_ID = `${SITE_URL}/#organisation`;
export const WEBSITE_ID = `${SITE_URL}/#site`;
export const OFFERS_ID = `${SITE_URL}/tarifs#offres`;

/**
 * Zone desservie : le département entier, quelques communes citées comme repères (sans rayon, sans limite),
 * et la France pour les projets menés à distance.
 * Les communes sont rattachées au Doubs pour lever toute ambiguïté d'homonymie.
 */
export function areaServedJsonLd() {
  const doubs = {
    "@type": "AdministrativeArea",
    name: location.department,
    containedInPlace: { "@type": "AdministrativeArea", name: location.region },
  };
  return [
    doubs,
    { "@type": "Place", name: "Haut-Doubs", containedInPlace: { "@type": "AdministrativeArea", name: location.department } },
    ...serviceArea.towns.map((name) => ({
      "@type": "City",
      name,
      containedInPlace: { "@type": "AdministrativeArea", name: location.department },
    })),
    { "@type": "Country", name: location.country },
  ];
}

/**
 * Entité principale : `Organization`, avec les seules informations réellement publiées (nom, commune, téléphone, email).
 * Google réserve `LocalBusiness` et ses sous-types aux établissements dont l'adresse est publique :
 * le type devient `ProfessionalService` tout seul le jour où `location.streetAddress` est renseigné dans `config/site.ts`.
 * Aucun horaire, aucune note ni aucun avis ne sont déclarés : ils n'existent pas.
 * Réseaux sociaux (`sameAs`) et fondateur : ajoutés automatiquement dès qu'ils sont renseignés.
 */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": location.streetAddress ? "ProfessionalService" : "Organization",
    "@id": ORG_ID,
    name: brand.name,
    alternateName: brand.shortName,
    slogan: brand.tagline,
    description: brand.description,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: abs(brand.logo.icon512), width: 512, height: 512 },
    image: abs("/opengraph-image"),
    email: contact.email,
    telephone: contact.phoneE164,
    address: {
      "@type": "PostalAddress",
      addressLocality: location.locality,
      postalCode: location.postalCode,
      addressRegion: location.region,
      addressCountry: location.countryCode,
      ...(location.streetAddress ? { streetAddress: location.streetAddress } : {}),
    },
    areaServed: areaServedJsonLd(),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: contact.phoneE164,
      email: contact.email,
      availableLanguage: "French",
      areaServed: location.countryCode,
    },
    hasOfferCatalog: { "@id": OFFERS_ID },
    knowsLanguage: "fr",
    knowsAbout: [
      "Création de sites internet",
      "Sites vitrines",
      "Référencement naturel de base",
      "Gestion des réseaux sociaux",
      "Montage vidéo et Reels",
      "Création de visuels",
    ],
    ...(activeSocials.length ? { sameAs: activeSocials.map((s) => s.url) } : {}),
    ...(founderIsComplete() && founder.name
      ? { founder: { "@type": "Person", name: founder.name, ...(founder.role ? { jobTitle: founder.role } : {}) } }
      : {}),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: brand.name,
    // Noms alternatifs que Google peut utiliser comme « nom du site » dans ses résultats.
    alternateName: [brand.shortName, new URL(SITE_URL).hostname.replace(/^www\./, "")],
    description: brand.description,
    inLanguage: "fr-FR",
    publisher: { "@id": ORG_ID },
  };
}

/** Page « typée » (À propos, Contact, liste d'articles) rattachée au site et à l'agence. */
export function webPageJsonLd(p: {
  type: "AboutPage" | "ContactPage" | "CollectionPage" | "WebPage";
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": p.type,
    "@id": `${abs(p.path)}#page`,
    url: abs(p.path),
    name: p.name,
    description: p.description,
    inLanguage: "fr-FR",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORG_ID },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Accueil", path: "/" }, ...items].map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  };
}

/** Offre au format schema.org : chaque ligne de facturation garde sa périodicité (unique / mensuelle). */
function offerSchema(o: Offer) {
  return {
    "@type": "Offer",
    name: o.name,
    description: o.description,
    url: abs("/tarifs"),
    priceCurrency: "EUR",
    seller: { "@id": ORG_ID },
    areaServed: { "@type": "AdministrativeArea", name: location.department },
    priceSpecification: o.billing.map((l) =>
      l.period === "once"
        ? {
            "@type": "PriceSpecification",
            name: l.label,
            price: l.amount.toFixed(2),
            priceCurrency: "EUR",
          }
        : {
            "@type": "UnitPriceSpecification",
            name: l.label,
            price: l.amount.toFixed(2),
            priceCurrency: "EUR",
            unitCode: "MON",
            referenceQuantity: {
              "@type": "QuantitativeValue",
              value: 1,
              unitCode: "MON",
            },
          },
    ),
  };
}

export function offerCatalogJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    "@id": OFFERS_ID,
    name: `Offres ${brand.name}`,
    url: abs("/tarifs"),
    itemListElement: visibleOffers().map(offerSchema),
  };
}

export function serviceJsonLd(s: {
  name: string;
  description: string;
  path: string;
  serviceType: string;
  offerIds?: Offer["id"][];
}) {
  const offers = (s.offerIds ?? []).map(offerById).filter((o) => o.visible);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${abs(s.path)}#service`,
    name: s.name,
    serviceType: s.serviceType,
    description: s.description,
    url: abs(s.path),
    provider: { "@id": ORG_ID },
    areaServed: areaServedJsonLd(),
    audience: {
      "@type": "BusinessAudience",
      audienceType: "Entreprises, artisans, commerçants et indépendants",
    },
    availableChannel: {
      "@type": "ServiceChannel",
      servicePhone: { "@type": "ContactPoint", telephone: contact.phoneE164, contactType: "customer service" },
      serviceUrl: abs("/contact"),
    },
    inLanguage: "fr-FR",
    ...(offers.length ? { offers: offers.map(offerSchema) } : {}),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: { "@type": "Answer", text: it.a },
    })),
  };
}
