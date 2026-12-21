import "server-only";
import { env } from "@/lib/env";

export type OutgoingEmail = {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string | null;
  idempotencyKey: string;
  attachments?: { filename: string; content: string; content_type?: string }[];
};

export type SendResult =
  | { ok: true; id: string | null; note?: string }
  | { ok: false; status: number | null; error: string; retryable: boolean };

/**
 * Envoi via l'API Resend. « ok » signifie que Resend a accepté l'e-mail (identifiant renvoyé) :
 * c'est la seule condition pour afficher « envoyé » dans l'application.
 */
export async function sendViaResend(mail: OutgoingEmail): Promise<SendResult> {
  const key = env.resendApiKey();
  if (!key) return { ok: false, status: null, error: "RESEND_API_KEY n'est pas configurée", retryable: true };

  let res: Response;
  try {
    res = await fetch(`${env.resendApiUrl()}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": mail.idempotencyKey.slice(0, 256),
      },
      body: JSON.stringify({
        from: mail.from,
        to: [mail.to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch (e) {
    return { ok: false, status: null, error: `Réseau : ${(e as Error).message}`, retryable: true };
  }

  let body: { id?: string; name?: string; message?: string } = {};
  try {
    body = await res.json();
  } catch {
    // Réponse non JSON : traitée selon le code HTTP.
  }

  if (res.ok && body.id) return { ok: true, id: body.id };
  if (res.ok) return { ok: false, status: res.status, error: "Réponse de Resend sans identifiant", retryable: true };

  const detail = `${res.status} ${body.name ?? ""} ${body.message ?? ""}`.trim();
  // Même clé déjà utilisée pour un envoi accepté : l'e-mail est déjà parti, on ne le renvoie pas.
  if (res.status === 409 && body.name === "invalid_idempotent_request") {
    return { ok: true, id: null, note: "Déjà accepté par Resend sous cette clé d'idempotence" };
  }
  const retryable = res.status === 409 || res.status === 429 || res.status >= 500 || res.status === 401 || res.status === 403;
  return { ok: false, status: res.status, error: detail, retryable };
}
