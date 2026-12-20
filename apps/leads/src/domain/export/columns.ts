/**
 * Colonnes d'export (CSV / XLSX). Chaque export peut inclure les sources et dates de vérification.
 * Les valeurs commençant par = + - @ (ou tabulation / retour chariot) sont neutralisées pour éviter
 * l'injection de formules dans les tableurs.
 */
export type ExportRow = {
  id: string;
  name: string | null;
  legal_name: string | null;
  siret: string | null;
  siren: string | null;
  naf_code: string | null;
  naf_label: string | null;
  category_label: string | null;
  address_line: string | null;
  postal_code: string | null;
  city: string | null;
  department_code: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
  website_status: string | null;
  social_count: number | null;
  mobile_friendly: boolean | null;
  score: number | null;
  score_site_creation: number | null;
  score_redesign: number | null;
  score_social: number | null;
  score_seo: number | null;
  admin_status: string | null;
  status_label: string | null;
  priority: number | null;
  last_contact_at: string | null;
  next_follow_up_at: string | null;
  do_not_contact: boolean | null;
  last_audit_at: string | null;
  first_seen_at: string | null;
  last_seen_at: string | null;
  sources?: { provider: string; last_verified_at: string; source_url: string | null }[];
};

const WEBSITE_STATUS: Record<string, string> = {
  unknown: "Inconnu",
  none_found: "Non trouvé",
  found: "Trouvé (non vérifié)",
  reachable: "Accessible",
  unreachable: "Inaccessible lors de la vérification",
};
const ADMIN: Record<string, string> = { active: "Actif", closed: "Fermé", unknown: "Inconnu" };
const PROVIDER: Record<string, string> = { sirene: "SIRENE", osm: "OpenStreetMap", website: "Site officiel", manual: "Saisie manuelle", insee: "INSEE" };

const date = (d: string | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");
const yesNo = (b: boolean | null | undefined) => (b == null ? "Inconnu" : b ? "Oui" : "Non");
const nf = (v: string | number | null | undefined) => (v == null || v === "" ? "Non trouvé" : String(v));

export type ExportColumn = { key: string; label: string; group: "Identité" | "Localisation" | "Contact" | "Digital" | "Commercial" | "Traçabilité"; get: (r: ExportRow) => string | number };

export const EXPORT_COLUMNS: ExportColumn[] = [
  { key: "name", label: "Nom", group: "Identité", get: (r) => r.name ?? "" },
  { key: "legal_name", label: "Dénomination légale", group: "Identité", get: (r) => r.legal_name ?? "" },
  { key: "siret", label: "SIRET", group: "Identité", get: (r) => r.siret ?? "" },
  { key: "siren", label: "SIREN", group: "Identité", get: (r) => r.siren ?? "" },
  { key: "naf", label: "Code NAF", group: "Identité", get: (r) => r.naf_code ?? "" },
  { key: "naf_label", label: "Activité", group: "Identité", get: (r) => r.naf_label ?? "" },
  { key: "category", label: "Secteur", group: "Identité", get: (r) => r.category_label ?? "" },
  { key: "admin_status", label: "Situation administrative", group: "Identité", get: (r) => ADMIN[r.admin_status ?? "unknown"] ?? "Inconnu" },
  { key: "address", label: "Adresse", group: "Localisation", get: (r) => r.address_line ?? "" },
  { key: "postal_code", label: "Code postal", group: "Localisation", get: (r) => r.postal_code ?? "" },
  { key: "city", label: "Ville", group: "Localisation", get: (r) => r.city ?? "" },
  { key: "department", label: "Département", group: "Localisation", get: (r) => r.department_code ?? "" },
  { key: "latitude", label: "Latitude", group: "Localisation", get: (r) => r.latitude ?? "" },
  { key: "longitude", label: "Longitude", group: "Localisation", get: (r) => r.longitude ?? "" },
  { key: "phone", label: "Téléphone", group: "Contact", get: (r) => nf(r.phone) },
  { key: "email", label: "E-mail", group: "Contact", get: (r) => nf(r.email) },
  { key: "website", label: "Site internet", group: "Digital", get: (r) => r.website_url ?? "" },
  { key: "website_status", label: "Statut du site", group: "Digital", get: (r) => WEBSITE_STATUS[r.website_status ?? "unknown"] ?? "Inconnu" },
  { key: "mobile_friendly", label: "Adapté au mobile", group: "Digital", get: (r) => yesNo(r.mobile_friendly) },
  { key: "social_count", label: "Réseaux sociaux trouvés", group: "Digital", get: (r) => r.social_count ?? 0 },
  { key: "score", label: "Score d'opportunité", group: "Commercial", get: (r) => r.score ?? "" },
  { key: "score_site_creation", label: "Score création de site", group: "Commercial", get: (r) => r.score_site_creation ?? "" },
  { key: "score_redesign", label: "Score refonte", group: "Commercial", get: (r) => r.score_redesign ?? "" },
  { key: "score_social", label: "Score réseaux sociaux", group: "Commercial", get: (r) => r.score_social ?? "" },
  { key: "score_seo", label: "Score SEO", group: "Commercial", get: (r) => r.score_seo ?? "" },
  { key: "status", label: "Statut commercial", group: "Commercial", get: (r) => r.status_label ?? "Non suivi" },
  { key: "priority", label: "Priorité", group: "Commercial", get: (r) => r.priority ?? "" },
  { key: "last_contact", label: "Dernier contact", group: "Commercial", get: (r) => date(r.last_contact_at) },
  { key: "next_follow_up", label: "Prochaine relance", group: "Commercial", get: (r) => date(r.next_follow_up_at) },
  { key: "do_not_contact", label: "Ne plus contacter", group: "Commercial", get: (r) => (r.do_not_contact ? "Oui" : "Non") },
  { key: "sources", label: "Sources", group: "Traçabilité", get: (r) => (r.sources ?? []).map((s) => PROVIDER[s.provider] ?? s.provider).join(", ") },
  {
    key: "verified_at",
    label: "Dernières vérifications",
    group: "Traçabilité",
    get: (r) => (r.sources ?? []).map((s) => `${PROVIDER[s.provider] ?? s.provider} : ${date(s.last_verified_at)}`).join(" ; "),
  },
  { key: "source_urls", label: "Liens sources", group: "Traçabilité", get: (r) => (r.sources ?? []).map((s) => s.source_url).filter(Boolean).join(" ") },
  { key: "last_audit", label: "Dernière analyse du site", group: "Traçabilité", get: (r) => date(r.last_audit_at) },
  { key: "first_seen", label: "Première découverte", group: "Traçabilité", get: (r) => date(r.first_seen_at) },
  { key: "last_seen", label: "Dernière mise à jour", group: "Traçabilité", get: (r) => date(r.last_seen_at) },
];

export const DEFAULT_EXPORT_COLUMNS = ["name", "siret", "category", "address", "postal_code", "city", "phone", "email", "website", "website_status", "score", "status", "sources", "verified_at"];

export function resolveColumns(keys: readonly string[] | undefined): ExportColumn[] {
  const wanted = keys?.length ? keys : DEFAULT_EXPORT_COLUMNS;
  const cols = wanted.map((k) => EXPORT_COLUMNS.find((c) => c.key === k)).filter((c): c is ExportColumn => !!c);
  return cols.length ? cols : EXPORT_COLUMNS.filter((c) => DEFAULT_EXPORT_COLUMNS.includes(c.key));
}

/** Neutralise les débuts de cellule interprétables comme formule par un tableur. */
export function safeCell(v: string | number): string | number {
  if (typeof v === "number") return v;
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}

/** CSV au format attendu par Excel en français : séparateur « ; », BOM UTF-8, guillemets échappés. */
export function toCsv(rows: ExportRow[], cols: ExportColumn[]): string {
  const esc = (v: string | number) => {
    const s = String(safeCell(v));
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.map((c) => esc(c.label)).join(";")];
  for (const r of rows) lines.push(cols.map((c) => esc(c.get(r))).join(";"));
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
