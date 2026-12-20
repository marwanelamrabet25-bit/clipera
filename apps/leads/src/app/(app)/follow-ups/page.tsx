import { FollowUpsView } from "@/components/crm/follow-ups-view";
import { sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";
import { loadFollowUps } from "@/server/crm/follow-ups";

const TABS = ["today", "overdue", "upcoming", "done"] as const;
const ALIAS: Record<string, (typeof TABS)[number]> = { aujourdhui: "today", retard: "overdue", avenir: "upcoming", terminees: "done" };

export default async function FollowUpsPage({ searchParams }: PageProps<"/follow-ups">) {
  const { supabase } = await requireMember();
  const tabParam = sp((await searchParams).onglet) ?? "";
  // Horodatage de référence calculé côté serveur (rendu dynamique).
  const now = new Date();
  const since = new Date(now.getTime() - 60 * 86400000).toISOString();
  const [open, closed, { data: settings }] = await Promise.all([
    loadFollowUps(supabase, { status: "open", limit: 1000 }),
    loadFollowUps(supabase, { status: "closed", from: since, limit: 300 }),
    supabase.from("user_settings").select("followup_max_count").maybeSingle(),
  ]);
  const initialTab = ALIAS[tabParam] ?? (TABS.includes(tabParam as never) ? (tabParam as (typeof TABS)[number]) : "today");
  return <FollowUpsView items={[...open, ...closed]} now={now.getTime()} initialTab={initialTab} maxCount={settings?.followup_max_count ?? 3} />;
}
