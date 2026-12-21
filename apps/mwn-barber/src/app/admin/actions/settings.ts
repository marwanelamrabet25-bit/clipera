"use server";
import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { allow } from "@/lib/rate-limit";
import { geocodeLine } from "@/lib/geo";
import { sendViaResend } from "@/lib/email/resend";
import { esc } from "@/lib/email/templates";
import { fail, fromDb, zodFieldErrors, type ActionResult } from "@/lib/admin/result";

const int = (min: number, max: number, msg = `Entre ${min} et ${max}`) =>
  z.coerce.number({ error: "Nombre attendu" }).int("Nombre entier attendu").min(min, msg).max(max, msg);

async function save(patch: Record<string, unknown>, message: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("settings").update(patch).eq("id", 1);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message };
}

// ── Activité ────────────────────────────────────────────────────────────
const businessSchema = z.object({
  admin_notification_email: z.string().trim().toLowerCase()
    .refine((s) => s === "" || z.email().safeParse(s).success, "Adresse e-mail invalide")
    .transform((s) => (s === "" ? null : s)),
  public_location_label: z.string().trim().min(2, "Requis").max(80, "80 caractères au maximum"),
});
export async function saveBusiness(input: z.input<typeof businessSchema>): Promise<ActionResult> {
  const p = businessSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  return save(p.data, "Informations enregistrées.");
}

// ── Réservation en ligne ────────────────────────────────────────────────
const flowSchema = z.object({
  booking_enabled: z.boolean(),
  pending_hold_hours: int(1, 336),
  confirmation_window_hours: int(1, 336),
  client_cancel_cutoff_hours: int(0, 336),
  max_active_requests_per_contact: int(1, 10),
});
export async function saveBookingFlow(input: z.input<typeof flowSchema>): Promise<ActionResult> {
  const p = flowSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  return save(p.data, p.data.booking_enabled ? "Réglages enregistrés." : "Réglages enregistrés. La réservation en ligne est en pause.");
}

// ── Lieu du salon (privé) ───────────────────────────────────────────────
const locationSchema = z.object({
  salon_address: z.string().trim().max(200, "200 caractères au maximum"),
  useAsTravelBase: z.boolean(),
});
export async function saveLocation(input: z.input<typeof locationSchema>): Promise<ActionResult<{ label: string | null }>> {
  const p = locationSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  const patch: Record<string, unknown> = { salon_address: p.data.salon_address || null };
  let label: string | null = null;
  if (p.data.useAsTravelBase && p.data.salon_address) {
    const g = await geocodeLine(p.data.salon_address);
    if (!g) {
      return fail("Adresse introuvable par le service de géolocalisation. Vérifie le code postal, ou décoche l'option pour l'enregistrer telle quelle.", {
        fieldErrors: { salon_address: "Adresse introuvable" },
      });
    }
    patch.base_latitude = g.latitude;
    patch.base_longitude = g.longitude;
    label = g.label;
  }
  const r = await save(patch, label ? `Adresse enregistrée. Distances calculées depuis : ${label}.` : "Adresse enregistrée.");
  return r.ok ? { ...r, data: { label } } : r;
}

// ── Déplacements ────────────────────────────────────────────────────────
const travelSchema = z.object({
  home_service_enabled: z.boolean(),
  travel_radius_km: z.string().trim().transform((s, ctx) => {
    if (s === "") return null;
    const n = Number(s.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0 || n > 200) {
      ctx.addIssue({ code: "custom", message: "Entre 1 et 200 km, ou vide" });
      return z.NEVER;
    }
    return Math.round(n * 10) / 10;
  }),
  travel_accepted_cities: z.string().transform((s) =>
    [...new Set(s.split(/[\n,;]+/).map((c) => c.trim()).filter(Boolean))].slice(0, 60),
  ),
  travel_fee: z.string().trim().transform((s, ctx) => {
    const n = s === "" ? 0 : Number(s.replace(",", ".").replace("€", ""));
    if (!Number.isFinite(n) || n < 0 || n > 1000) {
      ctx.addIssue({ code: "custom", message: "Montant invalide" });
      return z.NEVER;
    }
    return Math.round(n * 100);
  }),
  travel_minutes: int(0, 240),
});
export async function saveTravel(input: z.input<typeof travelSchema>): Promise<ActionResult> {
  const p = travelSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  const { travel_fee, ...rest } = p.data;
  return save({ ...rest, travel_fee_cents: travel_fee }, "Déplacements enregistrés.");
}

// ── E-mails ─────────────────────────────────────────────────────────────
const emailsSchema = z.object({
  request_receipt_enabled: z.boolean(),
  reminders_enabled: z.boolean(),
  reminder_hours_before: int(1, 168),
});
export async function saveEmailSettings(input: z.input<typeof emailsSchema>): Promise<ActionResult> {
  const p = emailsSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  return save(p.data, "Réglages des e-mails enregistrés.");
}

/**
 * Envoie un e-mail de test à l'adresse de notification. Le résultat affiché est celui renvoyé par Resend :
 * « accepté » uniquement si Resend a répondu avec un identifiant.
 */
export async function sendTestEmail(): Promise<ActionResult<{ id: string | null }>> {
  const { supabase, userId } = await requireAdmin();
  if (!(await allow(`test-email:${userId}`, 5, 3600))) return fail("Cinq essais par heure au maximum. Réessaie plus tard.");
  const { data } = await supabase.from("settings").select("admin_notification_email").eq("id", 1).single();
  const to = data?.admin_notification_email || env.adminNotificationEmail();
  const from = env.emailFrom();
  if (!to) return fail("Aucune adresse de notification n'est renseignée.");
  if (!from) return fail("EMAIL_FROM n'est pas configurée sur le serveur.");
  const when = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" }).format(new Date());
  const r = await sendViaResend({
    from,
    to,
    replyTo: env.emailReplyTo(),
    subject: "E-mail de test — MWN BARBER",
    text: `Ceci est un e-mail de test envoyé depuis l'administration MWN BARBER le ${when}.\nSi tu le reçois, l'envoi des e-mails fonctionne.`,
    html: `<p style="font-family:Arial,sans-serif;font-size:15px;color:#111">Ceci est un e-mail de test envoyé depuis l'administration <strong>MWN BARBER</strong> le ${esc(when)}.</p><p style="font-family:Arial,sans-serif;font-size:15px;color:#111">Si tu le reçois, l'envoi des e-mails fonctionne.</p>`,
    idempotencyKey: `test:${randomUUID()}`,
  });
  if (!r.ok) return fail(`Resend a refusé l'envoi : ${r.error}`);
  return {
    ok: true,
    data: { id: r.id },
    message: `Resend a accepté l'e-mail pour ${to}${r.id ? ` (identifiant ${r.id})` : ""}. Vérifie la boîte de réception, et les indésirables.`,
  };
}

// ── Données personnelles ────────────────────────────────────────────────
const retentionSchema = z.object({ retention_months: int(6, 120, "Entre 6 et 120 mois") });
export async function saveRetention(input: z.input<typeof retentionSchema>): Promise<ActionResult> {
  const p = retentionSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  return save(p.data, "Durée de conservation enregistrée.");
}

// ── Compte administrateur ───────────────────────────────────────────────
const passwordSchema = z
  .object({
    current: z.string().min(1, "Requis").max(200),
    next: z.string().min(12, "12 caractères au minimum").max(200, "200 caractères au maximum"),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Les deux saisies ne correspondent pas" })
  .refine((v) => v.next !== v.current, { path: ["next"], message: "Choisis un mot de passe différent de l'actuel" });

export async function changePassword(input: z.input<typeof passwordSchema>): Promise<ActionResult> {
  const { supabase, userId, email } = await requireAdmin();
  const p = passwordSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  if (!email) return fail("Adresse du compte introuvable.");
  if (!(await allow(`password:${userId}`, 5, 15 * 60))) return fail("Trop de tentatives. Réessaie dans 15 minutes.");

  // Vérifie le mot de passe actuel avec un client isolé (aucune session n'est enregistrée).
  const probe = createClient(env.supabaseUrl(), env.supabasePublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const check = await probe.auth.signInWithPassword({ email, password: p.data.current });
  if (check.error || check.data.user?.id !== userId) {
    return fail("Mot de passe actuel incorrect.", { fieldErrors: { current: "Incorrect" } });
  }
  await probe.auth.signOut({ scope: "local" });

  const { error } = await supabase.auth.updateUser({ password: p.data.next });
  if (error) return fail(error.message.includes("weak") ? "Mot de passe trop faible." : "Le mot de passe n'a pas pu être modifié.");
  return { ok: true, message: "Mot de passe modifié." };
}
