import type { SocialNetwork } from "@/domain/normalize/contact";

export type Provider = "sirene" | "osm" | "website" | "insee" | "manual";
export type AdminStatus = "active" | "closed" | "unknown";
export type WebsiteStatus = "unknown" | "none_found" | "found" | "reachable" | "unreachable";
export type Confidence = "high" | "medium" | "low";

/** Enregistrement normalisé produit par un connecteur (une ligne = un établissement selon la source). */
export type NormalizedRecord = {
  provider: "sirene" | "osm";
  externalId: string;
  sourceUrl: string;
  fetchedAt: string;

  siret?: string;
  siren?: string;
  osmId?: string;

  name: string;
  legalName?: string;
  brandName?: string;

  nafCode?: string;
  nafLabel?: string;
  osmTags?: string[];
  categorySlug?: string;
  categoryLabel?: string;

  addressLine?: string;
  postalCode?: string;
  city?: string;
  cityCode?: string;
  departmentCode?: string;
  regionCode?: string;
  lat?: number;
  lon?: number;

  adminStatus: AdminStatus;
  creationDate?: string;
  isHeadquarters?: boolean;
  employeeRange?: string;
  legalFormCode?: string;
  isSoleTrader?: boolean;
  commercialOpposition?: boolean;

  website?: { url: string; domain: string };
  /** URL indiquée comme « site » mais qui est en fait un réseau social ou un annuaire. */
  websiteNotOfficial?: { url: string; kind: "social" | "directory" };
  phones: string[]; // E.164
  emails: string[];
  socials: Array<{ network: SocialNetwork; url: string; handle: string | null }>;

  /** Extrait de la réponse brute, conservé pour la traçabilité. */
  payload: Record<string, unknown>;
  distanceKm?: number;
};

/** Champs d'une fiche entreprise utiles au rapprochement. */
export type MatchCandidate = {
  id: string;
  siret: string | null;
  osm_id: string | null;
  name: string;
  legal_name: string | null;
  brand_name: string | null;
  address_normalized: string;
  postal_code: string | null;
  city_code: string | null;
  latitude: number | null;
  longitude: number | null;
  website_domain: string | null;
  phone: string | null;
};
