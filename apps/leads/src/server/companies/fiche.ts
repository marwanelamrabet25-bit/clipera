import "server-only";
import type { FicheData } from "@/domain/companies/fiche";
import type { Db } from "@/server/supabase/server";

/** Toutes les données d'une fiche entreprise (lecture seule, protégée par RLS). */
export async function loadFiche(db: Db, companyId: string): Promise<FicheData | null> {
  const { data: company } = await db.from("companies").select("*").eq("id", companyId).maybeSingle();
  if (!company) return null;

  const [sources, contacts, socials, audits, prospectRes, analyses, messages, settings, mergeRes] = await Promise.all([
    db.from("company_sources").select("id, provider, external_id, source_url, fetched_at, last_verified_at").eq("company_id", companyId).order("last_verified_at", { ascending: false }),
    db.from("company_contacts").select("*").eq("company_id", companyId).order("kind").order("first_seen_at"),
    db.from("company_social_links").select("*").eq("company_id", companyId).order("network"),
    db.from("digital_audits").select("*").eq("company_id", companyId).order("analyzed_at", { ascending: false }).limit(5),
    db.from("prospects").select("*, prospect_statuses(id, label, color, kind)").eq("company_id", companyId).maybeSingle(),
    db.from("ai_analyses").select("id, kind, output, prompt, provider, model, created_at").eq("company_id", companyId).order("created_at", { ascending: false }).limit(30),
    db.from("ai_messages").select("*").eq("company_id", companyId).order("created_at", { ascending: false }).limit(40),
    db.from("user_settings").select("default_service, default_tone, followup_max_count").maybeSingle(),
    db.from("merge_candidates").select("id, company_id, candidate_id, reason, similarity, distance_m").eq("status", "open").or(`company_id.eq.${companyId},candidate_id.eq.${companyId}`).limit(10),
  ]);

  const prospectRow = prospectRes.data;
  let interactions: FicheData["interactions"] = [];
  let followUps: FicheData["followUps"] = [];
  let history: FicheData["history"] = [];
  let lists: FicheData["lists"] = [];
  if (prospectRow) {
    const [i, f, h, l] = await Promise.all([
      db.from("prospect_interactions").select("*").eq("prospect_id", prospectRow.id).order("occurred_at", { ascending: false }).limit(200),
      db.from("follow_up_tasks").select("*").eq("prospect_id", prospectRow.id).order("due_at", { ascending: true }).limit(100),
      db.from("prospect_status_history").select("*").eq("prospect_id", prospectRow.id).order("changed_at", { ascending: false }).limit(50),
      db.from("prospect_list_items").select("list_id, added_at, prospect_lists(id, name, color)").eq("prospect_id", prospectRow.id),
    ]);
    interactions = i.data ?? [];
    followUps = f.data ?? [];
    history = h.data ?? [];
    lists = (l.data ?? []).flatMap((x) => (x.prospect_lists ? [{ id: x.prospect_lists.id, name: x.prospect_lists.name, color: x.prospect_lists.color, addedAt: x.added_at }] : []));
  }

  const candidates = mergeRes.data ?? [];
  const otherIds = candidates.map((c) => (c.company_id === companyId ? c.candidate_id : c.company_id));
  const { data: others } = otherIds.length
    ? await db.from("companies").select("id, name, legal_name, city, postal_code, address_line, siret, website_domain, phone").in("id", otherIds)
    : { data: [] };
  const otherById = new Map((others ?? []).map((o) => [o.id, o]));

  const { prospect_statuses: status, ...prospect } = prospectRow ?? ({} as NonNullable<typeof prospectRow>);
  return {
    company,
    sources: sources.data ?? [],
    contacts: contacts.data ?? [],
    socials: socials.data ?? [],
    audits: audits.data ?? [],
    prospect: prospectRow ? { ...prospect, status: status ?? null } : null,
    interactions,
    followUps,
    history,
    lists,
    mergeCandidates: candidates.flatMap((c) => {
      const other = otherById.get(c.company_id === companyId ? c.candidate_id : c.company_id);
      return other ? [{ id: c.id, reason: c.reason, similarity: c.similarity, distanceM: c.distance_m, other }] : [];
    }),
    analyses: analyses.data ?? [],
    messages: messages.data ?? [],
    settings: settings.data ?? null,
  };
}
