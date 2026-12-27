import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { relireEspace } from "@/lib/abonnement/synchro";
import { lireSession, getStages, getStatuses } from "@/lib/session";
import { SettingsView } from "@/components/settings/view";
export const metadata: Metadata = { title: "Paramètres" };
export default async function Page({ searchParams }: { searchParams: Promise<{ section?: string; maj?: string }> }) {
  const s = await lireSession(); const { section = "profil", maj } = await searchParams; const { db, org } = s;
  if (maj && s.caps.proprietaire) { await relireEspace(org, true); redirect("/parametres?section=abonnement"); } // retour de la page de Stripe : on relit avant d'afficher
  const at = (k: string) => section === k;
  const [o, rules, req, audit, stages, statuses] = await Promise.all([db.from("organizations").select("*").eq("id", org).single(), at("alertes") ? db.from("automation_rules").select("*").eq("organization_id", org) : null, at("documents") ? db.from("document_requirements").select("*").eq("organization_id", org).order("position") : null, at("donnees") && s.caps.admin ? db.from("audit_logs").select("id, action, entity_type, actor_id, created_at, details").eq("organization_id", org).order("id", { ascending: false }).limit(60) : null, getStages(), getStatuses()]);
  return <SettingsView section={section} profile={s.profile} org={o.data!} rules={rules?.data ?? []} requirements={req?.data ?? []} audit={audit?.data ?? []} stages={stages} statuses={statuses} />;
}
