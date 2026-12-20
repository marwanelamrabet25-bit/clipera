/**
 * Fusion d'un enregistrement de source dans une fiche entreprise, selon une politique par champ :
 *  - SIRENE fait foi pour l'identité légale (SIRET, dénomination, NAF, état administratif, adresse officielle) ;
 *  - OpenStreetMap fait foi pour la position exacte du lieu et le nom affiché sur l'enseigne ;
 *  - une valeur existante n'est jamais effacée par une absence d'information.
 * Pur et testable.
 */
import { getCategory } from "@/domain/categories/catalog";
import { normalizeAddress } from "@/domain/normalize/contact";
import { normalizeName } from "@/domain/normalize/text";
import { computeScore, type AuditFacts } from "@/domain/scoring/score";
import type { Tables } from "@/server/supabase/database.types";
import type { AdminStatus, NormalizedRecord, WebsiteStatus } from "./types";

export type CompanyRow = Tables<"companies">;

export function emptyCompanyRow(id: string, now: string): CompanyRow {
  return {
    id,
    siret: null,
    siren: null,
    osm_id: null,
    name: "",
    legal_name: null,
    brand_name: null,
    name_normalized: "",
    naf_code: null,
    naf_label: null,
    category_slug: null,
    category_label: null,
    osm_tags: [],
    address_line: null,
    postal_code: null,
    city: null,
    city_code: null,
    department_code: null,
    region_code: null,
    address_normalized: "",
    latitude: null,
    longitude: null,
    admin_status: "unknown",
    creation_date: null,
    is_headquarters: null,
    employee_range: null,
    legal_form_code: null,
    is_sole_trader: null,
    commercial_opposition: false,
    website_url: null,
    website_domain: null,
    website_status: "unknown",
    phone: null,
    email: null,
    has_phone: false,
    has_email: false,
    social_count: 0,
    mobile_friendly: null,
    score: null,
    score_site_creation: null,
    score_redesign: null,
    score_social: null,
    score_seo: null,
    score_communication: null,
    score_details: null,
    score_version: null,
    scored_at: null,
    last_audit_at: null,
    last_enriched_at: null,
    first_seen_at: now,
    last_seen_at: now,
    created_at: now,
    updated_at: now,
  };
}

const pick = <T>(authoritative: boolean, incoming: T | undefined | null, current: T | null): T | null =>
  authoritative ? (incoming ?? current) : (current ?? incoming ?? null);

/** Applique un enregistrement de source à une fiche (nouvelle ou existante). */
export function mergeRecordIntoRow(row: CompanyRow, rec: NormalizedRecord, now: string): CompanyRow {
  const sirene = rec.provider === "sirene";
  const osm = rec.provider === "osm";
  const hadOsm = Boolean(row.osm_id);
  const next: CompanyRow = { ...row };

  next.siret = row.siret ?? rec.siret ?? null;
  next.siren = row.siren ?? rec.siren ?? null;
  next.osm_id = row.osm_id ?? rec.osmId ?? null;

  // Nom affiché : enseigne relevée sur le terrain (OSM) > enseigne déclarée (SIRENE) > dénomination.
  if (!row.name) next.name = rec.name;
  else if (osm) next.name = rec.name;
  else if (sirene && !hadOsm && rec.brandName) next.name = rec.brandName;
  next.legal_name = pick(sirene, rec.legalName, row.legal_name);
  next.brand_name = row.brand_name ?? rec.brandName ?? null;

  next.naf_code = pick(sirene, rec.nafCode, row.naf_code);
  next.naf_label = pick(sirene, rec.nafLabel, row.naf_label);
  if (!row.category_slug && rec.categorySlug) {
    next.category_slug = rec.categorySlug;
    next.category_label = rec.categoryLabel ?? getCategory(rec.categorySlug)?.label ?? null;
  }
  if (rec.osmTags?.length) next.osm_tags = [...new Set([...row.osm_tags, ...rec.osmTags])];

  // Adresse officielle (SIRENE) prioritaire ; OSM complète seulement.
  const takeAddress = sirene ? Boolean(rec.addressLine || rec.postalCode) : !row.address_line && !row.postal_code;
  if (takeAddress) {
    next.address_line = rec.addressLine ?? row.address_line;
    next.postal_code = rec.postalCode ?? row.postal_code;
    next.city = rec.city ?? row.city;
  }
  next.city_code = pick(sirene, rec.cityCode, row.city_code);
  next.department_code = pick(sirene, rec.departmentCode, row.department_code);
  next.region_code = pick(sirene, rec.regionCode, row.region_code);

  // Position : le point OSM est relevé sur le lieu ; SIRENE est une adresse géocodée.
  if (rec.lat != null && rec.lon != null && (osm || row.latitude == null || row.longitude == null)) {
    next.latitude = rec.lat;
    next.longitude = rec.lon;
  }

  if (sirene) {
    next.admin_status = rec.adminStatus;
    next.creation_date = rec.creationDate ?? row.creation_date;
    next.is_headquarters = rec.isHeadquarters ?? row.is_headquarters;
    next.employee_range = rec.employeeRange ?? row.employee_range;
    next.legal_form_code = rec.legalFormCode ?? row.legal_form_code;
    next.is_sole_trader = rec.isSoleTrader ?? row.is_sole_trader;
    next.commercial_opposition = row.commercial_opposition || Boolean(rec.commercialOpposition);
  }

  if (!row.website_url && rec.website) {
    next.website_url = rec.website.url;
    next.website_domain = rec.website.domain;
  }
  next.phone = row.phone ?? rec.phones[0] ?? null;
  next.email = row.email ?? rec.emails[0] ?? null;

  next.name_normalized = normalizeName(next.name);
  next.address_normalized = normalizeAddress(next.address_line, next.postal_code);
  next.last_seen_at = now;
  return next;
}

/**
 * Statut du site, sans jamais conclure à une absence prouvée :
 *  - un site connu garde son statut mesuré (joignable / injoignable) ou devient « trouvé » ;
 *  - « aucun site trouvé » seulement si une source qui publie les sites (OSM, analyse) a été consultée ;
 *  - sinon « inconnu » (SIRENE ne contient pas les sites web).
 */
export function deriveWebsiteStatus(row: Pick<CompanyRow, "website_url" | "website_status">, sources: readonly string[]): WebsiteStatus {
  const current = row.website_status as WebsiteStatus;
  if (row.website_url) return current === "reachable" || current === "unreachable" ? current : "found";
  if (sources.includes("osm") || sources.includes("website")) return "none_found";
  return "unknown";
}

export type ScoringContext = {
  sources: string[];
  socialNetworks: string[];
  audit: AuditFacts | null;
  websiteIsSocialOnly: boolean;
  now?: Date;
};

/** Recalcule les champs dérivés (statut du site, compteurs) et le score d'une fiche. */
export function finalizeRow(row: CompanyRow, ctx: ScoringContext): CompanyRow {
  const next = { ...row };
  next.website_status = deriveWebsiteStatus(next, ctx.sources);
  next.has_phone = Boolean(next.phone);
  next.has_email = Boolean(next.email);
  next.social_count = new Set(ctx.socialNetworks).size;
  const visual = next.category_slug ? Boolean(getCategory(next.category_slug)?.visual) : false;
  const r = computeScore({
    adminStatus: next.admin_status as AdminStatus,
    websiteStatus: next.website_status as WebsiteStatus,
    websiteIsSocialOnly: ctx.websiteIsSocialOnly,
    audit: ctx.audit,
    hasPhone: next.has_phone,
    hasEmail: next.has_email,
    socialNetworks: [...new Set(ctx.socialNetworks)],
    sources: [...new Set(ctx.sources)],
    visualSector: visual,
    commercialOpposition: next.commercial_opposition,
    now: ctx.now,
  });
  next.score = r.score;
  next.score_site_creation = r.subscores.siteCreation;
  next.score_redesign = r.subscores.redesign;
  next.score_social = r.subscores.social;
  next.score_seo = r.subscores.seo;
  next.score_communication = r.subscores.communication;
  next.score_details = { reasons: r.reasons, limits: r.limits, inputs: { websiteIsSocialOnly: ctx.websiteIsSocialOnly, sources: [...new Set(ctx.sources)] } };
  next.score_version = r.version;
  next.scored_at = (ctx.now ?? new Date()).toISOString();
  return next;
}

/** Faits d'audit utilisés par le score, à partir d'une ligne digital_audits. */
export function auditFactsFromRow(a: Tables<"digital_audits"> | null | undefined): AuditFacts | null {
  if (!a) return null;
  return {
    outcome: a.outcome as AuditFacts["outcome"],
    https: a.https,
    hasViewport: a.has_viewport,
    responseMs: a.response_ms,
    title: a.title,
    metaDescription: a.meta_description,
    h1Count: a.h1_count,
    hasContactForm: a.has_contact_form,
    phonesFound: a.phones_found,
    emailsFound: a.emails_found,
    hasLocalInfo: a.has_local_info,
    copyrightYear: a.copyright_year,
    analyzedAt: a.analyzed_at,
  };
}
