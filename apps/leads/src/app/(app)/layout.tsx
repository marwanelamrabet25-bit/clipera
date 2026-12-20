import { cookies } from "next/headers";
import { AppShell, type ShellNotification } from "@/components/shell/app-shell";
import { requireMember } from "@/server/auth";
import { requestTime } from "@/server/time";

/** Toutes les pages de l'application : appartenance vérifiée côté serveur avant tout rendu. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, email } = await requireMember();
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  const { data: due } = await supabase
    .from("follow_up_tasks")
    .select("id, title, due_at, prospect_id, prospects!inner(company_id, companies!inner(name))")
    .eq("status", "open")
    .lte("due_at", endOfDay.toISOString())
    .order("due_at", { ascending: true })
    .limit(30);
  const now = requestTime();
  const notifications: ShellNotification[] = (due ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    dueAt: t.due_at,
    overdue: new Date(t.due_at).getTime() < now,
    prospectId: t.prospect_id,
    companyId: t.prospects.company_id,
    company: t.prospects.companies.name,
  }));
  const collapsed = (await cookies()).get("wl_sidebar")?.value === "1";
  return (
    <AppShell email={email} initialCollapsed={collapsed} followupCount={notifications.length} notifications={notifications}>
      {children}
    </AppShell>
  );
}
