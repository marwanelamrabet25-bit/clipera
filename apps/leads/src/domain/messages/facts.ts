/**
 * Faits vérifiés d'une entreprise, utilisés par l'assistant IA et le générateur de messages.
 *
 * Règles :
 *  - chaque fait porte sa source et sa date ; rien n'est déduit sans le dire ;
 *  - les valeurs de contact (numéros, e-mails) ne sont pas transmises au modèle d'IA : seule leur présence l'est
 *    (minimisation des données) ;
 *  - ce qui n'est pas connu est listé explicitement dans `unknowns`.
 */
import { getCategory, nafLabel, type SectorAngle } from "@/domain/categories/catalog";
import type { WebsiteStatus } from "@/domain/companies/types";
import { departmentLabel } from "@/domain/geo/france";

export type FactSource = "SIRENE" | "OpenStreetMap" | "Site officiel" | "Analyse du site" | "Saisie manuelle" | "CRM";

export type Fact = { key: string; label: string; value: string; source: FactSource; date: string | null };

export type AuditFindingLite = { code: string; label: string; severity?: "high" | "medium" | "low" };

export type CompanyFacts = {
  companyId: string;
  name: string;
  sectorLabel: string | null;
  /** Libellé au pluriel ou générique (« restaurants »), pour les formulations. */
  sectorNoun: string;
  angle: SectorAngle;
  city: string | null;
  facts: Fact[];
  unknowns: string[];
  website: { status: WebsiteStatus; url: string | null; domain: string | null; socialOnly: boolean };
  audit: {
    analyzedAt: string;
    outcome: "ok" | "unreachable" | "blocked_by_robots" | "error";
    positives: AuditFindingLite[];
    issues: AuditFindingLite[];
    copyrightYear: number | null;
    responseMs: number | null;
  } | null;
  socials: { network: string; source: string }[];
  hasPhone: boolean;
  hasEmail: boolean;
  doNotContact: boolean;
  prospect: { statusLabel: string | null; lastContactAt: string | null; contactCount: number; notes: string | null } | null;
  interactions: { date: string; type: string; summary: string; outcome: string | null; note: string | null }[];
  score: { total: number | null; siteCreation: number | null; redesign: number | null; social: number | null; seo: number | null; reasons: string[] } | null;
};

const SOURCE_LABEL: Record<string, FactSource> = {
  sirene: "SIRENE",
  osm: "OpenStreetMap",
  website: "Site officiel",
  manual: "Saisie manuelle",
  insee: "SIRENE",
};

export const NETWORK_LABEL: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  pinterest: "Pinterest",
  other: "autre réseau",
};

export const INTERACTION_LABEL: Record<string, string> = {
  call: "Appel",
  email: "E-mail",
  instagram: "Message Instagram",
  facebook: "Message Facebook",
  linkedin: "Message LinkedIn",
  sms: "SMS",
  meeting: "Rendez-vous",
  proposal: "Proposition",
  reply: "Réponse reçue",
  note: "Note",
  other: "Autre",
};

/** Noms génériques par angle commercial, pour des phrases naturelles. */
const ANGLE_NOUN: Record<SectorAngle, string> = {
  restaurant: "restaurants",
  coiffure: "salons de coiffure",
  beaute: "instituts de beauté",
  artisan_batiment: "artisans du bâtiment",
  menuiserie: "menuisiers",
  garage: "garages",
  immobilier: "agences immobilières",
  commerce_alimentaire: "commerces de bouche",
  commerce: "commerces",
  hebergement: "hébergements",
  sante: "professionnels de santé",
  profession_liberale: "cabinets",
  services_entreprises: "entreprises de services",
  sport_loisirs: "structures de sport et de loisirs",
  industrie: "entreprises industrielles",
  transport: "entreprises de transport",
  services_personne: "entreprises de services à la personne",
  generique: "entreprises",
};

type CompanyInput = {
  id: string;
  name: string;
  brand_name: string | null;
  legal_name: string | null;
  siret: string | null;
  siren: string | null;
  naf_code: string | null;
  naf_label: string | null;
  category_slug: string | null;
  category_label: string | null;
  address_line: string | null;
  postal_code: string | null;
  city: string | null;
  department_code: string | null;
  admin_status: string;
  creation_date: string | null;
  is_headquarters: boolean | null;
  employee_range: string | null;
  website_url: string | null;
  website_domain: string | null;
  website_status: string;
  commercial_opposition: boolean;
  score: number | null;
  score_site_creation: number | null;
  score_redesign: number | null;
  score_social: number | null;
  score_seo: number | null;
  score_details: unknown;
};

type SourceInput = { provider: string; last_verified_at: string };

type ContactInput = { kind: string; source: string; status: string; last_verified_at: string | null };
type SocialInput = { network: string; source: string; status: string };
type AuditInput = {
  analyzed_at: string;
  outcome: string;
  positives: unknown;
  issues: unknown;
  copyright_year: number | null;
  response_ms: number | null;
} | null;
type ProspectInput = { status_label?: string | null; last_contact_at: string | null; contact_count: number; notes: string | null; do_not_contact?: boolean } | null;
type InteractionInput = { occurred_at: string; type: string; summary: string; outcome: string | null; note: string | null };

function findings(v: unknown): AuditFindingLite[] {
  if (!Array.isArray(v)) return [];
  return v.filter((f): f is AuditFindingLite => !!f && typeof f === "object" && typeof (f as AuditFindingLite).code === "string" && typeof (f as AuditFindingLite).label === "string");
}

function scoreReasons(details: unknown): string[] {
  if (!details || typeof details !== "object") return [];
  const reasons = (details as { reasons?: unknown }).reasons;
  if (!Array.isArray(reasons)) return [];
  return reasons
    .filter((r): r is { label: string; effect: string } => !!r && typeof r === "object" && typeof (r as { label?: unknown }).label === "string")
    .filter((r) => r.effect === "plus")
    .map((r) => r.label);
}

export function buildCompanyFacts(input: {
  company: CompanyInput;
  sources?: SourceInput[];
  contacts?: ContactInput[];
  socials?: SocialInput[];
  audit?: AuditInput;
  prospect?: ProspectInput;
  interactions?: InteractionInput[];
}): CompanyFacts {
  const c = input.company;
  const cat = c.category_slug ? getCategory(c.category_slug) : undefined;
  const facts: Fact[] = [];
  const unknowns: string[] = [];
  const verified = (provider: string) => (input.sources ?? []).find((s) => s.provider === provider)?.last_verified_at ?? null;
  const sireneDate = verified("sirene");
  const osmDate = verified("osm");

  facts.push({ key: "name", label: "Nom", value: c.name, source: c.siret ? "SIRENE" : "OpenStreetMap", date: sireneDate ?? osmDate });
  if (c.legal_name && c.legal_name !== c.name) facts.push({ key: "legal_name", label: "Dénomination légale", value: c.legal_name, source: "SIRENE", date: sireneDate });
  const activity = c.naf_label ?? nafLabel(c.naf_code);
  if (c.naf_code) facts.push({ key: "naf", label: "Activité déclarée (NAF)", value: `${c.naf_code}${activity ? ` — ${activity}` : ""}`, source: "SIRENE", date: sireneDate });
  if (c.category_label) facts.push({ key: "sector", label: "Secteur", value: c.category_label, source: c.siret ? "SIRENE" : "OpenStreetMap", date: null });
  const place = [c.address_line, [c.postal_code, c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  if (place) facts.push({ key: "address", label: "Adresse", value: place, source: c.siret ? "SIRENE" : "OpenStreetMap", date: sireneDate ?? osmDate });
  else unknowns.push("Adresse");
  if (c.department_code) facts.push({ key: "department", label: "Département", value: departmentLabel(c.department_code), source: c.siret ? "SIRENE" : "OpenStreetMap", date: null });
  if (c.creation_date) facts.push({ key: "creation", label: "Date de création de l'établissement", value: c.creation_date, source: "SIRENE", date: sireneDate });
  if (c.admin_status === "active") facts.push({ key: "status", label: "Situation administrative", value: "Établissement actif", source: "SIRENE", date: sireneDate });
  else if (c.admin_status === "closed") facts.push({ key: "status", label: "Situation administrative", value: "Établissement fermé", source: "SIRENE", date: sireneDate });
  if (c.employee_range) facts.push({ key: "employees", label: "Tranche d'effectif déclarée", value: c.employee_range, source: "SIRENE", date: sireneDate });

  const contacts = (input.contacts ?? []).filter((x) => x.status !== "invalid");
  const hasPhone = contacts.some((x) => x.kind === "phone");
  const hasEmail = contacts.some((x) => x.kind === "email");
  if (hasPhone) facts.push({ key: "phone", label: "Téléphone", value: "Disponible", source: SOURCE_LABEL[contacts.find((x) => x.kind === "phone")!.source] ?? "OpenStreetMap", date: null });
  else unknowns.push("Téléphone");
  if (hasEmail) facts.push({ key: "email", label: "E-mail", value: "Disponible", source: SOURCE_LABEL[contacts.find((x) => x.kind === "email")!.source] ?? "OpenStreetMap", date: null });
  else unknowns.push("E-mail");

  const status = (["unknown", "none_found", "found", "reachable", "unreachable"] as const).find((s) => s === c.website_status) ?? "unknown";
  const socialOnly = !c.website_url && status === "none_found" && (input.socials ?? []).length > 0;
  if (c.website_url) facts.push({ key: "website", label: "Site internet", value: c.website_domain ?? c.website_url, source: "OpenStreetMap", date: null });
  if (status === "none_found") facts.push({ key: "website_absent", label: "Site internet", value: "Aucun site officiel mentionné dans les sources consultées", source: "OpenStreetMap", date: osmDate });
  if (status === "unknown") unknowns.push("Présence d'un site internet (non déterminée)");

  const socials = (input.socials ?? []).filter((s) => s.status !== "invalid").map((s) => ({ network: s.network, source: s.source }));
  for (const s of socials) facts.push({ key: `social_${s.network}`, label: "Réseau social", value: NETWORK_LABEL[s.network] ?? s.network, source: SOURCE_LABEL[s.source] ?? "OpenStreetMap", date: null });
  if (!socials.length) unknowns.push("Réseaux sociaux (aucun trouvé dans les sources consultées)");

  let audit: CompanyFacts["audit"] = null;
  if (input.audit) {
    const a = input.audit;
    const outcome = (["ok", "unreachable", "blocked_by_robots", "error"] as const).find((o) => o === a.outcome) ?? "error";
    audit = { analyzedAt: a.analyzed_at, outcome, positives: findings(a.positives), issues: findings(a.issues), copyrightYear: a.copyright_year, responseMs: a.response_ms };
    if (outcome === "ok") {
      for (const f of audit.issues) facts.push({ key: `audit_${f.code}`, label: "Constat de l'analyse du site", value: f.label, source: "Analyse du site", date: a.analyzed_at });
      for (const f of audit.positives) facts.push({ key: `audit_${f.code}`, label: "Point positif du site", value: f.label, source: "Analyse du site", date: a.analyzed_at });
    } else if (outcome === "unreachable") {
      facts.push({ key: "audit_unreachable", label: "Analyse du site", value: "Site inaccessible lors de l'analyse (peut être temporaire)", source: "Analyse du site", date: a.analyzed_at });
    } else if (outcome === "blocked_by_robots") {
      facts.push({ key: "audit_robots", label: "Analyse du site", value: "Analyse non effectuée : le site l'interdit (robots.txt)", source: "Analyse du site", date: a.analyzed_at });
    }
  } else if (c.website_url) {
    unknowns.push("Qualité du site (aucune analyse effectuée)");
  }

  const p = input.prospect ?? null;
  const prospect = p ? { statusLabel: p.status_label ?? null, lastContactAt: p.last_contact_at, contactCount: p.contact_count, notes: p.notes } : null;
  if (prospect?.statusLabel) facts.push({ key: "crm_status", label: "Statut commercial", value: prospect.statusLabel, source: "CRM", date: null });

  return {
    companyId: c.id,
    name: c.name,
    sectorLabel: c.category_label ?? activity ?? null,
    sectorNoun: ANGLE_NOUN[cat?.angle ?? "generique"],
    angle: cat?.angle ?? "generique",
    city: c.city,
    facts,
    unknowns,
    website: { status, url: c.website_url, domain: c.website_domain, socialOnly },
    audit,
    socials,
    hasPhone,
    hasEmail,
    doNotContact: c.commercial_opposition || !!p?.do_not_contact,
    prospect,
    interactions: (input.interactions ?? []).slice(0, 12).map((i) => ({ date: i.occurred_at, type: i.type, summary: i.summary, outcome: i.outcome, note: i.note })),
    score:
      c.score == null
        ? null
        : { total: c.score, siteCreation: c.score_site_creation, redesign: c.score_redesign, social: c.score_social, seo: c.score_seo, reasons: scoreReasons(c.score_details) },
  };
}

const dateFr = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" }) : null);

/** Représentation textuelle transmise au modèle d'IA (faits + inconnues, sans coordonnées personnelles). */
export function factsToPrompt(f: CompanyFacts, opts: { includeInteractions?: boolean } = {}): string {
  const lines: string[] = [];
  lines.push(`ENTREPRISE : ${f.name}`);
  lines.push("", "FAITS VÉRIFIÉS (avec source) :");
  for (const x of f.facts) lines.push(`- ${x.label} : ${x.value} [source : ${x.source}${x.date ? `, ${dateFr(x.date)}` : ""}]`);
  lines.push("", "DONNÉES NON TROUVÉES OU INCONNUES (ne rien supposer à leur sujet) :");
  if (f.unknowns.length) for (const u of f.unknowns) lines.push(`- ${u}`);
  else lines.push("- (aucune)");
  if (f.score) {
    lines.push("", `SCORE D'OPPORTUNITÉ INDICATIF : ${f.score.total}/100 (création de site ${f.score.siteCreation ?? "?"}, refonte ${f.score.redesign ?? "?"}, réseaux sociaux ${f.score.social ?? "?"}, SEO ${f.score.seo ?? "?"})`);
    for (const r of f.score.reasons.slice(0, 6)) lines.push(`- ${r}`);
  }
  if (opts.includeInteractions !== false && f.interactions.length) {
    lines.push("", "HISTORIQUE DES ÉCHANGES (notes saisies par l'utilisateur) :");
    for (const i of f.interactions) {
      lines.push(`- ${dateFr(i.date)} · ${INTERACTION_LABEL[i.type] ?? i.type} : ${i.summary}${i.outcome ? ` (résultat : ${i.outcome})` : ""}${i.note ? ` — ${i.note.slice(0, 400)}` : ""}`);
    }
  }
  if (f.prospect?.notes) lines.push("", `NOTES INTERNES : ${f.prospect.notes.slice(0, 1200)}`);
  return lines.join("\n");
}
