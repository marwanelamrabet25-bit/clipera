import { SettingsView } from "@/components/settings/settings-view";
import { sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";
import { integrationStates } from "@/server/integrations";

const DEFAULTS = {
  agency_name: "Web Pro Agency",
  sender_name: "",
  sender_role: "",
  sender_email: "",
  sender_phone: "",
  signature: "",
  default_service: "site_vitrine",
  default_tone: "professionnel",
  followup_max_count: 3,
  retention_months: 36,
};

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const { supabase, email } = await requireMember();
  const tab = sp((await searchParams).onglet) ?? "profil";
  const [{ data: settings }, { data: statuses }, integrations, { data: suppression }, { data: audit }] = await Promise.all([
    supabase.from("user_settings").select("agency_name, sender_name, sender_role, sender_email, sender_phone, signature, default_service, default_tone, followup_max_count, retention_months").maybeSingle(),
    supabase.from("prospect_statuses").select("id, key, label, color, kind, position, is_default").order("position"),
    integrationStates(supabase),
    supabase.from("suppression_list").select("id, kind, value, reason, source, created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("audit_logs").select("id, action, entity_type, created_at, details").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <SettingsView
      tab={tab}
      email={email}
      settings={settings ?? DEFAULTS}
      statuses={statuses ?? []}
      integrations={integrations}
      suppression={suppression ?? []}
      audit={audit ?? []}
    />
  );
}
