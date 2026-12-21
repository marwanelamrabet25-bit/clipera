"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { env } from "@/lib/env";
import { allow } from "@/lib/rate-limit";
import { randomBytes } from "node:crypto";
import { sha256Hex } from "@/lib/tokens";
import { ICLOUD_CALDAV_URL, discoverCalendars, fetchIcsFeed, type CalendarInfo } from "@/lib/calendar/caldav";
import { extractBusy } from "@/lib/calendar/busy";
import { removePushedEvents, syncCalendars, type SyncReport } from "@/lib/calendar/sync";
import { fail, fromDb, zodFieldErrors, type ActionResult } from "@/lib/admin/result";

/** Format d'un mot de passe spécifique à l'app Apple : xxxx-xxxx-xxxx-xxxx (lettres minuscules). */
const APP_PASSWORD = /^[a-z]{4}-[a-z]{4}-[a-z]{4}-[a-z]{4}$/;

const caldavSchema = z.object({
  username: z.string().trim().min(3, "Requis").max(200),
  password: z.string().trim().min(1, "Requis").max(200),
  serverUrl: z.string().trim().max(300).optional().default(""),
});

/**
 * Étape 1 : teste les identifiants (découverte des calendriers) et n'enregistre la connexion que s'ils fonctionnent.
 * Le mot de passe est chiffré avant d'atteindre la base ; il n'est jamais renvoyé au navigateur.
 */
export async function connectCaldav(input: z.input<typeof caldavSchema>): Promise<ActionResult<{ id: string; calendars: CalendarInfo[] }>> {
  const { supabase, userId } = await requireAdmin();
  const p = caldavSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  if (!(await allow(`caldav-connect:${userId}`, 8, 15 * 60))) return fail("Trop de tentatives. Réessaie dans 15 minutes.");

  const serverUrl = p.data.serverUrl || ICLOUD_CALDAV_URL;
  let url: URL;
  try {
    url = new URL(serverUrl);
  } catch {
    return fail("Adresse du serveur invalide.", { fieldErrors: { serverUrl: "Adresse invalide" } });
  }
  const insecureAllowed = process.env.ALLOW_INSECURE_CALENDAR_URLS === "1"; // tests locaux uniquement
  if (url.protocol !== "https:" && !(insecureAllowed && url.protocol === "http:")) {
    return fail("Le serveur doit être en https://.", { fieldErrors: { serverUrl: "https:// requis" } });
  }
  const isIcloud = url.hostname.endsWith("icloud.com");
  const password = isIcloud ? p.data.password.toLowerCase().replace(/\s+/g, "") : p.data.password;
  if (isIcloud && !APP_PASSWORD.test(password)) {
    return fail("Pour iCloud, utilise un mot de passe spécifique à l'app (format xxxx-xxxx-xxxx-xxxx), jamais ton mot de passe Apple.", {
      fieldErrors: { password: "Format attendu : xxxx-xxxx-xxxx-xxxx" },
    });
  }

  let calendars: CalendarInfo[];
  try {
    calendars = (await discoverCalendars({ serverUrl: url.toString(), username: p.data.username, password })).filter((c) => c.supportsEvents);
  } catch (e) {
    return fail((e as Error).message);
  }
  if (calendars.length === 0) return fail("Connexion réussie, mais aucun calendrier d'événements n'a été trouvé sur ce compte.");

  const { data, error } = await supabase.rpc("admin_create_calendar_connection", {
    p: {
      provider: "caldav",
      label: isIcloud ? "Calendrier iCloud" : url.hostname,
      server_url: url.toString(),
      username: p.data.username,
      secret_encrypted: encryptSecret(password),
      available_calendars: calendars,
      push_enabled: true,
      busy_enabled: true,
    },
  });
  if (error) return fromDb(error);
  // Pas de rafraîchissement ici : la fenêtre enchaîne sur le choix des calendriers, la page se met à jour ensuite.
  return { ok: true, data: { id: data as string, calendars }, message: `Identifiants vérifiés : ${calendars.length} calendrier${calendars.length > 1 ? "s" : ""} trouvé${calendars.length > 1 ? "s" : ""}.` };
}

const configSchema = z.object({
  targetUrl: z.string().nullable(),
  busyUrls: z.array(z.string()).max(20),
  pushEnabled: z.boolean(),
  busyEnabled: z.boolean(),
});

/** Étape 2 : choix du calendrier où recopier les rendez-vous, et de ceux qui bloquent des créneaux. Puis synchronisation réelle. */
export async function configureCaldav(id: string, input: z.input<typeof configSchema>): Promise<ActionResult<SyncReport | null>> {
  const { supabase } = await requireAdmin();
  const p = configSchema.safeParse(input);
  if (!p.success) return fail("Données invalides.");
  const { data: conn, error: readErr } = await supabase
    .from("calendar_connections").select("id, provider, available_calendars, target_calendar_url").eq("id", id).single();
  if (readErr || !conn) return fail("Connexion introuvable.");
  if (conn.provider !== "caldav") return fail("Cette connexion n'est pas un calendrier CalDAV.");
  const known = new Map(((conn.available_calendars ?? []) as CalendarInfo[]).map((c) => [c.url, c]));
  if (p.data.pushEnabled && !p.data.targetUrl) return fail("Choisis le calendrier où ajouter les rendez-vous.");
  if ((p.data.targetUrl && !known.has(p.data.targetUrl)) || p.data.busyUrls.some((u) => !known.has(u))) return fromDb({ message: "invalid_calendar" });

  const targetChanged = (p.data.targetUrl ?? null) !== (conn.target_calendar_url ?? null);
  const { error } = await supabase.from("calendar_connections").update({
    target_calendar_url: p.data.targetUrl,
    target_calendar_name: p.data.targetUrl ? known.get(p.data.targetUrl)!.name : null,
    busy_calendar_urls: [...new Set(p.data.busyUrls)],
    push_enabled: p.data.pushEnabled,
    busy_enabled: p.data.busyEnabled,
  }).eq("id", id);
  if (error) return fromDb(error);
  if (targetChanged && p.data.pushEnabled) {
    const { error: flagErr } = await supabase.rpc("admin_flag_calendar_resync");
    if (flagErr) return fromDb(flagErr);
  }
  const [report] = await syncCalendars({ only: id });
  refresh();
  if (report && !report.ok) return fail(`Réglages enregistrés, mais la synchronisation a échoué : ${report.error}`);
  return {
    ok: true,
    data: report ?? null,
    message: report ? `Synchronisé : ${report.pushed} rendez-vous mis à jour, ${report.busy} période${report.busy > 1 ? "s" : ""} occupée${report.busy > 1 ? "s" : ""} importée${report.busy > 1 ? "s" : ""}.` : "Réglages enregistrés.",
  };
}

/** Synchronisation immédiate d'une connexion : le résultat affiché est celui de l'opération réelle. */
export async function syncNow(id: string): Promise<ActionResult<SyncReport | null>> {
  const { userId } = await requireAdmin();
  if (!(await allow(`calendar-sync:${userId}`, 20, 15 * 60))) return fail("Trop de synchronisations rapprochées. Réessaie dans quelques minutes.");
  const [report] = await syncCalendars({ only: id });
  refresh();
  if (!report) return fail("Connexion introuvable.");
  if (!report.ok) return fail(`Échec de la synchronisation : ${report.error}`);
  return { ok: true, data: report, message: `Synchronisé : ${report.pushed} rendez-vous mis à jour, ${report.busy} période${report.busy > 1 ? "s" : ""} occupée${report.busy > 1 ? "s" : ""}.` };
}

/** Déconnexion. Sur demande, les événements ajoutés par MWN BARBER sont d'abord retirés du calendrier Apple. */
export async function disconnectCalendar(id: string, removeEvents: boolean): Promise<ActionResult<{ removed: number }>> {
  const { supabase } = await requireAdmin();
  let removed = 0;
  if (removeEvents) {
    try {
      removed = await removePushedEvents(id);
    } catch (e) {
      return fail(`Les événements n'ont pas pu être retirés (${(e as Error).message}). Rien n'a été supprimé : réessaie, ou déconnecte sans les retirer.`);
    }
  }
  const { error } = await supabase.rpc("admin_delete_calendar_connection", { p_id: id });
  if (error) return fromDb(error);
  refresh();
  return {
    ok: true,
    data: { removed },
    message: removeEvents ? `Calendrier déconnecté. ${removed} événement${removed > 1 ? "s" : ""} retiré${removed > 1 ? "s" : ""}.` : "Calendrier déconnecté. Les événements déjà ajoutés restent dans ton agenda.",
  };
}

const icsSchema = z.object({
  label: z.string().trim().max(80).optional().default(""),
  url: z.string().trim().min(8, "Requis").max(2000),
});

/** Abonnement à un calendrier ICS (lecture seule) : ses événements bloquent les créneaux, sans aucun détail conservé. */
export async function addIcsSubscription(input: z.input<typeof icsSchema>): Promise<ActionResult<{ busy: number }>> {
  const { supabase, userId } = await requireAdmin();
  const p = icsSchema.safeParse(input);
  if (!p.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(p.error.issues) });
  if (!(await allow(`ics-add:${userId}`, 10, 15 * 60))) return fail("Trop de tentatives. Réessaie dans 15 minutes.");
  let doc: string;
  try {
    doc = await fetchIcsFeed(p.data.url);
  } catch (e) {
    return fail((e as Error).message, { fieldErrors: { url: "Lien inutilisable" } });
  }
  const busy = extractBusy([doc], new Date(), new Date(Date.now() + 60 * 86400_000)).length;
  const { data, error } = await supabase.rpc("admin_create_calendar_connection", {
    p: { provider: "ics", label: p.data.label || "Calendrier importé", secret_encrypted: encryptSecret(p.data.url), push_enabled: false, busy_enabled: true },
  });
  if (error) return fromDb(error);
  const [report] = await syncCalendars({ only: data as string });
  refresh();
  if (report && !report.ok) return fail(`Calendrier ajouté, mais l'import a échoué : ${report.error}`);
  return { ok: true, data: { busy }, message: `Calendrier ajouté : ${report?.busy ?? busy} période${(report?.busy ?? busy) > 1 ? "s" : ""} occupée${(report?.busy ?? busy) > 1 ? "s" : ""} importée${(report?.busy ?? busy) > 1 ? "s" : ""}.` };
}

export async function renameConnection(id: string, label: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const v = label.trim().slice(0, 80);
  if (!v) return fail("Nom requis.");
  const { error } = await supabase.from("calendar_connections").update({ label: v }).eq("id", id);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Nom enregistré." };
}

// ── Export : lien d'abonnement privé ────────────────────────────────────
function feedUrl(token: string) {
  return `${env.siteUrl()}/api/calendar/feed/${token}.ics`;
}

/** Crée (ou remplace) le lien privé. L'ancien lien cesse aussitôt de fonctionner. */
export async function regenerateFeed(): Promise<ActionResult<{ url: string }>> {
  const { supabase } = await requireAdmin();
  const token = randomBytes(32).toString("hex");
  const { error } = await supabase.rpc("admin_set_ics_feed", { p_hash: sha256Hex(token), p_encrypted: encryptSecret(token) });
  if (error) return fromDb(error);
  refresh();
  return { ok: true, data: { url: feedUrl(token) }, message: "Nouveau lien créé. L'ancien ne fonctionne plus." };
}

export async function revokeFeed(): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_set_ics_feed", { p_hash: null, p_encrypted: null });
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Lien désactivé." };
}

export async function setFeedIncludesAccepted(value: boolean): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("settings").update({ ics_feed_include_accepted: value }).eq("id", 1);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: value ? "Les demandes acceptées apparaîtront aussi (en provisoire)." : "Seuls les rendez-vous confirmés apparaissent." };
}
