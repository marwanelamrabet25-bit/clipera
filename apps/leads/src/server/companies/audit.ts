import "server-only";
import { auditFactsFromRow, finalizeRow } from "@/domain/companies/merge";
import { formatPhone } from "@/domain/normalize/contact";
import { analyzeWebsite, type WebsiteAudit } from "@/server/providers/website";
import type { Tables } from "@/server/supabase/database.types";
import type { Db } from "@/server/supabase/server";

/**
 * Analyse le site d'une fiche et enregistre le résultat mesuré, les coordonnées trouvées
 * (source « site officiel », URL de la page) et le score recalculé.
 */
export async function auditCompanyWebsite(db: Db, companyId: string, opts: { userId?: string } = {}): Promise<{ audit: WebsiteAudit | null; reason?: string }> {
  const { data: company, error } = await db.from("companies").select("*").eq("id", companyId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!company) return { audit: null, reason: "not_found" };
  if (!company.website_url) return { audit: null, reason: "no_website" };

  const audit = await analyzeWebsite(company.website_url);
  const now = new Date().toISOString();
  const s = audit.signals;

  const { data: inserted, error: insErr } = await db
    .from("digital_audits")
    .insert({
      company_id: companyId,
      url: audit.url,
      final_url: audit.finalUrl,
      analyzed_at: audit.analyzedAt,
      outcome: audit.outcome,
      http_status: audit.httpStatus,
      https: audit.https,
      response_ms: audit.responseMs,
      page_bytes: audit.pageBytes,
      title: s?.title ?? null,
      meta_description: s?.metaDescription ?? null,
      has_viewport: s?.hasViewport ?? null,
      h1_count: s?.h1Count ?? null,
      has_contact_form: s?.hasContactForm ?? null,
      phones_found: s ? s.phones.length : null,
      emails_found: s ? s.emails.length : null,
      social_links_found: s ? s.socials.length : null,
      has_local_info: s?.hasLocalInfo ?? null,
      cms: s?.cms ?? null,
      copyright_year: s?.copyrightYear ?? null,
      pages_analyzed: audit.pagesAnalyzed,
      positives: audit.positives,
      issues: audit.issues,
      error_code: audit.errorCode,
      error_message: audit.errorMessage,
      created_by: opts.userId ?? null,
    })
    .select("*")
    .single();
  if (insErr) throw new Error(insErr.message);

  const sourceUrl = audit.finalUrl ?? audit.url;
  if (s) {
    const contacts = [
      ...s.phones.map((p) => ({ kind: "phone", value: formatPhone(p), value_normalized: p })),
      ...s.emails.map((e) => ({ kind: "email", value: e, value_normalized: e })),
      ...(s.hasContactForm && s.contactPageUrl ? [{ kind: "contact_page", value: s.contactPageUrl, value_normalized: s.contactPageUrl }] : []),
    ].map((c) => ({ ...c, company_id: companyId, source: "website", source_url: sourceUrl, confidence: "medium", status: "unverified", last_verified_at: now }));
    if (contacts.length) {
      const { error: e1 } = await db.from("company_contacts").upsert(contacts, { onConflict: "company_id,kind,value_normalized", ignoreDuplicates: true });
      if (e1) throw new Error(e1.message);
    }
    if (s.socials.length) {
      const socials = s.socials.map((x) => ({ company_id: companyId, network: x.network, url: x.url, handle: x.handle, source: "website", source_url: sourceUrl, confidence: "medium", status: "unverified" }));
      const { error: e2 } = await db.from("company_social_links").upsert(socials, { onConflict: "company_id,network,url", ignoreDuplicates: true });
      if (e2) throw new Error(e2.message);
    }
  }
  await db.from("company_sources").upsert(
    { company_id: companyId, provider: "website", external_id: `${companyId}:${company.website_domain ?? audit.url}`, source_url: sourceUrl, payload: { outcome: audit.outcome, http_status: audit.httpStatus }, fetched_at: now, last_verified_at: now },
    { onConflict: "provider,external_id" },
  );

  await rescoreCompany(db, company, inserted, {
    website_status: audit.outcome === "ok" ? "reachable" : audit.outcome === "unreachable" ? "unreachable" : company.website_status,
    mobile_friendly: audit.outcome === "ok" ? (s?.hasViewport ?? null) : company.mobile_friendly,
    phone: company.phone ?? s?.phones[0] ?? null,
    email: company.email ?? s?.emails[0] ?? null,
    last_audit_at: audit.analyzedAt,
    last_enriched_at: now,
  });
  return { audit };
}

/** Recalcule le score d'une fiche à partir de ses données actuelles (sources, réseaux, dernier audit). */
export async function rescoreCompany(
  db: Db,
  company: Tables<"companies">,
  latestAudit?: Tables<"digital_audits"> | null,
  patch: Partial<Tables<"companies">> = {},
): Promise<void> {
  const [srcRes, socRes, audRes] = await Promise.all([
    db.from("company_sources").select("provider").eq("company_id", company.id),
    db.from("company_social_links").select("network").eq("company_id", company.id).neq("status", "invalid"),
    latestAudit === undefined
      ? db.from("digital_audits").select("*").eq("company_id", company.id).order("analyzed_at", { ascending: false }).limit(1).maybeSingle()
      : Promise.resolve({ data: latestAudit, error: null }),
  ]);
  const prev = (company.score_details as { inputs?: { websiteIsSocialOnly?: boolean } } | null)?.inputs;
  const row = finalizeRow(
    { ...company, ...patch },
    {
      sources: (srcRes.data ?? []).map((s) => s.provider),
      socialNetworks: (socRes.data ?? []).map((s) => s.network),
      audit: auditFactsFromRow(audRes.data),
      websiteIsSocialOnly: Boolean(prev?.websiteIsSocialOnly && !(patch.website_url ?? company.website_url)),
    },
  );
  const { error } = await db
    .from("companies")
    .update({
      ...patch,
      website_status: row.website_status,
      has_phone: row.has_phone,
      has_email: row.has_email,
      social_count: row.social_count,
      score: row.score,
      score_site_creation: row.score_site_creation,
      score_redesign: row.score_redesign,
      score_social: row.score_social,
      score_seo: row.score_seo,
      score_communication: row.score_communication,
      score_details: row.score_details,
      score_version: row.score_version,
      scored_at: row.scored_at,
    })
    .eq("id", company.id);
  if (error) throw new Error(error.message);
}
