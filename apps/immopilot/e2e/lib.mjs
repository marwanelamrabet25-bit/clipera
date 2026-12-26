/* Outils communs des parcours. Prérequis : base locale démarrée, `pnpm seed:demo` avec DEMO_PASSWORD, application lancée. */
import { createRequire } from "node:module"; import { existsSync, readFileSync } from "node:fs"; import { createClient } from "@supabase/supabase-js"; import assert from "node:assert/strict";
export { assert };
const pw = () => { for (const from of [import.meta.url, "/"]) try { return createRequire(from)("playwright"); } catch { /* suivant */ } throw new Error("Playwright est requis : npm i -g playwright"); };
export const { chromium } = pw(); export const BASE = process.env.BASE ?? "http://127.0.0.1:3100"; const PASS = process.env.DEMO_PASSWORD ?? "demo-locale-immopilot";
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split("\n")) { const m = l.match(/^([A-Z_]+)=("?)(.*?)\2\s*$/); if (m) process.env[m[1]] ??= m[3]; }
if (!/127\.0\.0\.1|localhost/.test(process.env.NEXT_PUBLIC_SUPABASE_URL)) throw new Error("Les parcours ne tournent que sur une base locale.");
export const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }); export const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
export const orgId = async () => ok(await admin.from("organizations").select("id").eq("name", "Agence du Plateau (démonstration)").single()).id;
export async function open(b, who = "camille", opt = {}) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", timezoneId: "Europe/Paris", ...opt }); const p = await c.newPage(); p.setDefaultTimeout(12_000); p.problems = [];
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) p.problems.push(m.text().slice(0, 300)); }); p.on("pageerror", (e) => p.problems.push(e.message)); p.on("response", (r) => { if (r.status() >= 500) p.problems.push(`${r.status()} ${r.url()}`); });
  await p.goto(`${BASE}/connexion`); await p.fill("input[type=email]", `${who}.demo@example.com`); await p.fill("input[type=password]", PASS); await p.click("button[type=submit]"); await p.waitForURL("**/tableau-de-bord"); return p;
}
export const until = async (f, ms = 8000) => { const end = Date.now() + ms; let v; while (Date.now() < end) { v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 120)); } return v; };
export const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
