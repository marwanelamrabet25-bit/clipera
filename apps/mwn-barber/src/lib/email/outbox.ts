import "server-only";
import { env } from "@/lib/env";
import { bookingEmail, bookingPhone } from "@/lib/contact";
import { serviceClient } from "@/lib/supabase/service";
import { trackingToken, sha256Hex } from "@/lib/tokens";
import { buildCalendar, bookingUid } from "@/lib/calendar/ics";
import { BOOKING_COLUMNS, SETTINGS_COLUMNS, type Booking, type Settings } from "@/lib/types";
import { renderEmail, stillRelevant, type EmailTemplate } from "./templates";
import { sendViaResend } from "./resend";

/** Délai avant chaque nouvelle tentative (minutes). */
const BACKOFF_MIN = [1, 5, 15, 60, 180, 360];

type OutboxRow = {
  id: string;
  booking_id: string | null;
  template: EmailTemplate;
  to_email: string;
  payload: Record<string, unknown>;
  idempotency_key: string;
  attempts: number;
  max_attempts: number;
};

export function trackingUrl(b: Pick<Booking, "id" | "reference">): string {
  return `${env.siteUrl()}/reservation/suivi?ref=${encodeURIComponent(b.reference)}&t=${trackingToken(b.id)}`;
}

function logoUrl(): string | null {
  // Version PNG dédiée : les messageries n'affichent pas toutes le WebP ou le SVG.
  // Une adresse locale (localhost) n'est pas joignable depuis une messagerie : on garde alors le nom en texte.
  const site = env.siteUrl();
  return process.env.NEXT_PUBLIC_BRAND_LOGO && !/localhost|127\.0\.0\.1/.test(site) ? `${site}/brand/logo-email.png` : null;
}

/**
 * Traite la file d'e-mails. Peut tourner en parallèle (réservation des lignes en base),
 * chaque tentative est enregistrée, l'échec d'un e-mail n'affecte jamais la réservation.
 */
export async function processOutbox(limit = 10): Promise<{ sent: number; failed: number; skipped: number }> {
  const db = serviceClient();
  const { data: rows, error } = await db.rpc("claim_emails", { p_limit: limit });
  if (error) {
    console.error("[outbox] claim", error.message);
    return { sent: 0, failed: 0, skipped: 0 };
  }
  const claimed = (rows ?? []) as OutboxRow[];
  if (!claimed.length) return { sent: 0, failed: 0, skipped: 0 };

  const { data: settingsRow } = await db.from("settings").select(SETTINGS_COLUMNS).eq("id", 1).single();
  const settings = settingsRow as unknown as Settings;
  const stats = { sent: 0, failed: 0, skipped: 0 };

  for (const row of claimed) {
    const outcome = await processOne(row, settings);
    stats[outcome]++;
  }
  return stats;
}

async function processOne(row: OutboxRow, settings: Settings): Promise<"sent" | "failed" | "skipped"> {
  const db = serviceClient();
  const finish = async (patch: Record<string, unknown>) => {
    await db.from("email_outbox").update({ locked_at: null, ...patch }).eq("id", row.id);
  };

  if (!row.booking_id) {
    await finish({ status: "skipped", last_error: "Aucune réservation associée" });
    return "skipped";
  }
  const { data: b } = await db
    .from("bookings")
    .select(`${BOOKING_COLUMNS}, confirm_token_hash, client:clients(first_name, last_name, email, phone)`)
    .eq("id", row.booking_id)
    .maybeSingle();
  const booking = b as unknown as (Booking & { confirm_token_hash: string | null; client: { first_name: string; last_name: string; email: string | null; phone: string | null } | null }) | null;

  if (!booking || !stillRelevant(row.template, booking)) {
    await finish({ status: "skipped", last_error: "Plus d'actualité (statut de la réservation changé)" });
    return "skipped";
  }
  const token = typeof row.payload.token === "string" ? row.payload.token : undefined;
  if (row.template === "accepted" && (!token || sha256Hex(token) !== booking.confirm_token_hash)) {
    await finish({ status: "skipped", last_error: "Lien remplacé par un envoi plus récent", payload: stripToken(row.payload) });
    return "skipped";
  }

  const to = row.to_email === "@admin" ? settings.admin_notification_email || env.adminNotificationEmail() : row.to_email;
  const from = env.emailFrom();
  let result;
  if (!to) {
    result = { ok: false as const, status: null, error: "Aucune adresse administrateur configurée (Paramètres ou ADMIN_NOTIFICATION_EMAIL)", retryable: true };
  } else if (!from) {
    result = { ok: false as const, status: null, error: "EMAIL_FROM n'est pas configurée", retryable: true };
  } else {
    const base = env.siteUrl();
    const rendered = renderEmail({
      template: row.template,
      booking,
      client: booking.client
        ? { ...booking.client, email: bookingEmail(booking), phone: bookingPhone(booking) }
        : null,
      settings,
      payload: row.payload,
      logoUrl: logoUrl(),
      links: {
        admin: `${base}/admin/reservations/${booking.id}`,
        tracking: trackingUrl(booking),
        book: `${base}/reserver`,
        confirm: token ? `${base}/reservation/confirmation?token=${token}` : undefined,
      },
    });
    const attachments = rendered.attachIcs
      ? [{
          filename: "rendez-vous-mwn-barber.ics",
          content_type: "text/calendar; charset=utf-8",
          content: Buffer.from(
            buildCalendar([{
              uid: bookingUid(booking.id),
              start: new Date(booking.starts_at),
              end: new Date(booking.ends_at),
              summary: `${booking.service_name} — MWN BARBER`,
              location: booking.location_type === "home"
                ? [booking.address_line, booking.postal_code, booking.city].filter(Boolean).join(" ")
                : settings.salon_address || settings.public_location_label,
              sequence: Math.floor(new Date(booking.updated_at).getTime() / 1000) % 100000,
            }], { method: "PUBLISH" }),
          ).toString("base64"),
        }]
      : undefined;
    result = await sendViaResend({
      from,
      to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      replyTo: row.template.startsWith("admin_") ? bookingEmail(booking) : env.emailReplyTo(),
      idempotencyKey: row.idempotency_key,
      attachments,
    });
  }

  await db.from("email_attempts").insert({
    email_id: row.id,
    ok: result.ok,
    http_status: result.ok ? 200 : result.status,
    error: result.ok ? (result.note ?? null) : result.error,
    provider_message_id: result.ok ? result.id : null,
  });

  if (result.ok) {
    await finish({
      status: "sent",
      sent_at: new Date().toISOString(),
      provider_message_id: result.id,
      last_error: result.note ?? null,
      payload: stripToken(row.payload),
    });
    await db.from("booking_events").insert({
      booking_id: booking.id, actor: "system", action: "email_sent", details: { template: row.template, provider_id: result.id },
    });
    return "sent";
  }

  const final = !result.retryable || row.attempts >= row.max_attempts;
  if (final) {
    await finish({ status: "failed", last_error: result.error, payload: stripToken(row.payload) });
    await db.from("booking_events").insert({
      booking_id: booking.id, actor: "system", action: "email_failed", details: { template: row.template, error: result.error },
    });
    await db.from("notifications").insert({
      type: "email_failed",
      title: "E-mail non envoyé",
      body: `${label(row.template)} — ${result.error}`.slice(0, 300),
      booking_id: booking.id,
    });
  } else {
    const wait = BACKOFF_MIN[Math.min(row.attempts - 1, BACKOFF_MIN.length - 1)]!;
    await finish({ status: "pending", last_error: result.error, next_attempt_at: new Date(Date.now() + wait * 60_000).toISOString() });
  }
  return "failed";
}

function stripToken(payload: Record<string, unknown>) {
  // Le jeton de confirmation n'est conservé que le temps de l'envoi.
  const { token: _token, ...rest } = payload;
  void _token;
  return rest;
}

export function label(template: EmailTemplate | string): string {
  const labels: Record<string, string> = {
    admin_new_request: "Nouvelle demande (à toi)",
    admin_client_cancelled: "Annulation client (à toi)",
    request_received: "Accusé de réception",
    accepted: "Acceptation + lien de confirmation",
    confirmed: "Confirmation",
    refused: "Refus",
    cancelled: "Annulation",
    modified: "Modification",
    expired: "Expiration",
    reminder: "Rappel",
  };
  return labels[template] ?? template;
}
