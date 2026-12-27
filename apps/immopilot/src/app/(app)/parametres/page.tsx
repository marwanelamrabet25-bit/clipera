import type { Metadata } from "next";
import { getSession, getStages, getStatuses } from "@/lib/session";
import { aiVia } from "@/lib/ai/config";
import { voiceStatus } from "@/lib/ai/voice";
import { emailConfigured } from "@/lib/email";
import { SettingsView } from "@/components/settings/view";
export const metadata: Metadata = { title: "Paramètres" };
export default async function Page({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const s = await getSession(); const { section = "profil" } = await searchParams; const { db, org } = s; const at = (k: string) => section === k;
  const [o, rules, req, audit, stages, statuses] = await Promise.all([db.from("organizations").select("*").eq("id", org).single(), at("alertes") ? db.from("automation_rules").select("*").eq("organization_id", org) : null, at("documents") ? db.from("document_requirements").select("*").eq("organization_id", org).order("position") : null, at("donnees") && s.caps.admin ? db.from("audit_logs").select("id, action, entity_type, actor_id, created_at, details").eq("organization_id", org).order("id", { ascending: false }).limit(60) : null, getStages(), getStatuses()]);
  return <SettingsView section={section} profile={s.profile} org={o.data!} rules={rules?.data ?? []} requirements={req?.data ?? []} audit={audit?.data ?? []} stages={stages} statuses={statuses} services={{ ai: aiVia(), voice: at("assistant") ? await voiceStatus() : "absente", email: emailConfigured() }} />;
}
