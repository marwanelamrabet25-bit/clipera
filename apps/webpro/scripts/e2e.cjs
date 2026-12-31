/**
 * Tests de parcours (navigateur réel) : formulaire, menus, filtres, FAQ, rendu sans JavaScript.
 * Usage : BASE_URL=http://localhost:3000 node scripts/e2e.cjs
 */
const { chromium } = require("playwright");
const BASE = process.env.BASE_URL || "http://localhost:3000";
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail });

(async () => {
  const browser = await chromium.launch();

  // 0. Cookies : rien ne part vers Google sans accord. Le script de Google est remplacé par un faux (aucune visite de test comptée).
  {
    const google = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net/;
    const FAKE = `document.cookie="_ga=GA1.1.1.1; path=/; max-age=9999"; document.cookie="_ga_TEST=GS1; path=/; max-age=9999"; document.cookie="_gcl_au=1.1; path=/; max-age=9999";`;
    for (const width of [390, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 } });
      const calls = [];
      const refused = [];
      await ctx.route(google, (r) => {
        calls.push(r.request().url());
        return r.fulfill({ contentType: "text/javascript", body: FAKE });
      });
      const page = await ctx.newPage();
      page.on("console", (m) => /Content Security Policy/i.test(m.text()) && refused.push(m.text()));
      await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
      const live = !/noindex/.test((await page.locator('meta[name="robots"]').getAttribute("content")) ?? "");
      const panel = page.getByRole("region", { name: "Cookies de mesure" });
      const no = panel.getByRole("button", { name: "Tout refuser" });
      const yes = panel.getByRole("button", { name: "Tout accepter" });
      const cookies = async () => (await ctx.cookies()).map((c) => c.name).join(" ");
      const events = () => page.evaluate(() => (window.dataLayer ?? []).map((a) => [...a].slice(0, 2).map(String).join(":")));
      check(`Cookies [${width}] : bandeau affiché à la première visite`, await panel.isVisible());
      check(`Cookies [${width}] : aucune requête Google ni cookie avant le choix`, !calls.length && !(await cookies()), calls.join() + (await cookies()));
      const [a, b] = [await no.boundingBox(), await yes.boundingBox()];
      check(`Cookies [${width}] : « refuser » et « accepter » ont la même taille`, Math.abs(a.width - b.width) < 2 && a.height === b.height && a.height >= 44, `${a.width}×${a.height} / ${b.width}×${b.height}`);

      await no.click();
      await page.goto(`${BASE}/tarifs`, { waitUntil: "networkidle" });
      check(`Cookies [${width}] : refus gardé, toujours aucune requête`, !(await panel.isVisible()) && !calls.length && !(await cookies()));

      await page.getByRole("button", { name: "Gérer les cookies" }).click();
      check(`Cookies [${width}] : « Gérer les cookies » rouvre le bandeau et y place le clavier`, await panel.evaluate((e) => e === document.activeElement));
      await yes.click();
      await page.waitForTimeout(500);
      if (live) {
        check(`Cookies [${width}] : la balise se charge après l'accord`, calls.length === 1 && calls[0].includes("gtag/js?id=G-9SG0BVWJ7E") && !refused.length, calls.join() + refused.join());
        const log = await events();
        check(`Cookies [${width}] : accord transmis avant la mesure`, log.indexOf("consent:update") > -1 && log.indexOf("consent:update") < log.indexOf("config:G-9SG0BVWJ7E"), log.join(" "));
        const order = await page.evaluate(() => {
          const names = window.dataLayer.map((x) => x[0]);
          return { ok: names.indexOf("set") < names.indexOf("js"), days: window.dataLayer.find((x) => x[0] === "set")?.[1]?.cookie_expires / 86400 };
        });
        check(`Cookies [${width}] : durée de 13 mois réglée avant le démarrage de la balise`, order.ok && order.days === 395, JSON.stringify(order));
        await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault()));
        await page.locator('footer a[href^="tel:"]').click();
        check(`Cookies [${width}] : clic sur le téléphone compté`, (await events()).includes("event:clic_telephone"));
        await page.goto(`${BASE}/contact`, { waitUntil: "networkidle" });
        check(`Cookies [${width}] : accord gardé sur la page suivante`, calls.length === 2 && !(await panel.isVisible()));
        check(`Cookies [${width}] : aucun contact compté sans demande envoyée`, !(await events()).some((e) => e.includes("generate_lead")));
        const before = await cookies();
        await page.getByRole("button", { name: "Gérer les cookies" }).click();
        await no.click();
        await page.waitForTimeout(200);
        const off = await page.evaluate(() => window["ga-disable-G-9SG0BVWJ7E"]);
        check(`Cookies [${width}] : accord retiré, cookies effacés et mesure coupée`, /_ga/.test(before) && !(await cookies()) && off === true, `${before} → « ${await cookies()} »`);
      } else check(`Cookies [${width}] : hors production, aucune visite de test comptée`, !calls.length);
      await ctx.close();
    }
  }

  // Les parcours suivants se font avec le bandeau déjà fermé (refus).
  const openPage = browser.newPage.bind(browser);
  browser.newPage = async (options) => {
    const page = await openPage(options);
    await page.addInitScript(() => localStorage.setItem("webpro-cookies", JSON.stringify({ choice: "refused", at: Date.now() })));
    return page;
  };

  // 1. Formulaire de contact
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(`${BASE}/contact`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Envoyer ma demande" }).click();
    const errs = await page.locator('[id$="-error"]').count();
    check("Formulaire vide : erreurs affichées", errs >= 5, `${errs} erreurs`);
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("name"));
    check("Formulaire vide : focus sur le premier champ en erreur", focused === "firstName", focused);
    await page.fill("#firstName", "Camille");
    await page.fill("#lastName", "Test");
    await page.fill("#email", "pas-un-email");
    await page.getByRole("radio", { name: "Site Internet" }).check();
    await page.fill("#message", "Bonjour, je souhaite un site vitrine pour mon activité de menuiserie dans le Haut-Doubs.");
    const budget = await page.locator("#budget option").nth(2).getAttribute("value");
    await page.selectOption("#budget", budget);
    await page.check('input[name="consent"]');
    await page.getByRole("button", { name: "Envoyer ma demande" }).click();
    check("Email invalide détecté", await page.getByText("Cette adresse email ne semble pas valide.").isVisible());
    await page.fill("#email", "camille.test@example.com");
    await page.waitForTimeout(3200); // délai anti-robot
    await page.getByRole("button", { name: "Envoyer ma demande" }).click();
    await page.waitForSelector('form [role="alert"], main [role="status"]', { timeout: 15000 });
    const alert = await page.locator('form [role="alert"]').textContent().catch(() => "");
    // Le lien de repli est celui du message d'alerte, pas les autres adresses email de la page.
    const mailto = await page.locator('form [role="alert"] a[href^="mailto:"]').getAttribute("href", { timeout: 2000 }).catch(() => "");
    const configured = Boolean(process.env.RESEND_API_KEY);
    if (configured) check("Envoi réel : confirmation affichée", await page.getByText("Merci, votre message est bien parti.").isVisible());
    else {
      await page.waitForTimeout(300);
      const kept = await page.evaluate(() => Object.fromEntries(new FormData(document.querySelector("main form"))));
      check(
        "Envoi impossible : toute la saisie est conservée",
        kept.firstName === "Camille" && kept.email === "camille.test@example.com" && kept.service === "Site Internet" && kept.budget === budget && kept.consent === "on" && /menuiserie/.test(kept.message),
        JSON.stringify({ service: kept.service, budget: kept.budget, consent: kept.consent }),
      );
      check("Sans configuration : message honnête affiché (rien n'est déclaré envoyé)", /pas encore activé/.test(alert ?? "") && !(await page.getByText("Merci, votre message est bien parti.").isVisible()), alert?.slice(0, 80));
      check("Sans configuration : lien mailto prérempli", /menuiserie/.test(decodeURIComponent(mailto ?? "")));
    }
    await page.close();
  }

  // 2. Piège à robots : réponse « envoyé » sans envoi
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/contact`, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      const w = document.querySelector('input[name="hp_confirm"]');
      w.value = "http://spam.example";
    });
    await page.fill("#firstName", "Bot");
    await page.fill("#lastName", "Bot");
    await page.fill("#email", "bot@example.com");
    await page.getByRole("radio", { name: "Autre demande" }).check();
    await page.fill("#message", "Message automatique de test pour le piège à robots du formulaire.");
    await page.check('input[name="consent"]');
    await page.waitForTimeout(3200);
    await page.getByRole("button", { name: "Envoyer ma demande" }).click();
    await page.waitForSelector('form [role="alert"]', { timeout: 15000 });
    check("Piège à robots : rien n'est envoyé et aucun faux succès", !(await page.getByText("Merci, votre message est bien parti.").isVisible()) && (await page.locator('form [role="alert"]').textContent()).includes("n’a pas pu être envoyée"));
    await page.close();
  }

  // 2 bis. Barre d'action mobile : cachée sur le premier écran, visible ensuite, retirée devant le pied de page
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const bar = page.getByRole("navigation", { name: "Actions rapides" });
    check("Barre mobile : masquée sur le premier écran", !(await bar.isVisible()));
    await page.evaluate(() => window.scrollTo(0, 2400));
    await page.waitForTimeout(600);
    check("Barre mobile : visible après le premier écran", await bar.isVisible());
    check("Barre mobile : lien d'appel", (await bar.getByRole("link", { name: "Appeler" }).getAttribute("href")).startsWith("tel:"));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(600);
    check("Barre mobile : retirée devant le pied de page", !(await bar.isVisible()));
    await page.close();
  }

  // 3. Menu mobile
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const toggle = page.getByRole("button", { name: "Menu" });
    await toggle.click();
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await page.waitForTimeout(800);
    check("Menu mobile : ouverture", await dialog.isVisible());
    const inDialog = await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
    check("Menu mobile : focus dans le menu", inDialog);
    const overflow = await page.evaluate(() => document.documentElement.style.overflow);
    check("Menu mobile : défilement de la page bloqué", overflow === "hidden");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(900);
    check("Menu mobile : fermeture par Échap", !(await dialog.isVisible()));
    const back = await page.evaluate(() => document.activeElement?.textContent?.trim());
    check("Menu mobile : focus rendu au bouton", /Menu/.test(back ?? ""), back);
    await toggle.click();
    await page.waitForTimeout(800);
    await dialog.getByRole("link", { name: "Tarifs" }).click();
    await page.waitForURL("**/tarifs");
    await page.waitForTimeout(900);
    check("Menu mobile : navigation puis fermeture", !(await dialog.isVisible()));
    await page.close();
  }

  // 4. Menu Services (desktop) + clavier
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const btn = page.locator('header button[aria-expanded]').first();
    await btn.click();
    check("Menu Services : ouverture au clic", (await btn.getAttribute("aria-expanded")) === "true");
    check("Menu Services : 2 prestations", (await page.locator("header nav ul ul a").count()) === 2);
    await page.keyboard.press("Escape");
    check("Menu Services : fermeture par Échap", (await btn.getAttribute("aria-expanded")) === "false");
    // Lien d'évitement (page fraîchement chargée)
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const skip = await page.evaluate(() => document.activeElement?.textContent);
    check("Lien « Aller au contenu » au premier Tab", skip === "Aller au contenu", skip);
    await page.close();
  }

  // 5. Maquette gratuite, présélection d'offre, tarifs, FAQ
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(`${BASE}/maquette-gratuite`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Demander ma maquette gratuite" }).click();
    const errs = await page.locator('form [id$="-error"]').count();
    check("Maquette : champs obligatoires signalés", errs >= 6, `${errs} erreurs`);
    await page.fill("#name", "Camille Test");
    await page.fill("#mk-company", "Menuiserie Test");
    await page.fill("#mk-email", "camille@example.com");
    await page.fill("#sector", "Menuiserie");
    await page.fill("#description", "Menuiserie familiale : escaliers, cuisines et agencements sur mesure dans le Haut-Doubs.");
    await page.fill("#siteUrl", "pas une url");
    await page.check('form input[name="consent"]');
    await page.getByRole("button", { name: "Demander ma maquette gratuite" }).click();
    check("Maquette : site existant invalide détecté", await page.locator("#siteUrl-error").isVisible());
    await page.fill("#siteUrl", "www.exemple.fr");
    await page.waitForTimeout(3200);
    await page.getByRole("button", { name: "Demander ma maquette gratuite" }).click();
    await page.waitForSelector('form [role="alert"], main [role="status"]', { timeout: 15000 });
    if (process.env.RESEND_API_KEY) check("Maquette : confirmation affichée", await page.getByText("votre demande de maquette est bien arrivée").isVisible());
    else {
      const href = await page.locator('form [role="alert"] a[href^="mailto:"]').getAttribute("href");
      check("Maquette sans configuration : repli mailto prérempli", /Menuiserie familiale/.test(decodeURIComponent(href ?? "")));
    }
    // Lien d'une carte tarifaire → offre présélectionnée dans le contact
    await page.goto(`${BASE}/tarifs`, { waitUntil: "networkidle" });
    await page.locator('a[href="/contact?offre=pack"]').first().click();
    await page.waitForURL("**/contact?offre=pack");
    await page.waitForTimeout(500);
    check("Tarifs → contact : WEBPRO PACK présélectionné", await page.getByRole("radio", { name: "WEBPRO PACK" }).isChecked());
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const first = page.locator("details.faq").first();
    await first.locator("summary").click();
    check("FAQ : ouverture d'une question", await first.evaluate((d) => d.open));
    await page.close();
  }

  // 6. Sans JavaScript : contenu visible
  {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "load" });
    const op = await page.evaluate(() => getComputedStyle(document.querySelector("[data-reveal]")).opacity);
    check("Sans JavaScript : contenus visibles", op === "1", op);
    check("Sans JavaScript : FAQ lisible", (await page.locator("details.faq").count()) >= 6);
    await ctx.close();
  }

  // 6 bis. Fichiers JavaScript perdus en route : le contenu finit par s'afficher ; s'ils arrivent, les animations restent en place
  {
    const read = (page) => page.evaluate(() => ({ js: document.documentElement.classList.contains("js"), op: getComputedStyle(document.querySelector("#demonstrations [data-reveal]")).opacity }));
    const lost = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await lost.route(/\/_next\/static\/.*\.js/, (r) => r.abort());
    await lost.goto(`${BASE}/`, { waitUntil: "load" });
    await lost.waitForTimeout(5200);
    const a = await read(lost);
    check("Fichiers perdus : contenus visibles après quelques secondes", !a.js && a.op === "1", JSON.stringify(a));
    await lost.close();
    const normal = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await normal.goto(`${BASE}/`, { waitUntil: "load" });
    await normal.waitForTimeout(5200);
    const b = await read(normal);
    check("Chargement normal : animations d'entrée conservées", b.js && b.op === "0", JSON.stringify(b));
    await normal.close();
  }

  // 7. Mouvement réduit : contenus visibles sans animation
  {
    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const op = await page.evaluate(() => {
      const el = [...document.querySelectorAll("[data-reveal]")].pop();
      return getComputedStyle(el).opacity;
    });
    check("Mouvement réduit : contenus hors écran déjà visibles", op === "1", op);
    await ctx.close();
  }

  // 8. Démonstrations : trois liens vers de vrais sites, annoncés comme fictifs, sans mouvement quand le métier change
  {
    const expected = ["https://demo-chaudeau.vercel.app", "https://demo-maison-eleane.vercel.app", "https://demo-atelier-noir.vercel.app"];
    for (const [path, width] of [["/", 1280], ["/", 390], ["/creation-site-web", 390]]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      const zone = page.locator("#demonstrations");
      const cards = await zone.locator("ul a").evaluateAll((all) => all.map((a) => ({ href: a.getAttribute("href"), ok: a.target === "_blank" && a.rel.includes("noopener"), h: a.querySelector("img").parentElement.getBoundingClientRect().height })));
      check(`Démonstrations ${path} [${width}] : trois liens attendus, dans un nouvel onglet`, cards.map((c) => c.href).join() === expected.join() && cards.every((c) => c.ok));
      check(`Démonstrations ${path} [${width}] : mention « conceptuels » et « fictives »`, /Projets conceptuels — Maquettes de démonstration réalisées par WEBPRO AGENCY\. Entreprises fictives\./.test(await zone.innerText()));
      if (width > 768) check(`Démonstrations ${path} [${width}] : captures à la même hauteur`, Math.max(...cards.map((c) => c.h)) - Math.min(...cards.map((c) => c.h)) < 1, cards.map((c) => c.h.toFixed(1)).join(" / "));
      if (path === "/") {
        const figure = page.locator("main figure").first();
        const link = figure.locator('a[href*="demo-"], a[href="#demonstrations"]');
        const read = async (tab) => {
          await figure.getByRole("radio", { name: tab, exact: true }).check();
          return [await link.getAttribute("href"), Math.round((await figure.boundingBox()).height)];
        };
        const seen = [await read("Artisan"), await read("Restaurant"), await read("Coiffeur"), await read("Hôtel")];
        check(`Plan de page [${width}] : le lien suit le métier choisi`, seen.map((v) => v[0]).join() === [...expected, "#demonstrations"].join(), seen.map((v) => v[0]).join(" "));
        check(`Plan de page [${width}] : hauteur constante quand le métier change`, new Set(seen.map((v) => v[1])).size === 1, seen.map((v) => v[1]).join(" / "));
        await link.click();
        await page.waitForTimeout(900);
        const top = await zone.evaluate((e) => e.getBoundingClientRect().top);
        check(`Plan de page [${width}] : le renvoi mène aux démonstrations`, top >= 0 && top < 400, `${Math.round(top)} px`);
      }
      await page.close();
    }
    const page = await browser.newPage();
    for (const old of ["/realisations", "/portfolio", "/apercu/menuiserie"]) {
      await page.goto(BASE + old, { waitUntil: "load" });
      check(`${old} : renvoi vers les démonstrations`, /\/creation-site-web#demonstrations$/.test(page.url()), page.url());
    }
    await page.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  for (const r of results) console.log(`${r.ok ? "✓" : "✗"} ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
  console.log(`\n${results.length - failed.length}/${results.length} vérifications réussies.`);
  process.exit(failed.length ? 1 : 0);
})();
