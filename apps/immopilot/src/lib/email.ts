import "server-only";
import nodemailer from "nodemailer";

export const emailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
/** Envoi réel par SMTP. Renvoie false si l'envoi n'est pas configuré ou a échoué : l'écran propose alors de copier le lien. */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  if (!emailConfigured()) return false;
  try {
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_PORT === "465", auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined, connectionTimeout: 8000 });
    await t.sendMail({ from: process.env.SMTP_FROM, to, subject, html, text });
    return true;
  } catch (e) { console.error("smtp", (e as Error).message); return false; }
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function invitationEmail(o: { org: string; inviter: string; role: string; url: string }) {
  const text = `${o.inviter} vous invite à rejoindre « ${o.org} » sur PILOT IMMO (rôle : ${o.role}).\n\nAccepter l’invitation : ${o.url}\n\nCe lien est valable 7 jours.`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#F7F9FC;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#182230"><table role="presentation" width="100%"><tr><td align="center" style="padding:40px 16px"><table role="presentation" style="max-width:480px;width:100%;background:#fff;border:1px solid #EAECF0;border-radius:12px"><tr><td style="padding:32px"><div style="font-weight:700;letter-spacing:.04em;font-size:14px;color:#101828">PILOT IMMO</div><h1 style="font-size:20px;line-height:28px;margin:24px 0 8px;color:#101828">${esc(o.inviter)} vous invite à rejoindre ${esc(o.org)}</h1><p style="font-size:15px;line-height:24px;margin:0 0 24px;color:#475467">Vous y travaillerez avec le rôle « ${esc(o.role)} ».</p><a href="${esc(o.url)}" style="display:inline-block;background:#2B6BE4;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px">Accepter l’invitation</a><p style="font-size:13px;line-height:20px;margin:24px 0 0;color:#667085">Ce lien est valable 7 jours et réservé à votre adresse.</p></td></tr></table></td></tr></table></body></html>`;
  return { text, html };
}
