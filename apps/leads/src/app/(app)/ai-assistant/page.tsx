import { AiAssistantView, type AiRecentMessage, type AiSuggestion } from "@/components/ai/ai-assistant-view";
import { sp } from "@/lib/utils";
import { aiStatus } from "@/server/ai/provider";
import { requireMember } from "@/server/auth";
import { loadFiche } from "@/server/companies/fiche";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AiAssistantPage({ searchParams }: PageProps<"/ai-assistant">) {
  const { supabase } = await requireMember();
  const id = sp((await searchParams).entreprise);
  const data = id && UUID.test(id) ? await loadFiche(supabase, id) : null;
  let suggestions: AiSuggestion[] = [];
  let recent: AiRecentMessage[] = [];
  if (!data) {
    const [s, m] = await Promise.all([
      supabase.from("company_overview").select("id, name, city, score, status_label, status_color").not("prospect_id", "is", null).eq("do_not_contact", false).order("score", { ascending: false, nullsFirst: false }).limit(8),
      supabase.from("ai_messages").select("id, company_id, channel, status, created_at, subject, companies!inner(name)").order("created_at", { ascending: false }).limit(8),
    ]);
    suggestions = (s.data ?? []).flatMap((r) => (r.id ? [{ id: r.id, name: r.name ?? "—", city: r.city, score: r.score, statusLabel: r.status_label, statusColor: r.status_color }] : []));
    recent = (m.data ?? []).map((r) => ({ id: r.id, companyId: r.company_id, company: r.companies.name, channel: r.channel, status: r.status, createdAt: r.created_at, subject: r.subject }));
  }
  const st = aiStatus();
  return <AiAssistantView data={data} aiStatus={st.configured ? { configured: true, provider: st.provider, model: st.model } : { configured: false, reason: st.reason }} suggestions={suggestions} recent={recent} />;
}
