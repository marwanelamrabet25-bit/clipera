/**
 * Scénarios de bout en bout (Playwright) contre un serveur de production local et le projet Supabase configuré.
 *
 * Prérequis : `pnpm build`, .env.local renseigné, accès réseau à Supabase et aux sources publiques,
 * un compte de test autorisé (E2E_EMAIL / E2E_PASSWORD) et, facultatif, un compte NON autorisé
 * (E2E_DENIED_EMAIL / E2E_DENIED_PASSWORD) pour vérifier le refus d'accès.
 *
 *   E2E_EMAIL=… E2E_PASSWORD=… node e2e/run.mjs
 *
 * Le scénario 12 démarre un second serveur dont l'URL Overpass est volontairement invalide, pour vérifier
 * qu'une source en échec est signalée sans effacer les résultats des autres sources.
 * Les données créées par ces scénarios sont réelles : utilisez un projet de test ou nettoyez ensuite.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ART = join(ROOT, "e2e", "artifacts");
mkdirSync(ART, { recursive: true });

const PORT = Number(process.env.E2E_PORT ?? 3100);
// E2E_BASE_URL : exécute les scénarios contre un déploiement existant (ex. production Vercel) sans démarrer de serveur local.
const REMOTE = process.env.E2E_BASE_URL?.replace(/\/$/, "") || null;
const BASE = REMOTE ?? `http://localhost:${PORT}`;
const BROKEN_PORT = PORT + 1;
const BROKEN = `http://localhost:${BROKEN_PORT}`;
const EMAIL = process.env.E2E_EMAIL;
const PASSWORD = process.env.E2E_PASSWORD;
const CITY = process.env.E2E_CITY ?? "Montbrison";
const POSTCODE = process.env.E2E_POSTCODE ?? "42600";
// Entreprise de test facultative (si les sources publiques sont inaccessibles depuis l'environnement d'exécution).
const FIXED_COMPANY = process.env.E2E_COMPANY_ID ?? null;
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy || null;
const STAMP = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
if (!EMAIL || !PASSWORD) {
  console.error("E2E_EMAIL et E2E_PASSWORD sont requis.");
  process.exit(2);
}

function loadEnv() {
  const env = { ...process.env };
  const file = join(ROOT, ".env.local");
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2];
    }
  }
  return env;
}

function startServer(port, extraEnv = {}) {
  const child = spawn(join(ROOT, "node_modules", ".bin", "next"), ["start", "-p", String(port)], {
    cwd: ROOT,
    // NODE_USE_ENV_PROXY : le fetch natif de Node respecte HTTPS_PROXY lorsqu'un proxy de sortie est imposé.
    env: { ...loadEnv(), ...(PROXY ? { NODE_USE_ENV_PROXY: "1" } : {}), ...extraEnv, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return { child, log: () => log };
}

async function waitReady(url, ms = 60000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(`${url}/login`, { redirect: "manual" });
      if (r.status < 500) return;
    } catch {
      /* pas encore prêt */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Serveur non prêt : ${url}`);
}

const results = [];
// E2E_ONLY="1,12" : n'exécute que ces scénarios (le 1, connexion, est nécessaire aux suivants).
const ONLY = process.env.E2E_ONLY ? new Set(process.env.E2E_ONLY.split(",").map((x) => Number(x.trim()))) : null;
async function scenario(id, name, fn) {
  if (ONLY && !ONLY.has(id)) return;
  const started = Date.now();
  try {
    const detail = await fn();
    results.push({ id, name, ok: true, detail: detail ?? "", ms: Date.now() - started });
    console.log(`✓ ${id}. ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (e) {
    results.push({ id, name, ok: false, detail: String(e?.message ?? e).split("\n")[0], ms: Date.now() - started });
    console.log(`✗ ${id}. ${name} — ${String(e?.message ?? e).split("\n")[0]}`);
    try {
      await state.page?.screenshot({ path: join(ART, `echec-${id}.png`), fullPage: true });
    } catch {
      /* page fermée */
    }
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const state = { status: null, page: null, companyId: null, companyName: null, listName: `E2E ${STAMP}`, summary: `Appel E2E ${STAMP}`, followTitle: `Relance E2E ${STAMP}` };

async function login(page, base, email, password) {
  await page.goto(`${base}/login`);
  await page.locator('input[type="email"]').fill(email);
  const pwd = page.locator('input[type="password"]');
  if (!(await pwd.isVisible()))
    await page
      .getByRole("button", { name: /mot de passe/i })
      .first()
      .click();
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
}

async function waitJob(page, base, jobId, maxMs = 6 * 60_000) {
  const end = Date.now() + maxMs;
  let job = null;
  while (Date.now() < end) {
    const r = await page.request.get(`${base}/api/search/jobs/${jobId}`);
    if (r.ok()) {
      job = (await r.json()).job;
      if (!["pending", "running"].includes(job.status)) return job;
    }
    await page.waitForTimeout(3000);
  }
  return job;
}

/** Lance une recherche par l'interface : commune (API Géo) ou, si l'autocomplétion échoue, code postal. */
async function launchSearch(page, base, categoryLabel, opts = {}) {
  await page.goto(`${base}/search`);
  let zone = `commune ${CITY}`;
  if (opts.department) {
    zone = `département ${opts.department.label}`;
    await page.getByRole("button", { name: "Département", exact: true }).click();
    await page.getByRole("button", { name: "Choisir des départements…" }).click();
    await page.getByPlaceholder("Numéro ou nom…").fill(opts.department.query);
    await page.locator("label").filter({ hasText: opts.department.label }).getByRole("checkbox").click();
    await page.keyboard.press("Escape");
  } else {
    await page.getByPlaceholder("Rechercher une commune (ex. Lyon, Bordeaux…)").fill(CITY);
    const option = page.locator("li, button, [role=option]").filter({ hasText: CITY }).first();
    try {
      await option.waitFor({ timeout: 20000 });
      await option.click();
    } catch {
      const shown = await page
        .locator("p.text-danger-soft, [role=alert]")
        .first()
        .textContent()
        .catch(() => null);
      zone = `code postal ${POSTCODE} (autocomplétion indisponible${shown ? ` : ${shown.trim()}` : ""})`;
      await page.getByRole("button", { name: "Code postal", exact: true }).click();
      const cp = page.getByPlaceholder("Code postal puis Entrée (ex. 69002)");
      await cp.fill(POSTCODE);
      await cp.press("Enter");
    }
  }
  await page.getByPlaceholder(/Rechercher un secteur/).fill(categoryLabel);
  await page.getByRole("button", { name: categoryLabel, exact: true }).first().click();
  await page.getByRole("button", { name: "Lancer la recherche" }).click();
  await page.waitForURL(/\/search\?job=/, { timeout: 20000 });
  return { id: new URL(page.url()).searchParams.get("job"), zone };
}

async function jobDetails(page, base, id) {
  const { job, tasks } = await (await page.request.get(`${base}/api/search/jobs/${id}`)).json();
  const errors = tasks.filter((t) => t.status === "error").map((t) => `${t.provider}: ${t.last_error}`);
  return { job, tasks, errors: [...new Set(errors)] };
}

const servers = [];
const browser = await chromium.launch(PROXY ? { proxy: { server: PROXY, bypass: "localhost,127.0.0.1" } } : {});
try {
  if (!REMOTE) {
    servers.push(startServer(PORT));
    await waitReady(BASE);
  }

  // 11. Accès non autorisé (sans session, puis compte non autorisé)
  await scenario(11, "Accès non autorisé bloqué", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    state.page = page;
    await page.goto(`${BASE}/`);
    assert(new URL(page.url()).pathname === "/login", `/ → ${page.url()}`);
    await page.goto(`${BASE}/prospects`);
    assert(new URL(page.url()).pathname === "/login", `/prospects → ${page.url()}`);
    const api = await page.request.get(`${BASE}/api/companies/list`);
    assert(api.status() === 401, `API sans session : HTTP ${api.status()}`);
    let detail = "redirection /login + API 401";
    if (process.env.E2E_DENIED_EMAIL && process.env.E2E_DENIED_PASSWORD) {
      await login(page, BASE, process.env.E2E_DENIED_EMAIL, process.env.E2E_DENIED_PASSWORD);
      await page.waitForTimeout(3000);
      assert(new URL(page.url()).pathname !== "/dashboard", "compte non autorisé arrivé sur le dashboard");
      const denied = await page.request.get(`${BASE}/api/companies/list`);
      assert(denied.status() === 403 || denied.status() === 401, `API compte non autorisé : HTTP ${denied.status()}`);
      detail += ` ; compte hors liste refusé (API ${denied.status()})`;
    }
    await ctx.close();
    return detail;
  });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", timezoneId: "Europe/Paris" });
  const page = await ctx.newPage();
  state.page = page;
  page.on("dialog", (d) => void d.accept());

  // 1. Connexion → dashboard
  await scenario(1, "Connexion puis arrivée directe sur le dashboard", async () => {
    await login(page, BASE, EMAIL, PASSWORD);
    await page.waitForURL(/\/dashboard/, { timeout: 30000 });
    await page.screenshot({ path: join(ART, "01-dashboard.png") });
    return page.url().replace(BASE, "");
  });

  // 2-3. Recherche de restaurants dans une ville, sources réelles
  let jobId = null;
  await scenario(2, `Recherche « Restaurants » à ${CITY}`, async () => {
    const launched = await launchSearch(page, BASE, "Restaurants");
    jobId = launched.id;
    const job = await waitJob(page, BASE, jobId);
    assert(job, "travail introuvable");
    await page.screenshot({ path: join(ART, "02-recherche.png"), fullPage: true });
    const { errors } = await jobDetails(page, BASE, jobId);
    assert(job.results_count > 0, `aucun résultat — zone ${launched.zone}, statut ${job.status}, erreurs : ${errors.slice(0, 3).join(" | ") || "aucune"}`);
    return `zone ${launched.zone}, statut ${job.status}, ${job.results_count} résultat(s)`;
  });

  await scenario(3, "Résultats issus de sources réelles", async () => {
    assert(jobId, "pas de recherche");
    const { job, tasks, errors } = await jobDetails(page, BASE, jobId);
    const byProvider = {};
    for (const t of tasks) byProvider[t.provider] = (byProvider[t.provider] ?? 0) + t.results_count;
    assert(
      Object.values(byProvider).some((n) => n > 0),
      `aucune source n'a renvoyé de résultat ; erreurs : ${errors.join(" | ")}`,
    );
    return `résultats par source ${JSON.stringify(byProvider)}${errors.length ? ` ; erreurs : ${errors.slice(0, 3).join(" | ")}` : ""} (statut ${job.status})`;
  });

  // 4. Ouvrir une fiche
  await scenario(4, "Ouvrir une fiche entreprise", async () => {
    let origin = "depuis les résultats de recherche";
    const link = page.locator('a[href^="/prospects/"]').first();
    if (await link.isVisible().catch(() => false)) {
      state.companyName = (await link.textContent())?.trim() ?? null;
      await link.click();
    } else {
      assert(FIXED_COMPANY, "aucun résultat à ouvrir et E2E_COMPANY_ID non défini");
      origin = "entreprise de test E2E_COMPANY_ID (aucun résultat réel disponible)";
      await page.goto(`${BASE}/prospects/${FIXED_COMPANY}`);
    }
    await page.waitForURL(/\/prospects\/[0-9a-f-]{36}/, { timeout: 20000 });
    state.companyId = new URL(page.url()).pathname.split("/").pop();
    state.companyName ??= (await page.locator("h1").first().textContent())?.trim() ?? null;
    await page
      .getByText(/SIRENE|OpenStreetMap|Saisie manuelle/)
      .first()
      .waitFor({ timeout: 15000 });
    await page.screenshot({ path: join(ART, "04-fiche.png"), fullPage: true });
    return `${state.companyName} — ${origin}`;
  });

  // 5. Ajouter à une liste
  await scenario(5, "Ajouter l'entreprise à une liste", async () => {
    await page.getByRole("main").getByRole("button", { name: "Liste", exact: true }).click();
    await page.getByPlaceholder("ex. Restaurants Lyon sans site").fill(state.listName);
    await page.getByRole("dialog").getByRole("button", { name: "Ajouter", exact: true }).click();
    await page
      .getByText(/dans la liste/)
      .first()
      .waitFor({ timeout: 15000 });
    const lists = await (await page.request.get(`${BASE}/api/lists`)).json();
    const found = (lists.lists ?? lists.items ?? lists).find?.((l) => l.name === state.listName);
    assert(found, "liste absente de /api/lists");
    return state.listName;
  });

  // 6. Changer le statut
  await scenario(6, "Changer le statut commercial", async () => {
    const main = page.getByRole("main");
    const track = main.getByRole("button", { name: "Suivre", exact: true });
    if (await track.isVisible().catch(() => false)) {
      await track.click();
      await page.waitForTimeout(1500);
    }
    // Déclencheur du menu de statut : premier menu de la barre d'actions de la fiche (l'en-tête est hors de <main>).
    const trigger = main.locator('button[aria-haspopup="menu"]').first();
    const current = (await trigger.textContent())?.trim() ?? "";
    state.status = current.includes("À contacter") ? "Contacté" : "À contacter";
    await trigger.click();
    await page.getByRole("menuitem", { name: state.status, exact: true }).click();
    await page.getByText(`Statut : ${state.status}`).first().waitFor({ timeout: 15000 });
    return `${current || "sans statut"} → ${state.status}`;
  });

  // 7. Journaliser un appel avec note
  await scenario(7, "Journaliser un appel et une note", async () => {
    await page.getByRole("main").getByRole("button", { name: "Journaliser", exact: true }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByPlaceholder(/Appel au gérant/).fill(state.summary);
    await dlg.locator("textarea").first().fill("Note détaillée E2E : rappeler en fin de semaine.");
    await dlg.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await page
      .getByText(/Interaction journalisée/)
      .first()
      .waitFor({ timeout: 15000 });
    return state.summary;
  });

  // 8. Générer un message (modèles si aucune clé d'IA)
  await scenario(8, "Générer un message de prospection", async () => {
    await page.getByRole("main").getByRole("tab", { name: "IA", exact: true }).click();
    await page.getByRole("button", { name: /Rédiger un e-mail/ }).click();
    await page.getByRole("button", { name: "Générer", exact: true }).click();
    await page.getByRole("button", { name: "Enregistrer", exact: true }).waitFor({ timeout: 90000 });
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await page.getByText("Message enregistré").first().waitFor({ timeout: 15000 });
    await page.screenshot({ path: join(ART, "08-message.png"), fullPage: true });
    return "message généré et enregistré (aucun envoi automatique)";
  });

  // 9. Planifier une relance
  await scenario(9, "Planifier une relance", async () => {
    await page.getByRole("main").getByRole("button", { name: "Relance", exact: true }).click();
    const dlg = page.getByRole("dialog");
    await dlg.locator('input:not([type="datetime-local"])').first().fill(state.followTitle);
    await dlg.getByRole("button", { name: "Planifier", exact: true }).click();
    await page.getByText("Relance planifiée").first().waitFor({ timeout: 15000 });
    return state.followTitle;
  });

  // 10. Persistance après reconnexion
  await scenario(10, "Données conservées après déconnexion / reconnexion", async () => {
    await page.goto(`${BASE}/settings?onglet=securite`);
    await page.getByRole("button", { name: "Se déconnecter" }).last().click();
    await page.waitForURL(/\/login/, { timeout: 20000 });
    await login(page, BASE, EMAIL, PASSWORD);
    await page.waitForURL(/\/dashboard/, { timeout: 30000 });
    await page.goto(`${BASE}/prospects/${state.companyId}?onglet=commercial`);
    await page.getByText(state.summary).first().waitFor({ timeout: 15000 });
    await page.getByText(state.followTitle).first().waitFor({ timeout: 15000 });
    await page.getByText(state.listName).first().waitFor({ timeout: 15000 });
    await page
      .getByRole("main")
      .locator('button[aria-haspopup="menu"]')
      .first()
      .filter({ hasText: state.status })
      .waitFor({ timeout: 15000 });
    await page.goto(`${BASE}/follow-ups`);
    await page.screenshot({ path: join(ART, "10-relances.png"), fullPage: true });
    return "statut, interaction, relance et liste retrouvés";
  });

  // 12. Échec d'une source sans perte des autres résultats
  await scenario(12, "Source en échec signalée, autres résultats conservés", async () => {
    // Nécessite un second serveur configuré avec une source invalide : uniquement en local.
    if (REMOTE) throw new Error("non exécutable contre un déploiement distant (lancer sans E2E_BASE_URL)");
    servers.push(startServer(BROKEN_PORT, { OVERPASS_URL: "https://overpass.invalid/api/interpreter" }));
    await waitReady(BROKEN);
    // Les cookies de session sont partagés entre ports sur localhost.
    const { id, zone } = await launchSearch(page, BROKEN, "Boulangeries-pâtisseries", { department: { query: "90", label: "Territoire de Belfort" } });
    const job = await waitJob(page, BROKEN, id);
    await page.screenshot({ path: join(ART, "12-source-en-echec.png"), fullPage: true });
    const { tasks, errors } = await jobDetails(page, BROKEN, id);
    const osmErrors = tasks.filter((t) => t.provider === "osm" && t.status === "error");
    const sireneOk = tasks.some((t) => t.provider === "sirene" && t.status === "done");
    assert(osmErrors.length > 0, "aucune erreur OpenStreetMap enregistrée");
    assert(job.status !== "completed", "recherche présentée comme terminée malgré une source en échec");
    await page
      .getByText(/OpenStreetMap : \d+ zone/)
      .first()
      .waitFor({ timeout: 10000 });
    if (sireneOk) {
      assert(job.status === "partial", `statut attendu « partial », obtenu « ${job.status} »`);
      assert(job.results_count > 0, "les résultats SIRENE ont disparu");
      await page.getByText("Partielle").first().waitFor({ timeout: 10000 });
      return `zone ${zone} : statut Partielle, ${job.results_count} résultat(s) SIRENE conservé(s), ${osmErrors.length} tâche(s) OSM en erreur affichée(s)`;
    }
    // SIRENE également inaccessible depuis cet environnement : on vérifie l'affichage honnête de l'échec total.
    assert(job.status === "error" && job.results_count === 0, `échec total attendu sans résultat inventé (statut ${job.status}, ${job.results_count} résultats)`);
    await page.getByText("En erreur").first().waitFor({ timeout: 10000 });
    return `PARTIEL — SIRENE aussi inaccessible ici : statut « En erreur », 0 résultat inventé, erreurs affichées par source (${errors.slice(0, 2).join(" | ")}). Conservation des autres résultats vérifiée par tests unitaires uniquement.`;
  });

  await ctx.close();
} finally {
  await browser.close();
  for (const s of servers) s.child.kill("SIGTERM");
  writeFileSync(join(ART, "report.json"), JSON.stringify({ at: new Date().toISOString(), city: CITY, results }, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} scénarios réussis. Rapport : e2e/artifacts/report.json`);
  if (failed.length) {
    for (const s of servers) writeFileSync(join(ART, `server-${s.child.pid}.log`), s.log());
    process.exitCode = 1;
  }
}
