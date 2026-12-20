/**
 * Cible commerciale : commerces, artisans et indépendants locaux susceptibles d'acheter un site web.
 *
 * - « Toutes les activités » ne veut plus dire « tout le registre » : seuls les secteurs de l'univers local sont
 *   interrogés (le registre SIRENE contient aussi des SCI, mairies, écoles, associations, exploitations agricoles,
 *   holdings… qui ne sont pas des prospects).
 * - Quels que soient les secteurs choisis, certaines structures sont toujours écartées : administrations et
 *   organismes publics, associations, syndicats et fondations, sociétés civiles immobilières ou agricoles.
 * - Certaines activités sont écartées sauf si un secteur choisi les demande explicitement (ex. « Producteurs »).
 */
import { CATEGORIES, categoriesBySlugs, type Category } from "./catalog";

/** Secteurs du catalogue hors univers local (sélectionnables explicitement, jamais inclus par « Toutes les activités »). */
export const NON_LOCAL_SLUGS: ReadonlySet<string> = new Set([
  "cafeteria", // restauration collective
  "producteur", // exploitations agricoles (rarement de la vente directe)
  "promoteur",
  "conseil",
  "informatique_services",
  "securite",
  "services_domicile",
  "garde_enfants",
  "transport_marchandises",
  "industrie_metal",
  "industrie_bois",
  "agroalimentaire",
  "plasturgie_chimie",
]);

export const LOCAL_CATEGORIES: readonly Category[] = CATEGORIES.filter((c) => !NON_LOCAL_SLUGS.has(c.slug));
export const LOCAL_CATEGORY_SLUGS: readonly string[] = LOCAL_CATEGORIES.map((c) => c.slug);

/**
 * Activités écartées sauf demande explicite d'un secteur : agriculture et forêt, énergie, eau et déchets, génie civil,
 * finance et holdings, location immobilière (SCI), administration, enseignement scolaire et supérieur, action sociale,
 * bibliothèques et musées, organisations associatives, ménages, organismes extraterritoriaux.
 */
const OFF_TARGET_NAF_DIVISIONS = new Set(["01", "02", "03", "05", "06", "07", "08", "09", "35", "36", "37", "38", "39", "42", "64", "65", "84", "87", "88", "91", "94", "97", "98", "99"]);
const OFF_TARGET_NAF_CODES = new Set(["68.20A", "68.20B", "70.10Z", "66.11Z", "66.12Z", "66.30Z", "85.10Z", "85.20Z", "85.31Z", "85.32Z", "85.41Z", "85.42Z", "47.91A", "47.91B", "47.99A", "47.99B"]);

export function isOffTargetNaf(naf: string | null | undefined): boolean {
  if (!naf) return false;
  return OFF_TARGET_NAF_DIVISIONS.has(naf.slice(0, 2)) || OFF_TARGET_NAF_CODES.has(naf);
}

/**
 * Catégories juridiques (nomenclature INSEE) jamais prospectées : indivisions, personnes morales de droit public,
 * organismes privés spécialisés (mutuelles, comités, ordres), syndicats de copropriété, associations, fondations,
 * sociétés civiles immobilières, agricoles ou de crédit.
 */
const OFF_TARGET_LEGAL_PREFIXES = ["21", "4", "7", "8", "9", "61", "63", "64"];
const OFF_TARGET_LEGAL_CODES = new Set(["6521", "6532", "6533", "6534", "6535", "6536", "6537", "6538", "6539", "6540", "6541", "6542", "6543", "6544", "6588", "6595", "6596", "6597", "6598", "6599"]);

export function isOffTargetLegalForm(code: string | null | undefined): boolean {
  if (!code || !/^\d{4}$/.test(code)) return false;
  return OFF_TARGET_LEGAL_CODES.has(code) || OFF_TARGET_LEGAL_PREFIXES.some((p) => code.startsWith(p));
}

/** Libellé court du motif d'exclusion, pour le détail d'une recherche. */
export function offTargetReason(naf: string | null | undefined, legalForm: string | null | undefined, explicitCategories: readonly string[] = []): string | null {
  if (isOffTargetLegalForm(legalForm)) return "structure non commerciale (public, association, SCI…)";
  if (isOffTargetNaf(naf)) {
    const explicit = naf ? categoriesBySlugs(explicitCategories).some((c) => c.naf.includes(naf)) : false;
    if (!explicit) return "activité hors cible";
  }
  return null;
}
