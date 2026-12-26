import "server-only";
import type { Session } from "./session";
import { like, PAGE_SIZE, type ListParams, type SP } from "./list-params";
import { addMonths, parisDate, parisToUtc } from "./format";
import { UserError } from "./action";

// Requêtes de listes, communes aux tableaux et à l'export. La RLS filtre ; organization_id cible l'espace actif.
const LIMIT = 5000; // PostgREST plafonne à 1000 lignes par requête : l'export lit par lots
const range = (p: ListParams) => { const n = PAGE_SIZE; return [(p.page - 1) * n, p.page * n - 1] as const; };
type Page<T> = { rows: T[]; total: number };
async function run<T>(p: ListParams, build: () => { range: (a: number, b: number) => PromiseLike<{ data: T[] | null; count: number | null; error: { message: string; code?: string } | null }> }): Promise<Page<T>> {
  if (!p.all) { const [a, b] = range(p); const r = await build().range(a, b); if (r.error && r.error.code !== "PGRST103") throw new UserError(r.error.message); return { rows: r.data ?? [], total: r.count ?? 0 }; }
  const rows: T[] = [];
  for (let i = 0; i < LIMIT; i += 1000) { const r = await build().range(i, i + 999); if (r.error) throw new UserError(r.error.message); rows.push(...(r.data ?? [])); if ((r.data?.length ?? 0) < 1000) break; }
  return { rows, total: rows.length };
}
const pick = (p: ListParams, allowed: Record<string, string>, def: [string, boolean]): [string, { ascending: boolean; nullsFirst: boolean }] => { const c = p.sort ? allowed[p.sort] : undefined; return c ? [c, { ascending: p.asc, nullsFirst: false }] : [def[0], { ascending: def[1], nullsFirst: false }]; };

export const listContacts = (s: Session, p: ListParams, before?: string | null) => run(p, () => {
  let r = s.db.from("contacts").select("id, civility, first_name, last_name, display_name, company, email, phone, address, postal_code, city, source, status, assigned_to, contact_preference, last_contact_at, archived_at, created_at, contact_roles(role), buyer_criteria(budget_max, is_active), filtre:contact_roles!inner(role)".replace(p.f.role?.length ? "" : ", filtre:contact_roles!inner(role)", "") as "id, civility, first_name, last_name, display_name, company, email, phone, address, postal_code, city, source, status, assigned_to, contact_preference, last_contact_at, archived_at, created_at, contact_roles(role), buyer_criteria(budget_max, is_active)", { count: "exact" }).eq("organization_id", s.org).is("anonymized_at", null);
  r = p.f.archives?.length ? r.not("archived_at", "is", null) : r.is("archived_at", null);
  if (p.q.trim()) r = r.like("search_text", like(p.q)); if (p.f.role?.length) r = r.in("filtre.role" as never, p.f.role as never);
  if (p.f.statut?.length) r = r.in("status", p.f.statut); if (p.f.responsable?.length) r = r.in("assigned_to", p.f.responsable);
  if (before) r = r.or(`last_contact_at.lt.${before},and(last_contact_at.is.null,created_at.lt.${before})`);
  return r.order(...pick(p, { nom: "sort_name", ville: "city", statut: "status", echange: "last_contact_at", cree: "created_at" }, ["created_at", false])).order("id");
});
export type ContactRow = Awaited<ReturnType<typeof listContacts>>["rows"][number];

export const listProperties = (s: Session, p: ListParams) => run(p, () => {
  const base = "id, reference, title, type, address, postal_code, city, price, surface, land_surface, rooms, bedrooms, dpe, listed_at, archived_at, created_at, assigned_to, status_id, property_statuses!inner(label, category), owner:contacts!properties_owner_id_organization_id_fkey(id, display_name), property_photos(storage_path, position)";
  let r = s.db.from("properties").select(base as typeof base, { count: "exact" }).eq("organization_id", s.org).order("position", { referencedTable: "property_photos" }).limit(1, { referencedTable: "property_photos" });
  r = p.f.archives?.length ? r.not("archived_at", "is", null) : r.is("archived_at", null);
  if (p.q.trim()) r = r.like("search_text", like(p.q)); if (p.f.type?.length) r = r.in("type", p.f.type); if (p.f.statut?.length) r = r.in("status_id", p.f.statut); if (p.f.categorie?.length) r = r.in("property_statuses.category", p.f.categorie);
  if (p.f.responsable?.length) r = r.in("assigned_to", p.f.responsable);
  const [lo, hi] = (p.f.prix?.[0] ?? "").split("-").map(Number); if (lo) r = r.gte("price", lo); if (hi) r = r.lte("price", hi);
  const surf = Number(p.f.surface?.[0]); if (surf) r = r.gte("surface", surf);
  return r.order(...pick(p, { reference: "reference", ville: "city", prix: "price", surface: "surface", cree: "created_at", vente: "listed_at" }, ["created_at", false])).order("id");
});
export type PropertyRow = Awaited<ReturnType<typeof listProperties>>["rows"][number];

export const listMandates = (s: Session, p: ListParams, today: string) => run(p, () => {
  let r = s.db.from("mandates").select("id, number, type, status, signed_at, ends_at, price, fee_amount, fee_percent, fee_payer, off_premises, registered_at, closed_at, register_snapshot, assigned_to, contacts!inner(id, display_name, search_text), properties(id, title, type, city, address, postal_code)", { count: "exact" }).eq("organization_id", s.org);
  const st = p.f.statut ?? []; if (st[0] === "echu") r = r.eq("status", "actif").lt("ends_at", today); else if (st.length) r = r.in("status", st);
  if (p.f.type?.length) r = r.in("type", p.f.type); if (p.f.responsable?.length) r = r.in("assigned_to", p.f.responsable);
  if (p.q.trim()) { if (/^\d+$/.test(p.q.trim())) r = r.eq("number", Number(p.q.trim())); else r = r.like("contacts.search_text", like(p.q)); }
  return r.order(...pick(p, { numero: "number", signature: "signed_at", echeance: "ends_at", prix: "price" }, ["created_at", false])).order("id");
});
export type MandateRow = Awaited<ReturnType<typeof listMandates>>["rows"][number];

export const listTransactions = (s: Session, p: ListParams) => run(p, () => {
  let r = s.db.from("transactions").select("id, title, status, stage_id, price, offer_amount, fee_amount, offer_date, compromis_date, loan_deadline, deed_date, stage_changed_at, created_at, assigned_to, pipeline_stages(label, kind), properties(id, title, type, city), transaction_parties(role, contacts(id, display_name))", { count: "exact" }).eq("organization_id", s.org);
  if (p.q.trim()) r = r.ilike("title", `%${p.q.trim().replace(/[%_\\]/g, " ").split(/\s+/).join("%")}%`); if (p.f.etape?.length) r = r.in("stage_id", p.f.etape); if (p.f.statut?.length) r = r.in("status", p.f.statut); if (p.f.responsable?.length) r = r.in("assigned_to", p.f.responsable);
  return r.order(...pick(p, { nom: "title", prix: "price", honoraires: "fee_amount", acte: "deed_date", etape: "stage_changed_at" }, ["created_at", false])).order("id");
});
export type TransactionRow = Awaited<ReturnType<typeof listTransactions>>["rows"][number];

export const listDocuments = (s: Session, p: ListParams) => run(p, () => {
  let r = s.db.from("documents").select("id, name, category, mime_type, size_bytes, visibility, created_at, uploaded_by, contact_id, property_id, mandate_id, transaction_id, contacts(id, display_name), properties(id, title, type, city), mandates(id, number), transactions(id, title)", { count: "exact" }).eq("organization_id", s.org);
  if (p.q.trim()) r = r.like("search_text", like(p.q)); if (p.f.categorie?.length) r = r.in("category", p.f.categorie);
  return r.order(...pick(p, { nom: "name", date: "created_at", taille: "size_bytes" }, ["created_at", false])).order("id");
});
export type DocumentRow = Awaited<ReturnType<typeof listDocuments>>["rows"][number];

export const listVisits = (s: Session, p: ListParams, now: string) => run(p, () => {
  let r = s.db.from("visits").select("id, status, scheduled_at, started_at, ended_at, assigned_to, contacts(id, display_name, phone), properties(id, title, type, city, address), visit_reports(interest, next_action, comments)", { count: "exact" }).eq("organization_id", s.org);
  const v = p.f.vue?.[0] ?? "a-venir";
  if (v === "a-venir") r = r.gte("scheduled_at", now).in("status", ["planifiee", "en_cours"]); if (v === "a-rediger") r = r.lt("scheduled_at", now).neq("status", "annulee").is("visit_reports", null); if (v === "realisees") r = r.eq("status", "terminee").not("visit_reports", "is", null); if (v === "annulees") r = r.eq("status", "annulee");
  if (p.f.responsable?.length) r = r.in("assigned_to", p.f.responsable);
  return r.order(...pick(p, { date: "scheduled_at" }, ["scheduled_at", v === "a-venir"])).order("id");
});
export type VisitRow = Awaited<ReturnType<typeof listVisits>>["rows"][number];

/** Limite de conservation choisie par l'agence : au-delà, une fiche sans échange est proposée au tri. */
export const retentionLimit = async (s: Session, sp: SP) => { if (!sp.a_trier) return null; const { data } = await s.db.from("organizations").select("retention_months").eq("id", s.org).single(); return parisToUtc(addMonths(parisDate(), -(data?.retention_months ?? 36))).toISOString(); };
