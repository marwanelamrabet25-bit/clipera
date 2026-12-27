import "server-only";
import nodemailer from "nodemailer";
import { gabarit } from "./gabarit-email";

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
export function invitationEmail(o: { org: string; inviter: string; role: string; url: string }) {
  return gabarit({ titre: `${o.inviter} vous invite à rejoindre ${o.org}`, intro: [`Vous y travaillerez avec le rôle « ${o.role} ».`], bouton: { texte: "Accepter l’invitation", url: o.url }, pied: "Ce lien est valable 7 jours et réservé à votre adresse." });
}
