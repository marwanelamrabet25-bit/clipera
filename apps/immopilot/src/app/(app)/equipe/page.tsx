import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { TeamView } from "@/components/settings/team";
export const metadata: Metadata = { title: "Équipe" };
export default async function Page() {
  const s = await getSession();
  const [m, i] = await Promise.all([s.db.from("organization_members").select("user_id, role, created_at, profiles(first_name, last_name, email, phone, job_title)").eq("organization_id", s.org).order("created_at"), s.caps.admin ? s.db.from("invitations").select("id, email, role, expires_at, created_at").eq("organization_id", s.org).is("accepted_at", null).is("revoked_at", null).order("created_at", { ascending: false }) : { data: [] }]);
  return <TeamView members={m.data ?? []} invites={i.data ?? []} />;
}
