/**
 * Contrôle qualité automatique : parcourt toutes les pages publiques et vérifie
 *  - statut HTTP, erreurs console, images cassées, identifiants en double, débordement horizontal de 320 à 1920 px ;
 *  - un seul H1, title et description uniques, canonical exact et jamais sur l'adresse provisoire ;
 *  - liens internes et ancres valides ;
 *  - stabilité : rien ne saute quand la police arrive après le texte (connexion lente simulée).
 * Usage : BASE_URL=http://localhost:3000 node scripts/qa.mjs [--shots dossier]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const shotsDir = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

/** Adresses des démonstrations (src/content/demos.ts) : les seules en vercel.app que le site a le droit d'afficher. */
const demoUrls = [...fs.readFileSync(new URL("../src/content/demos.ts", import.meta.url), "utf8").matchAll(/url: "([^"]+)"/g)].map((m) => m[1]);

const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
routes.push("/page-inexistante");

const browser = await chromium.launch();
const problems = [];
const seen = { titles: new Map(), descriptions: new Map() };
const links = new Set();

/** Largeurs contrôlées : téléphones (320 → 430), tablettes, ordinateurs, grands écrans. */
const WIDTHS = [1440, 1920, 1680, 1280, 1024, 768, 430, 390, 360, 320];

/** Écrans contrôlés pour la stabilité : téléphones courants, tablettes, ordinateurs. */
const STABILITY_WIDTHS = [360, 375, 390, 402, 412, 430, 820, 1366, 1440];
/** Google juge « bon » un décalage cumulé (CLS) jusqu'à 0,1 ; la limite est ici deux fois plus stricte. */
const MAX_SHIFT = 0.05;
let worstShift = 0;

async function checkStability(route, width) {
  const mobile = width < 700;
  const ctx = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  await page.route(/\.woff2/, async (r) => {
    await new Promise((ok) => setTimeout(ok, 700));
    await r.continue();
  });
  await page.addInitScript(() => {
    window.__shift = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__shift += e.value))).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(BASE + route, { waitUntil: "load" });
  await page.waitForTimeout(1100);
  const shift = await page.evaluate(() => window.__shift);
  worstShift = Math.max(worstShift, shift);
  if (shift > MAX_SHIFT) problems.push(`${route} [${width}] la page bouge à l'arrivée de la police : ${shift.toFixed(3)}`);
  await ctx.close();
}

async function checkRoute(ctx, route) {
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && !/_vercel\/insights/.test(m.text() + (m.location()?.url ?? "")) && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  const res = await page.goto(BASE + route, { waitUntil: "networkidle" });
  const status = res?.status();
  const isError = route === "/page-inexistante";
  if (isError ? status !== 404 : status !== 200) problems.push(`${route} statut ${status}`);
  // Défilement pour déclencher le chargement paresseux des images
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
  });
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => ({
    h1: document.querySelectorAll("h1").length,
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
    lang: document.documentElement.lang,
    broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src),
    noAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).map((i) => i.src),
    links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
    badHrefs: [...document.querySelectorAll("a[href]")]
      .map((a) => a.getAttribute("href"))
      .filter((h) => h === "#" || h === "" || /^javascript:/i.test(h) || /localhost|example\.com|exemple\.fr|vercel\.app/.test(h) || (/^tel:/.test(h) && !/^tel:\+33\d{9}$/.test(h)) || (/^mailto:/.test(h) && !/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}/i.test(h))),
    emptyButtons: [...document.querySelectorAll("a, button")].filter((el) => !el.closest("[aria-hidden=true]") && !(el.textContent.trim() || el.getAttribute("aria-label") || el.querySelector("img[alt]:not([alt=''])"))).length,
    jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => {
      try { JSON.parse(s.textContent); return true; } catch { return false; }
    }),
    duplicateIds: [...document.querySelectorAll("[id]")].map((e) => e.id).filter((id, i, all) => all.indexOf(id) !== i),
  }));
  if (errors.length && !isError) problems.push(`${route} console : ${errors.slice(0, 3).join(" | ")}`);
  if (info.broken.length) problems.push(`${route} images cassées : ${info.broken.join(", ")}`);
  if (info.noAlt.length) problems.push(`${route} images sans alt : ${info.noAlt.join(", ")}`);
  if (info.jsonld.includes(false)) problems.push(`${route} JSON-LD invalide`);
  info.badHrefs = info.badHrefs.filter((h) => !demoUrls.includes(h));
  if (info.badHrefs.length) problems.push(`${route} liens suspects : ${info.badHrefs.join(", ")}`);
  if (info.emptyButtons) problems.push(`${route} ${info.emptyButtons} lien(s)/bouton(s) sans libellé accessible`);
  if (info.duplicateIds.length) problems.push(`${route} identifiants en double : ${[...new Set(info.duplicateIds)].join(", ")}`);
  if (info.lang !== "fr") problems.push(`${route} langue « ${info.lang} »`);
  if (!isError) {
    if (info.h1 !== 1) problems.push(`${route} : ${info.h1} H1`);
    if (new URL(info.canonical || "http://absent/x").pathname !== route) problems.push(`${route} : canonical « ${info.canonical} »`);
    if (/vercel\.app/.test(info.canonical)) problems.push(`${route} : canonical sur l'adresse provisoire`);
    if (!info.description) problems.push(`${route} : description manquante`);
    for (const [k, v] of [["titles", info.title], ["descriptions", info.description]]) {
      if (seen[k].has(v)) problems.push(`${route} : ${k === "titles" ? "title" : "description"} identique à ${seen[k].get(v)}`);
      seen[k].set(v, route);
    }
    if (info.title.length > 65) problems.push(`${route} : title long (${info.title.length}) « ${info.title} »`);
    if (info.description.length > 165) problems.push(`${route} : description longue (${info.description.length})`);
    for (const h of info.links) if (h.startsWith("/") && !h.startsWith("//")) links.add(h);
  }
  // Mise en page à chaque largeur, sur la même page chargée.
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width > 500 ? 900 : 844 });
    await page.waitForTimeout(120);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) problems.push(`${route} [${width}] débordement horizontal de ${overflow}px`);
    if (shotsDir) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      const name = (route === "/" ? "accueil" : route.slice(1).replace(/\//g, "_")) + `-${width}.png`;
      await page.screenshot({ path: path.join(shotsDir, name), fullPage: true });
    }
  }
  await page.close();
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const queue = [...routes];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let route = queue.shift(); route; route = queue.shift()) await checkRoute(ctx, route);
  }),
);

const stability = routes.flatMap((route) => STABILITY_WIDTHS.map((width) => [route, width]));
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let job = stability.shift(); job; job = stability.shift()) await checkStability(...job);
  }),
);

await browser.close();

// Liens internes : la page répond et l'ancre existe.
const htmlByPath = new Map();
for (const href of links) {
  const url = new URL(href, BASE);
  const key = url.pathname + url.search;
  if (!htmlByPath.has(key)) {
    const r = await fetch(BASE + key, { redirect: "manual" });
    if (r.status >= 300) problems.push(`Lien interne vers une adresse qui ne répond pas directement : ${href} (${r.status})`);
    htmlByPath.set(key, await r.text());
  }
  const anchor = decodeURIComponent(url.hash.slice(1));
  if (anchor && !htmlByPath.get(key).includes(`id="${anchor}"`)) problems.push(`Ancre absente : ${href}`);
}

console.log(`${routes.length} pages × ${WIDTHS.length} largeurs, ${links.size} liens internes et ancres vérifiés.`);
console.log(`Stabilité à l'arrivée de la police : ${routes.length} pages × ${STABILITY_WIDTHS.length} écrans, décalage maximal ${worstShift.toFixed(3)} (limite ${MAX_SHIFT}).`);
console.log(problems.length ? `\n${problems.length} problème(s) :\n- ${problems.join("\n- ")}` : "\nAucun problème détecté.");
process.exit(problems.length ? 1 : 0);
