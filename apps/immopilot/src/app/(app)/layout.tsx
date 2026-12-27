import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getMembers, lireSession, getStages, getStatuses } from "@/lib/session";
import { parisDate } from "@/lib/format";
import { estPilote } from "@/lib/pilotage";
import { Shell } from "@/components/shell/shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await lireSession();
  // Espace jamais activé : on va droit à l'activation, sans montrer le logiciel. Les paramètres restent ouverts, pour l'export et la suppression du compte. Les pages vérifient aussi, voir getSession.
  if (s.acces.etat === "jamais" && !/^\/(parametres|pilotage)/.test((await headers()).get("x-chemin") ?? "")) redirect("/abonnement");
  const [members, stages, statuses, jar, pilote] = await Promise.all([getMembers(), getStages(), getStatuses(), cookies(), estPilote()]);
  return (
    <Shell collapsed={jar.get("nav")?.value === "0"} app={{
      uid: s.uid, firstName: s.profile.first_name, fullName: `${s.profile.first_name} ${s.profile.last_name}`.trim() || s.profile.email, email: s.profile.email, org: s.org, orgName: s.orgName, role: s.role, caps: s.caps, members, memberships: s.memberships,
      stages: stages.map(({ id, label, kind, position }) => ({ id, label, kind, position })), statuses: statuses.map(({ id, label, category, position }) => ({ id, label, category, position })),
      today: parisDate(), acces: s.acces, pilote, prefs: (s.profile.preferences ?? {}) as { rappels?: boolean; resume?: boolean },
    }}>{children}</Shell>
  );
}
