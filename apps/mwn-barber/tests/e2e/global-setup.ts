import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, type FullConfig } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, AUTH_FILE, DB_URL, ENV, MOCK, cleanup, closeDb } from "./support";

export default async function globalSetup(config: FullConfig) {
  if (process.env.MWN_E2E !== "1") throw new Error("Tests de bout en bout désactivés : MWN_E2E=1 pour les lancer (pile locale requise).");
  const local = /^(postgres|postgresql):\/\/[^@]+@(127\.0\.0\.1|localhost)[:/]/;
  if (!local.test(DB_URL) || !/127\.0\.0\.1|localhost/.test(ENV.NEXT_PUBLIC_SUPABASE_URL ?? "")) {
    throw new Error("Refusé : les tests de bout en bout ne tournent que sur la pile locale.");
  }
  const baseURL = config.projects[0]!.use.baseURL!;
  const res = await fetch(baseURL + "/reserver").catch(() => null);
  if (!res?.ok) throw new Error(`Application injoignable sur ${baseURL} (pnpm dev -p 3100).`);

  await cleanup();
  await fetch(`${MOCK}/__reset`, { method: "POST" });
  await closeDb();

  // Session administrateur réutilisée par les scénarios (une seule connexion : la limite anti-force brute reste active).
  mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL, locale: "fr-FR", timezoneId: "Europe/Paris" });
  await page.goto("/admin/login");
  await page.fill("#email", ADMIN_EMAIL);
  await page.fill("#password", ADMIN_PASSWORD);
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/admin/login"), { timeout: 30_000 }), page.click("button[type=submit]")]);
  await page.context().storageState({ path: AUTH_FILE });
  await browser.close();
}
