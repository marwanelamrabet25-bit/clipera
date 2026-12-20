/**
 * Paramètres de liste d'entreprises (résultats de recherche, base prospects, listes) lus depuis l'URL.
 * Validés et bornés : pagination serveur, tri sur colonnes autorisées uniquement.
 */
import { z } from "zod";

const bool = z
  .enum(["1", "0", "true", "false"])
  .optional()
  .transform((v) => v === "1" || v === "true");

export const SORTS = ["score", "name", "city", "first_seen_at", "saved_at", "last_contact_at", "distance_km", "next_follow_up_at"] as const;

export const CompanyListQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  size: z.coerce.number().int().min(10).max(200).default(50),
  sort: z.enum(SORTS).default("score"),
  dir: z.enum(["asc", "desc"]).default("desc"),
  q: z.string().trim().max(80).optional(),
  website: z.enum(["any", "with", "without", "reachable", "unreachable", "unknown"]).default("any"),
  phone: bool,
  email: bool,
  /** Au moins un moyen de contact trouvé : téléphone, e-mail ou réseau social. */
  joignable: bool,
  /** Entreprises avec téléphone en tête de liste (par défaut), puis le tri choisi. */
  contact: z.enum(["premier", "indifferent"]).default("premier"),
  social: z.enum(["any", "with", "without"]).default("any"),
  notMobile: bool,
  limited: bool,
  potential: z
    .string()
    .optional()
    .transform((s) => (s ? s.split(",").filter((x): x is "site_creation" | "redesign" | "social" => ["site_creation", "redesign", "social"].includes(x)) : [])),
  minScore: z.coerce.number().int().min(0).max(100).default(0),
  showBlocked: bool,
  statut: z.string().regex(/^[a-z0-9_]{2,40}$/).optional(),
  secteur: z.string().regex(/^[a-z0-9_]{2,60}$/).optional(),
  dep: z.string().regex(/^([0-9]{2}|2A|2B|97[0-9])$/).optional(),
  vue: z.enum(["toutes", "decouvertes", "suivis"]).default("toutes"),
  favoris: bool,
  actives: bool,
});
export type CompanyListQuery = z.infer<typeof CompanyListQuery>;

export function parseListQuery(params: URLSearchParams | Record<string, string | string[] | undefined>): CompanyListQuery {
  const obj: Record<string, string> = {};
  if (params instanceof URLSearchParams) params.forEach((v, k) => (obj[k] = v));
  else for (const [k, v] of Object.entries(params)) if (typeof v === "string") obj[k] = v;
  const r = CompanyListQuery.safeParse(obj);
  return r.success ? r.data : CompanyListQuery.parse({});
}

/** Seuils des « potentiels » commerciaux (sous-scores 0–100). */
export const POTENTIAL_THRESHOLDS = { site_creation: 60, redesign: 35, social: 50 } as const;
export const POTENTIAL_LABEL = { site_creation: "Création de site", redesign: "Refonte", social: "Réseaux sociaux" } as const;

/** Construit une chaîne de requête à partir de valeurs (en omettant les défauts). */
export function toQueryString(values: Record<string, string | number | boolean | string[] | undefined | null>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) {
    if (v == null || v === "" || v === false || (Array.isArray(v) && !v.length)) continue;
    p.set(k, Array.isArray(v) ? v.join(",") : v === true ? "1" : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Ligne de liste d'entreprise (vue company_overview / search_result_overview). */
export type CompanyListRow = {
  id: string;
  name: string;
  legal_name: string | null;
  siret: string | null;
  category_label: string | null;
  category_slug: string | null;
  naf_label: string | null;
  city: string | null;
  postal_code: string | null;
  department_code: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
  website_domain: string | null;
  website_status: string | null;
  social_count: number | null;
  mobile_friendly: boolean | null;
  score: number | null;
  score_site_creation: number | null;
  score_redesign: number | null;
  score_social: number | null;
  admin_status: string | null;
  prospect_id: string | null;
  status_id: string | null;
  status_key: string | null;
  status_label: string | null;
  status_color: string | null;
  status_kind: string | null;
  is_favorite: boolean | null;
  do_not_contact: boolean | null;
  commercial_opposition: boolean | null;
  priority: number | null;
  last_contact_at: string | null;
  next_follow_up_at: string | null;
  saved_at: string | null;
  first_seen_at: string | null;
  distance_km?: number | null;
  providers?: string[] | null;
};
