import "server-only";
import { buildCompanyFacts, type CompanyFacts } from "@/domain/messages/facts";
import type { Sender } from "@/domain/messages/options";
import { ApiError, dbError } from "@/server/api";
import type { Db } from "@/server/supabase/server";

export type CompanyContext = { facts: CompanyFacts; prospectId: string | null; sender: Sender; defaults: { service: string; tone: string } };

/** Charge les données vérifiées d'une entreprise (sous la session de l'utilisateur : la RLS s'applique). */
export async function loadCompanyContext(db: Db, companyId: string, userId: string): Promise<CompanyContext> {
  const { data: company, error } = await db.from("companies").select("*").eq("id", companyId).maybeSingle();
  if (error) dbError(error);
  if (!company) throw new ApiError(404, "not_found", "Entreprise introuvable.");

  const [sources, contacts, socials, audit, prospect, settings] = await Promise.all([
    db.from("company_sources").select("provider, last_verified_at").eq("company_id", companyId),
    db.from("company_contacts").select("kind, source, status, last_verified_at").eq("company_id", companyId),
    db.from("company_social_links").select("network, source, status").eq("company_id", companyId),
    db.from("digital_audits").select("analyzed_at, outcome, positives, issues, copyright_year, response_ms").eq("company_id", companyId).order("analyzed_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("prospects").select("id, last_contact_at, contact_count, notes, do_not_contact, prospect_statuses(label)").eq("company_id", companyId).eq("user_id", userId).maybeSingle(),
    db.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  for (const r of [sources, contacts, socials, audit, prospect, settings]) if (r.error) dbError(r.error);

  const p = prospect.data;
  const interactions = p
    ? await db.from("prospect_interactions").select("occurred_at, type, summary, outcome, note").eq("prospect_id", p.id).order("occurred_at", { ascending: false }).limit(12)
    : null;
  if (interactions?.error) dbError(interactions.error);

  const facts = buildCompanyFacts({
    company,
    sources: sources.data ?? [],
    contacts: contacts.data ?? [],
    socials: socials.data ?? [],
    audit: audit.data,
    prospect: p
      ? { status_label: (p.prospect_statuses as { label: string } | null)?.label ?? null, last_contact_at: p.last_contact_at, contact_count: p.contact_count, notes: p.notes || null, do_not_contact: p.do_not_contact }
      : null,
    interactions: interactions?.data ?? [],
  });

  const s = settings.data;
  return {
    facts,
    prospectId: p?.id ?? null,
    sender: {
      agencyName: s?.agency_name ?? "",
      senderName: s?.sender_name ?? "",
      senderRole: s?.sender_role ?? "",
      senderPhone: s?.sender_phone ?? "",
      senderEmail: s?.sender_email ?? "",
      signature: s?.signature ?? "",
    },
    defaults: { service: s?.default_service ?? "site_vitrine", tone: s?.default_tone ?? "professionnel" },
  };
}
