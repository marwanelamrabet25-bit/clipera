"use server";
import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createBare } from "@supabase/supabase-js";
import { z } from "zod";
import { act, affected, explain, fieldErrors, must, UserError, type Result } from "@/lib/action";
import * as S from "@/lib/schemas";
import { lireSession } from "@/lib/session";
import { adminClient, createClient } from "@/lib/supabase/server";
import { invitationEmail, sendEmail } from "@/lib/email";
import { after } from "next/server";
import { estFormule } from "@/content/offre";
import { arreterAvantSuppression, confirmerSuppression } from "@/lib/abonnement/arret";
import { EXPERIENCE } from "@/content/experience";
import { inscriptionsOuvertes } from "@/lib/abonnement/stripe";
import { noter } from "@/lib/mesure/serveur";
import { invitationDans, safePath } from "@/lib/safe-path";
import { ROLE, type Role } from "@/lib/constants";

const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100";
/** Page qui ouvre la session après un clic dans un email, quel que soit le modèle d’email de Supabase. */
const landing = (path: string) => `${site()}/auth/confirm?next=${encodeURIComponent(path)}`;
const authError = (e: { code?: string; status?: number }) =>
  ({ invalid_credentials: "Email ou mot de passe incorrect.", email_not_confirmed: "Confirmez d’abord votre adresse : le lien est dans l’email que nous vous avons envoyé.", weak_password: "Ce mot de passe est trop simple.", same_password: "Choisissez un mot de passe différent de l’actuel.", over_email_send_rate_limit: "Trop d’emails demandés. Réessayez dans quelques minutes.", over_request_rate_limit: "Trop de tentatives. Réessayez dans quelques minutes.", user_already_exists: "Un compte existe déjà avec cette adresse.", email_exists: "Un compte existe déjà avec cette adresse." } as Record<string, string>)[e.code ?? ""] ?? "Le service de connexion ne répond pas. Réessayez dans un instant.";

export async function signIn(raw: unknown, next?: string): Promise<Result> {
  const p = S.signInSchema.safeParse(raw);
  if (!p.success) return { ok: false, error: "Vérifiez les champs signalés.", fields: fieldErrors(p.error) };
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword({ email: p.data.email.trim().toLowerCase(), password: p.data.password });
  if (error) return { ok: false, error: authError(error), confirm: error.code === "email_not_confirmed" ? "resend" : undefined };
  redirect(safePath(next));
}
/** Crée le compte. Renvoie la page suivante, ou l'adresse à confirmer si la vérification par email est activée dans Supabase. */
export async function signUp(raw: unknown, next?: string, version?: string | null): Promise<Result<{ email: string; suite?: string }>> {
  const suite = safePath(next), formule = new URLSearchParams(suite.split("?")[1]).get("formule"), invitation = invitationDans(next); const db = await createClient();
  if (invitation) { const { data } = await db.rpc("invitation_preview", { p_token: invitation.split("/").pop()! }); if (data?.[0]?.state !== "valide") return { ok: false, error: "Cette invitation n’est plus valable. Demandez-en une nouvelle à votre agence." }; }
  else if (!(await inscriptionsOuvertes())) return { ok: false, error: "Les inscriptions ne sont pas encore ouvertes." };
  const p = S.signUpSchema.safeParse(raw);
  if (!p.success) return { ok: false, error: "Vérifiez les champs signalés.", fields: fieldErrors(p.error) };
  const { email, password, first_name, last_name } = p.data;
  const { data, error } = await db.auth.signUp({ email, password, options: { data: { first_name, last_name }, emailRedirectTo: landing(suite) } });
  if (error) return { ok: false, error: authError(error), ...(error.code === "user_already_exists" || error.code === "email_exists" ? { confirm: "existe" } : error.code === "weak_password" ? { fields: { password: authError(error) } } : {}) };
  if (data.session && !invitation) after(() => noter("inscription_terminee", data.user!.id, estFormule(formule) ? formule : null, EXPERIENCE.active && EXPERIENCE.variantes.some((v) => v.id === version) ? version! : null));
  return { ok: true, data: { email, ...(data.session ? { suite } : {}) } }; // sans session, même réponse si l'adresse existe déjà : on ne révèle pas les comptes
}
export async function resendConfirmation(email: string, next?: string): Promise<Result> {
  const e = z.email().safeParse(email.trim().toLowerCase()); if (!e.success) return { ok: false, error: "Adresse email invalide" };
  const { error } = await (await createClient()).auth.resend({ type: "signup", email: e.data, options: { emailRedirectTo: landing(safePath(next)) } });
  return error ? { ok: false, error: authError(error) } : { ok: true };
}
export async function requestReset(raw: unknown): Promise<Result> {
  const p = z.object({ email: z.preprocess((v) => String(v ?? "").trim().toLowerCase(), z.email("Adresse email invalide")) }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Adresse email invalide", fields: fieldErrors(p.error) };
  const { error } = await (await createClient()).auth.resetPasswordForEmail(p.data.email, { redirectTo: landing("/nouveau-mot-de-passe") });
  return error && error.status === 429 ? { ok: false, error: authError(error) } : { ok: true };
}
export async function setNewPassword(raw: unknown): Promise<Result> {
  const p = S.newPasswordSchema.safeParse(raw);
  if (!p.success) return { ok: false, error: "Vérifiez les champs signalés.", fields: fieldErrors(p.error) };
  const db = await createClient(); const { error } = await db.auth.updateUser({ password: p.data.password });
  if (error) return { ok: false, error: error.status === 401 || error.status === 403 ? "Le lien a expiré. Demandez-en un nouveau." : authError(error) };
  await db.auth.signOut({ scope: "others" });
  return { ok: true };
}
/** Depuis les paramètres : le mot de passe actuel est revérifié par Supabase Auth, sans toucher à la session en cours. */
export async function changePassword(raw: unknown): Promise<Result> {
  const p = S.changePasswordSchema.safeParse(raw); if (!p.success) return { ok: false, error: "Vérifiez les champs signalés.", fields: fieldErrors(p.error) };
  const { profile } = await lireSession(); const probe = createBare(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await probe.auth.signInWithPassword({ email: profile.email, password: p.data.current });
  if (error) return error.code === "invalid_credentials" ? { ok: false, error: "Vérifiez les champs signalés.", fields: { current: "Mot de passe actuel incorrect" } } : { ok: false, error: authError(error) };
  await probe.auth.signOut({ scope: "local" }); return setNewPassword({ password: p.data.password, confirm: p.data.confirm });
}
export async function signOut() { await (await createClient()).auth.signOut({ scope: "local" }); redirect("/connexion"); }

// ───────── Espaces ─────────
export async function switchOrganization(id: string): Promise<Result> {
  return act(z.guid(), id, async (v, s) => { affected(await s.db.from("profiles").update({ active_organization_id: v }).eq("id", s.uid).select("id")); });
}
export async function createOrganization(name: string): Promise<Result> {
  const db = await createClient(); const n = z.string().trim().min(1).max(120).safeParse(name);
  if (!n.success) return { ok: false, error: "Donnez un nom à l’espace." };
  const { data, error } = await db.rpc("create_organization", { p_name: n.data });
  if (error) return { ok: false, error: explain(error) };
  revalidatePath("/", "layout"); return { ok: true, id: data };
}
export async function acceptInvitation(token: string): Promise<Result> {
  const db = await createClient(); const { error } = await db.rpc("accept_invitation", { p_token: String(token).slice(0, 200) });
  if (error) return { ok: false, error: explain(error) };
  revalidatePath("/", "layout"); redirect("/tableau-de-bord");
}
const ARRET = "L’abonnement n’a pas pu être arrêté chez Stripe, donc rien n’a été supprimé. Réessayez dans un instant.";
export async function deleteOrganization(confirmName: string): Promise<Result> {
  const s = await lireSession();
  if (confirmName.trim() !== s.orgName) return { ok: false, error: "Le nom saisi ne correspond pas." };
  if (!s.caps.proprietaire) return { ok: false, error: "Seul le propriétaire peut supprimer l’espace." };
  const arret = await arreterAvantSuppression(s.org); if (!arret) return { ok: false, error: ARRET };
  await emptyStorage(s.org);
  const { error } = await s.db.rpc("delete_organization", { p_org: s.org });
  if (error) return { ok: false, error: explain(error) };
  after(() => confirmerSuppression(arret));
  revalidatePath("/", "layout"); redirect("/tableau-de-bord");
}
async function emptyStorage(org: string) {
  const { db } = await lireSession();
  for (const [bucket, table] of [["documents", "documents"], ["photos", "property_photos"]] as const)
    for (;;) {
      const { data } = await db.from(table).select("id, storage_path").eq("organization_id", org).limit(100);
      if (!data?.length) break;
      await db.storage.from(bucket).remove(data.map((d) => d.storage_path));
      const { error } = await db.from(table).delete().in("id", data.map((d) => d.id)); if (error) break;
    }
}
export async function deleteAccount(confirmEmail: string): Promise<Result> {
  const s = await lireSession(); const admin = adminClient();
  if (confirmEmail.trim().toLowerCase() !== s.profile.email) return { ok: false, error: "L’adresse saisie ne correspond pas." };
  if (!admin) return { ok: false, error: "La suppression de compte n’est pas activée sur ce serveur. Contactez l’administrateur." };
  const { data: mine } = await s.db.from("organization_members").select("organization_id, role, organizations(name)").eq("user_id", s.uid);
  for (const m of mine ?? []) {
    if (m.role !== "proprietaire") continue;
    const { data: others } = await s.db.from("organization_members").select("user_id, role").eq("organization_id", m.organization_id).neq("user_id", s.uid);
    if (others?.length && !others.some((o) => o.role === "proprietaire")) return { ok: false, error: `« ${m.organizations!.name} » compte d’autres membres : nommez d’abord un autre propriétaire dans Équipe.` };
    if (!others?.length) { const arret = await arreterAvantSuppression(m.organization_id); if (!arret) return { ok: false, error: ARRET }; after(() => confirmerSuppression(arret)); await emptyStorage(m.organization_id); const { error } = await s.db.rpc("delete_organization", { p_org: m.organization_id }); if (error) return { ok: false, error: explain(error) }; }
  }
  const { error } = await admin.auth.admin.deleteUser(s.uid);
  if (error) return { ok: false, error: "La suppression a échoué. Réessayez." };
  await s.db.auth.signOut({ scope: "local" }); redirect("/connexion?message=compte-supprime");
}

// ───────── Équipe ─────────
export async function inviteMember(raw: unknown): Promise<Result<{ url: string; sent: boolean }>> {
  return act(S.invitationSchema, raw, async (v, s) => {
    const { data: already } = await s.db.from("organization_members").select("user_id, profiles!inner(email)").eq("organization_id", s.org).eq("profiles.email", v.email);
    if (already?.length) throw new UserError("Cette personne fait déjà partie de l’équipe.");
    await s.db.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("organization_id", s.org).eq("email", v.email).is("accepted_at", null).is("revoked_at", null);
    const token = randomBytes(32).toString("base64url");
    must(await s.db.from("invitations").insert({ organization_id: s.org, email: v.email, role: v.role, token_hash: createHash("sha256").update(token).digest("hex") }).select("id"));
    const url = `${site()}/invitation/${token}`; const inviter = `${s.profile.first_name} ${s.profile.last_name}`.trim();
    const m = invitationEmail({ org: s.orgName, inviter, role: ROLE[v.role], url });
    return { ok: true, data: { url, sent: await sendEmail(v.email, `${inviter} vous invite sur PILOT IMMO`, m.html, m.text) } };
  });
}
export async function revokeInvitation(id: string): Promise<Result> { return act(z.guid(), id, async (v, s) => { affected(await s.db.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("id", v).eq("organization_id", s.org).select("id")); }); }
export async function setMemberRole(userId: string, role: Role): Promise<Result> {
  return act(z.object({ u: z.guid(), role: z.enum(["proprietaire", "administrateur", "directeur", "agent", "assistant"]) }), { u: userId, role }, async (v, s) => { affected(await s.db.from("organization_members").update({ role: v.role }).eq("organization_id", s.org).eq("user_id", v.u).select("user_id")); });
}
export async function removeMember(userId: string): Promise<Result> { return act(z.guid(), userId, async (v, s) => { affected(await s.db.from("organization_members").delete().eq("organization_id", s.org).eq("user_id", v).select("user_id")); }); }

// ───────── Réglages ─────────
export async function saveProfile(_i: string | null, raw: unknown): Promise<Result> { return act(S.profileSchema, raw, async (v, s) => { affected(await s.db.from("profiles").update(v).eq("id", s.uid).select("id")); }); }
export async function savePreferences(p: { rappels?: boolean; resume?: boolean }): Promise<Result> {
  return act(z.object({ rappels: z.boolean().optional(), resume: z.boolean().optional() }), p, async (v, s) => { affected(await s.db.from("profiles").update({ preferences: { ...(s.profile.preferences as object), ...v } }).eq("id", s.uid).select("id")); });
}
export async function saveOrganization(_i: string | null, raw: unknown): Promise<Result> { return act(S.organizationSchema, raw, async (v, s) => { affected(await s.db.from("organizations").update(v).eq("id", s.org).select("id")); }); }
export async function saveRetention(months: number): Promise<Result> { return act(z.number().int().min(6).max(120), months, async (v, s) => { affected(await s.db.from("organizations").update({ retention_months: v }).eq("id", s.org).select("id")); }); }
export async function saveRule(rule: string, patch: { enabled?: boolean; threshold?: number; priority?: number }): Promise<Result> {
  return act(z.object({ enabled: z.boolean().optional(), threshold: z.number().int().min(0).max(365).optional(), priority: z.number().int().min(1).max(3).optional() }), patch, async (v, s) => { affected(await s.db.from("automation_rules").update(v).eq("organization_id", s.org).eq("rule", rule).select("rule")); });
}
const listItem = z.object({ id: z.guid().optional(), label: z.string().trim().min(1, "Un libellé est vide").max(40), kind: z.string() });
/** Étapes et statuts : renommer, réordonner, ajouter, retirer (impossible s'il reste des dossiers dessus). */
export async function saveList(which: "etapes" | "statuts", items: unknown): Promise<Result> {
  return act(z.array(listItem).min(2, "Gardez au moins deux lignes").max(30), items, async (v, s) => {
    if (new Set(v.map((x) => x.label.toLowerCase())).size !== v.length) throw new UserError("Deux lignes portent le même nom.");
    const stages = which === "etapes"; const table = stages ? "pipeline_stages" : "property_statuses";
    const kinds = stages ? ["ouvert", "gagne", "perdu"] : ["amont", "marche", "engage", "clos"];
    if (v.some((x) => !kinds.includes(x.kind))) throw new UserError("Catégorie inconnue.");
    if (stages ? !v.some((x) => x.kind === "ouvert") || !v.some((x) => x.kind === "gagne") : !v.some((x) => x.kind === "marche")) throw new UserError(stages ? "Gardez au moins une étape ouverte et une étape « vente conclue »." : "Gardez au moins un statut « en vente ».");
    const cur = must(await s.db.from(table).select("id").eq("organization_id", s.org));
    for (const c of cur.filter((c) => !v.some((x) => x.id === c.id))) {
      const r = await s.db.from(table).delete().eq("id", c.id).select("id");
      if (r.error?.code === "23503") throw new UserError(stages ? "Des dossiers sont encore sur une étape retirée. Déplacez-les d’abord." : "Des biens utilisent encore un statut retiré. Changez-les d’abord."); affected(r);
    }
    for (const x of v.filter((x) => x.id)) affected(await s.db.from(table).update({ label: `${x.label.slice(0, 30)}~${x.id!.slice(0, 6)}` }).eq("id", x.id!).select("id")); // libellés provisoires : évite les collisions lors d'un échange de noms
    for (const [i, x] of v.entries()) {
      if (stages) { const row = { label: x.label, kind: x.kind, position: i + 1 }; if (x.id) affected(await s.db.from("pipeline_stages").update(row).eq("id", x.id).select("id")); else must(await s.db.from("pipeline_stages").insert({ ...row, organization_id: s.org }).select("id")); }
      else { const row = { label: x.label, category: x.kind, position: i + 1 }; if (x.id) affected(await s.db.from("property_statuses").update(row).eq("id", x.id).select("id")); else must(await s.db.from("property_statuses").insert({ ...row, organization_id: s.org }).select("id")); }
    }
  });
}
export async function toggleRequirement(entity: "mandat" | "transaction", category: string, label: string, on: boolean): Promise<Result> {
  return act(z.object({ e: z.enum(["mandat", "transaction"]), c: z.string().max(40), l: z.string().max(80), on: z.boolean() }), { e: entity, c: category, l: label, on }, async (v, s) => {
    if (v.on) must(await s.db.from("document_requirements").upsert({ organization_id: s.org, entity_type: v.e, category: v.c, label: v.l, position: 50 }, { onConflict: "organization_id,entity_type,category" }).select("id"));
    else affected(await s.db.from("document_requirements").delete().eq("organization_id", s.org).eq("entity_type", v.e).eq("category", v.c).select("id"));
  });
}
export async function saveObjective(raw: unknown): Promise<Result> { return act(S.objectiveSchema, raw, async (v, s) => { must(await s.db.from("objectives").upsert({ ...v, organization_id: s.org }, { onConflict: "organization_id,user_id,month,metric" }).select("id")); }); }
export async function deleteObjective(id: string): Promise<Result> { return act(z.guid(), id, async (v, s) => { affected(await s.db.from("objectives").delete().eq("id", v).eq("organization_id", s.org).select("id")); }); }

// ───────── Notifications & alertes ─────────
export async function getNotifications() {
  const s = await lireSession(); const { data: unread } = await s.db.rpc("refresh_notifications");
  const { data } = await s.db.from("notifications").select("id, type, title, body, link, read_at, created_at").eq("organization_id", s.org).order("created_at", { ascending: false }).limit(30);
  return { unread: unread ?? 0, items: data ?? [] };
}
export async function markNotificationsRead(id?: string) {
  const s = await lireSession(); let q = s.db.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", s.uid).is("read_at", null); if (id) q = q.eq("id", id); await q;
}
export async function dismissAlert(key: string, days: number): Promise<Result> {
  return act(z.object({ key: z.string().max(120), days: z.number().int().min(1).max(365) }), { key, days }, async (v, s) => { must(await s.db.from("alert_dismissals").upsert({ user_id: s.uid, organization_id: s.org, alert_key: v.key, until: new Date(Date.now() + v.days * 864e5).toISOString() }, { onConflict: "user_id,organization_id,alert_key" }).select("alert_key")); });
}
