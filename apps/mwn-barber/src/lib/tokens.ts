import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

function hmac(purpose: string, value: string): string {
  return createHmac("sha256", env.appSecret()).update(`${purpose}:${value}`).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Lien de suivi d'une demande : signé, sans rien stocker, toujours renvoyable. */
export function trackingToken(bookingId: string): string {
  return hmac("track", bookingId).slice(0, 32);
}

export function verifyTrackingToken(bookingId: string, token: string): boolean {
  return safeEqual(trackingToken(bookingId), token);
}

/** Jeton du formulaire public : prouve qu'il a été affiché par notre serveur, et quand. */
export function formToken(now = Date.now()): string {
  const ts = String(now);
  return `${ts}.${hmac("form", ts).slice(0, 24)}`;
}

/** Vérifie le jeton de formulaire : signé, rempli en plus de `minMs` et moins de 2 heures. */
export function verifyFormToken(token: string | null | undefined, minMs = 2500, now = Date.now()): boolean {
  if (!token) return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig || !safeEqual(hmac("form", ts).slice(0, 24), sig)) return false;
  const age = now - Number(ts);
  return age >= minMs && age <= 2 * 3600_000;
}

/** Empreinte de l'adresse IP (jamais stockée en clair). */
export function ipFingerprint(ip: string): string {
  return createHash("sha256").update(`${env.appSecret()}:ip:${ip}`).digest("hex").slice(0, 32);
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
