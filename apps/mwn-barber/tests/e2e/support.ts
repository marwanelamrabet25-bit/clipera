/**
 * Outils partagés des tests de bout en bout.
 * Données de test : e-mails @e2e.test et noms « E2E », supprimés avant et après la suite.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import pg from "pg";

export const ROOT = path.resolve(__dirname, "../..");
export const AUTH_FILE = path.join(__dirname, ".auth/admin.json");
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@mwn-barber.test";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "local-admin-password-2026";
export const DB_URL = process.env.MWN_LOCAL_DB_URL ?? "postgres://postgres:postgres@127.0.0.1:5432/mwn_local";

export function localEnv(): Record<string, string> {
  const file = path.join(ROOT, ".local-stack/env");
  if (!existsSync(file)) throw new Error("Pile locale absente : lance scripts/local-stack/start.sh");
  const out: Record<string, string> = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]!] = m[2]!.replace(/^"(.*)"$/, "$1");
  }
  return out;
}
export const ENV = localEnv();
export const MOCK = (ENV.RESEND_API_URL ?? "http://127.0.0.1:54330").replace(/\/$/, "");

let pool: pg.Pool | null = null;
export function db() {
  pool ??= new pg.Pool({ connectionString: DB_URL, max: 3 });
  return pool;
}
export async function closeDb() {
  await pool?.end();
  pool = null;
}
export async function q<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) {
  return (await db().query<T>(sql, params)).rows;
}
async function asRole<T extends pg.QueryResultRow>(role: string, sub: string | null, sql: string, params: unknown[]) {
  const c = await db().connect();
  try {
    await c.query("begin");
    await c.query(`set local role ${role}`);
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role, sub })]);
    const r = await c.query<T>(sql, params);
    await c.query("commit");
    return r.rows;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
export const asService = <T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) => asRole<T>("service_role", null, sql, params);
export async function asAdmin<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) {
  const [a] = await q<{ user_id: string }>("select user_id from admins limit 1");
  return asRole<T>("authenticated", a!.user_id, sql, params);
}

export const uid = () => Math.random().toString(36).slice(2, 8);
export const phone = () => `06${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
export const e2eEmail = (label: string) => `${label}-${uid()}@e2e.test`;

export async function serviceId(): Promise<string> {
  const [s] = await q<{ id: string }>("select id from services where active order by sort_order limit 1");
  return s!.id;
}
export async function settings() {
  const [s] = await q<{ salon_address: string | null; public_location_label: string }>("select salon_address, public_location_label from settings where id = 1");
  return s!;
}

// ── Créneaux libres (même source que le formulaire public) ────────────────
export type FreeSlot = { start: string; label: string; date: string };
export async function freeSlots(page: Page, fromYmd: string, days = 14): Promise<FreeSlot[]> {
  const res = await page.request.get(`/api/disponibilites?service=${await serviceId()}&lieu=salon&du=${fromYmd}&jours=${days}`);
  expect(res.ok()).toBe(true);
  const body = (await res.json()) as { days: { date: string; slots: { start: string; label: string }[] }[] };
  return body.days.flatMap((d) => d.slots.map((s) => ({ ...s, date: d.date })));
}
export function ymdPlus(days: number): string {
  const d = new Date(Date.now() + days * 86400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
}

/** Demande publique créée côté serveur (même fonction que le formulaire), pour préparer un scénario. */
export async function createPublicBooking(startsAt: string, who: { first: string; last?: string; email?: string; phone?: string } = { first: "Client" }) {
  const p = {
    service_id: await serviceId(),
    starts_at: startsAt,
    location_type: "salon",
    first_name: who.first,
    last_name: who.last ?? "E2E",
    email: who.email ?? e2eEmail(who.first.toLowerCase()),
    phone: who.phone ?? `+33${phone().slice(1)}`,
    comment: "Test automatisé",
  };
  const [r] = await asService<{ b: { id: string; reference: string } }>("select public.create_public_booking($1) as b", [JSON.stringify(p)]);
  return { ...r!.b, email: p.email, phone: p.phone };
}

/** Passage de la tâche planifiée (comme Vercel Cron) : envoie les e-mails en file, expire, synchronise. */
export async function tick(request: APIRequestContext) {
  const res = await request.get("/api/cron/tick", { headers: { Authorization: `Bearer ${ENV.CRON_SECRET}` } });
  expect(res.ok()).toBe(true);
  return res.json() as Promise<{ maintenance: { expired: number }; emails: { sent: number; failed: number } }>;
}

// ── Faux Resend ─────────────────────────────────────────────────────────
export type Mail = { id: string; to: string[]; subject: string; html: string; text: string; attachments?: { content: string }[] };
export async function mails(): Promise<Mail[]> {
  return (await fetch(`${MOCK}/__emails`)).json();
}
export async function waitForMail(match: (m: Mail) => boolean, timeout = 20_000): Promise<Mail> {
  const until = Date.now() + timeout;
  for (;;) {
    const m = (await mails()).find(match);
    if (m) return m;
    if (Date.now() > until) throw new Error("E-mail attendu non reçu par Resend (simulé)");
    await new Promise((r) => setTimeout(r, 400));
  }
}
export async function failNextMails(count: number, status: number) {
  await fetch(`${MOCK}/__fail?count=${count}&status=${status}`, { method: "POST" });
}
/** Lien d'un e-mail, ramené à l'adresse du serveur de test. */
export function linkIn(mail: Mail, pattern: RegExp, baseURL: string): string {
  const m = mail.html.match(pattern);
  if (!m) throw new Error(`Lien introuvable : ${pattern}`);
  const u = new URL(m[0].replace(/&amp;/g, "&"));
  return new URL(u.pathname + u.search, baseURL).toString();
}

export async function bookingRow(id: string) {
  const [b] = await q<{ status: string; starts_at: Date; price_cents: number; price_kind: string; client_id: string; source: string; expires_at: Date | null }>(
    "select status, starts_at, price_cents, price_kind, client_id, source, expires_at from bookings where id = $1", [id],
  );
  return b!;
}

/** Aucune barre de défilement horizontale (mise en page mobile). */
export async function expectNoHorizontalOverflow(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw, `largeur ${sw}px pour un écran de ${cw}px`).toBeLessThanOrEqual(cw);
}

// ── Nettoyage ───────────────────────────────────────────────────────────
export async function cleanup() {
  await q(`delete from bookings where client_id in (select id from clients where email like '%@e2e.test' or last_name ilike '%E2E%')`);
  await q(`delete from clients where email like '%@e2e.test' or last_name ilike '%E2E%'`);
  await q(`delete from time_blocks where label like 'E2E%'`);
  await q(`delete from private.rate_limits where key like 'booking:%' or key like 'login%' or key like 'slots:%' or key like 'confirm:%' or key like 'cancel:%' or key like 'lookup:%'`);
}
