import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Role } from "./constants";

const CAPS: Record<string, Role[]> = {
  metier: ["proprietaire", "administrateur", "directeur", "agent"],
  gestion: ["proprietaire", "administrateur", "directeur"],
  admin: ["proprietaire", "administrateur"],
};
export type Caps = { metier: boolean; gestion: boolean; admin: boolean; proprietaire: boolean };

/** Utilisateur vérifié, organisation active, rôle et droits. L'interface s'y adapte ; la RLS reste l'autorité. */
export const getSession = cache(async () => {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) redirect("/connexion");
  const [{ data: profile }, { data: memberships }] = await Promise.all([
    db.from("profiles").select("*").eq("id", uid).maybeSingle(),
    db.from("organization_members").select("organization_id, role, organizations(id, name, is_personal)").eq("user_id", uid),
  ]);
  if (!profile || !memberships) redirect("/connexion?erreur=session");
  if (!memberships.length) redirect("/espace");
  const active = memberships.find((m) => m.organization_id === profile.active_organization_id) ?? memberships[0];
  const role = active.role as Role;
  const caps: Caps = { metier: CAPS.metier.includes(role), gestion: CAPS.gestion.includes(role), admin: CAPS.admin.includes(role), proprietaire: role === "proprietaire" };
  return {
    db, uid, profile, org: active.organization_id, orgName: active.organizations!.name, role, caps,
    memberships: memberships.map((m) => ({ id: m.organization_id, name: m.organizations!.name, role: m.role as Role })),
  };
});
export type Session = Awaited<ReturnType<typeof getSession>>;

export type Member = { id: string; name: string; role: Role; email: string };
export const getMembers = cache(async (): Promise<Member[]> => {
  const { db, org } = await getSession();
  const { data } = await db.from("organization_members").select("user_id, role, profiles(first_name, last_name, email)").eq("organization_id", org);
  return (data ?? []).map((m) => ({ id: m.user_id, role: m.role as Role, email: m.profiles!.email, name: `${m.profiles!.first_name} ${m.profiles!.last_name}`.trim() || m.profiles!.email })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
});
export const getStages = cache(async () => { const { db, org } = await getSession(); return (await db.from("pipeline_stages").select("*").eq("organization_id", org).order("position")).data ?? []; });
export const getStatuses = cache(async () => { const { db, org } = await getSession(); return (await db.from("property_statuses").select("*").eq("organization_id", org).order("position")).data ?? []; });
