import "server-only";
import { POTENTIAL_THRESHOLDS, type CompanyListQuery, type CompanyListRow } from "@/domain/search/list-query";
import type { Db } from "@/server/supabase/server";

export const LIST_COLUMNS =
  "id, name, legal_name, siret, category_label, category_slug, naf_label, city, postal_code, department_code, latitude, longitude, phone, email, website_url, website_domain, website_status, social_count, mobile_friendly, score, score_site_creation, score_redesign, score_social, admin_status, prospect_id, status_id, status_key, status_label, status_color, status_kind, is_favorite, do_not_contact, commercial_opposition, priority, last_contact_at, next_follow_up_at, saved_at, first_seen_at";

export type { CompanyListRow } from "@/domain/search/list-query";

// Le constructeur de requêtes Supabase est générique ; on applique les filtres sur une interface minimale.
type Filterable = {
  eq(col: string, v: unknown): Filterable;
  neq(col: string, v: unknown): Filterable;
  is(col: string, v: null | boolean): Filterable;
  not(col: string, op: string, v: unknown): Filterable;
  in(col: string, v: readonly unknown[]): Filterable;
  gte(col: string, v: unknown): Filterable;
  lte(col: string, v: unknown): Filterable;
  or(filter: string): Filterable;
  ilike(col: string, pattern: string): Filterable;
};

export function applyListFilters<T>(query: T, f: CompanyListQuery): T {
  let q = query as unknown as Filterable;
  if (f.q) {
    const digits = f.q.replace(/\s/g, "");
    if (/^\d{9}$|^\d{14}$/.test(digits)) q = q.or(`siret.eq.${digits},siren.eq.${digits.slice(0, 9)}`);
    else {
      const safe = f.q.replace(/[%_,().\\*]/g, " ").trim();
      if (safe) q = q.or(`name.ilike.%${safe}%,legal_name.ilike.%${safe}%,city.ilike.%${safe}%`);
    }
  }
  switch (f.website) {
    case "with":
      q = q.not("website_url", "is", null);
      break;
    case "without":
      q = q.in("website_status", ["none_found"]);
      break;
    case "reachable":
    case "unreachable":
    case "unknown":
      q = q.eq("website_status", f.website);
      break;
  }
  if (f.phone) q = q.eq("has_phone", true);
  if (f.email) q = q.eq("has_email", true);
  if (f.joignable) q = q.or("has_phone.eq.true,has_email.eq.true,social_count.gte.1");
  if (f.social === "with") q = q.gte("social_count", 1);
  if (f.social === "without") q = q.eq("social_count", 0);
  if (f.notMobile) q = q.eq("mobile_friendly", false);
  if (f.limited) q = q.in("website_status", ["none_found", "unreachable"]).lte("social_count", 1);
  for (const p of f.potential) {
    const col = p === "site_creation" ? "score_site_creation" : p === "redesign" ? "score_redesign" : "score_social";
    q = q.gte(col, POTENTIAL_THRESHOLDS[p]);
  }
  if (f.minScore > 0) q = q.gte("score", f.minScore);
  if (!f.showBlocked) q = q.or("do_not_contact.is.null,do_not_contact.eq.false").eq("commercial_opposition", false);
  if (f.statut) q = q.eq("status_key", f.statut);
  if (f.secteur) q = q.eq("category_slug", f.secteur);
  if (f.dep) q = q.eq("department_code", f.dep);
  if (f.vue === "suivis") q = q.not("prospect_id", "is", null);
  if (f.vue === "decouvertes") q = q.is("prospect_id", null);
  if (f.favoris) q = q.eq("is_favorite", true);
  if (f.actives) q = q.neq("admin_status", "closed");
  return q as unknown as T;
}

/** Téléphone d'abord (sauf tri alphabétique), puis le tri choisi, puis l'identifiant pour une pagination stable. */
type Orderable<Q> = { order(col: string, opts: { ascending: boolean; nullsFirst?: boolean }): Q };
function ordered<Q extends Orderable<Q>>(q: Q, f: CompanyListQuery, sort: string): Q {
  let out = q;
  if (f.contact === "premier" && sort !== "name") out = out.order("has_phone", { ascending: false });
  return out.order(sort, { ascending: f.dir === "asc", nullsFirst: false }).order("id", { ascending: true });
}

/** Liste paginée (pagination serveur, total exact) depuis company_overview ou les résultats d'une recherche. */
export async function listCompanies(db: Db, f: CompanyListQuery, opts: { jobId?: string; companyIds?: string[]; listId?: string } = {}): Promise<{ rows: CompanyListRow[]; total: number }> {
  const from = (f.page - 1) * f.size;
  let sort: string = f.sort;
  if (sort === "distance_km" && !opts.jobId) sort = "score";
  if (opts.jobId) {
    let q = db.from("search_result_overview").select(`${LIST_COLUMNS}, distance_km, providers`, { count: "exact" }).eq("job_id", opts.jobId);
    q = applyListFilters(q, f);
    const { data, count, error } = await ordered(q, f, sort).range(from, from + f.size - 1);
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as unknown as CompanyListRow[], total: count ?? 0 };
  }
  if (opts.listId) {
    // Entreprises d'une liste : vue dédiée (mêmes colonnes + list_id), sans passer d'identifiants dans l'URL.
    let lq = db.from("list_item_overview").select(LIST_COLUMNS, { count: "exact" }).eq("list_id", opts.listId);
    lq = applyListFilters(lq, f);
    const lsort = sort === "saved_at" ? "added_at" : sort;
    const { data, count, error } = await ordered(lq, f, lsort).range(from, from + f.size - 1);
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as unknown as CompanyListRow[], total: count ?? 0 };
  }
  let q = db.from("company_overview").select(LIST_COLUMNS, { count: "exact" });
  if (opts.companyIds) q = q.in("id", opts.companyIds.length ? opts.companyIds : ["00000000-0000-0000-0000-000000000000"]);
  q = applyListFilters(q, f);
  const { data, count, error } = await ordered(q, f, sort).range(from, from + f.size - 1);
  if (error) throw new Error(error.message);
  return { rows: (data ?? []) as unknown as CompanyListRow[], total: count ?? 0 };
}
