import { cookies } from "next/headers";
import { getMembers, getSession, getStages, getStatuses } from "@/lib/session";
import { parisDate } from "@/lib/format";
import { Shell } from "@/components/shell/shell";
import { aiConfigured, voiceConfigured } from "@/lib/ai/config";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  const [members, stages, statuses, jar] = await Promise.all([getMembers(), getStages(), getStatuses(), cookies()]);
  return (
    <Shell collapsed={jar.get("nav")?.value === "0"} app={{
      uid: s.uid, firstName: s.profile.first_name, fullName: `${s.profile.first_name} ${s.profile.last_name}`.trim() || s.profile.email, email: s.profile.email, org: s.org, orgName: s.orgName, role: s.role, caps: s.caps, members, memberships: s.memberships,
      stages: stages.map(({ id, label, kind, position }) => ({ id, label, kind, position })), statuses: statuses.map(({ id, label, category, position }) => ({ id, label, category, position })),
      today: parisDate(), ai: aiConfigured(), voice: voiceConfigured(), prefs: (s.profile.preferences ?? {}) as { rappels?: boolean; resume?: boolean },
    }}>{children}</Shell>
  );
}
