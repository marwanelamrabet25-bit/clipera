import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { acces, aRelire } from "./abonnement/etat";
import { relireEspace } from "./abonnement/synchro";
import { createClient, type Db } from "./supabase/server";
import type { Role } from "./constants";

const CAPS: Record<string, Role[]> = {
  metier: ["proprietaire", "administrateur", "directeur", "agent"],
  gestion: ["proprietaire", "administrateur", "directeur"],
  admin: ["proprietaire", "administrateur"],
};
export type Caps = { metier: boolean; gestion: boolean; admin: boolean; proprietaire: boolean };

const ABONNEMENT = "organization_id, offered, status, plan, next_plan, amount_cents, trial_end, period_end, cancel_at, ended_at, access_until" as const;
/** Une panne de lecture est une panne, jamais « pas d'abonnement ». */
const lireAbonnements = async (db: Db) => { const { data, error } = await db.from("subscriptions").select(ABONNEMENT); if (error) throw new Error(`abonnements ${error.code}`); return data; };

/** Utilisateur vérifié, organisation active, rôle, droits et abonnement. L'interface s'y adapte ; la base reste l'autorité. */
export const lireSession = cache(async () => {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) redirect("/connexion");
  const [{ data: profile }, { data: memberships }, abonnements] = await Promise.all([
    db.from("profiles").select("*").eq("id", uid).maybeSingle(),
    db.from("organization_members").select("organization_id, role, organizations(id, name, is_personal)").eq("user_id", uid),
    lireAbonnements(db),
  ]);
  if (!profile || !memberships) redirect("/connexion?erreur=session");
  if (!memberships.length) redirect("/espace");
  const active = memberships.find((m) => m.organization_id === profile.active_organization_id) ?? memberships[0];
  const role = active.role as Role;
  const caps: Caps = { metier: CAPS.metier.includes(role), gestion: CAPS.gestion.includes(role), admin: CAPS.admin.includes(role), proprietaire: role === "proprietaire" };
  const org = active.organization_id; const ligne = abonnements.find((a) => a.organization_id === org); let etat = acces(ligne);
  if (ligne && aRelire(ligne)) { if (etat.ouvert) after(() => relireEspace(org)); else if (await relireEspace(org)) etat = acces((await lireAbonnements(db)).find((a) => a.organization_id === org)); }
  return {
    db, uid, profile, org, orgName: active.organizations!.name, role, caps, acces: etat,
    memberships: memberships.map((m) => ({ id: m.organization_id, name: m.organizations!.name, role: m.role as Role })),
  };
});
export type Session = Awaited<ReturnType<typeof lireSession>>;
/** Pour toutes les pages du logiciel : un espace qui n'a jamais été activé mène à l'activation de l'essai. Un espace terminé reste lisible. */
export async function getSession(): Promise<Session> { const s = await lireSession(); if (s.acces.etat === "jamais") redirect("/abonnement"); return s; }

export type Member = { id: string; name: string; role: Role; email: string };
export const getMembers = cache(async (): Promise<Member[]> => {
  const { db, org } = await lireSession();
  const { data } = await db.from("organization_members").select("user_id, role, profiles(first_name, last_name, email)").eq("organization_id", org);
  return (data ?? []).map((m) => ({ id: m.user_id, role: m.role as Role, email: m.profiles!.email, name: `${m.profiles!.first_name} ${m.profiles!.last_name}`.trim() || m.profiles!.email })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
});
export const getStages = cache(async () => { const { db, org } = await lireSession(); return (await db.from("pipeline_stages").select("*").eq("organization_id", org).order("position")).data ?? []; });
export const getStatuses = cache(async () => { const { db, org } = await lireSession(); return (await db.from("property_statuses").select("*").eq("organization_id", org).order("position")).data ?? []; });
