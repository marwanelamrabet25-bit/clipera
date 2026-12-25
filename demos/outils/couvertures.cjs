// Refait les images de présentation du catalogue à partir des sites construits et lancés (pnpm build && pnpm preview).
// node outils/couvertures.cjs [restaurant|coiffure|plomberie …]   (Playwright et sharp doivent être disponibles)
const { chromium } = require("playwright");
const { createRequire } = require("node:module");
const path = require("node:path");
const racine = path.join(__dirname, "..");
const sharp = createRequire(path.join(racine, "restaurant/package.json"))("sharp");
const sites = { restaurant: 4301, coiffure: 4302, plomberie: 4303 };
const formats = { ordinateur: { viewport: { width: 1440, height: 900 }, large: 1920 }, telephone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, large: 780 } };

(async () => {
  const choisis = process.argv.slice(2);
  const navigateur = await chromium.launch();
  for (const [site, port] of Object.entries(sites).filter(([s]) => !choisis.length || choisis.includes(s))) {
    for (const [nom, { large, ...ecran }] of Object.entries(formats)) {
      const page = await navigateur.newPage({ ...ecran, deviceScaleFactor: 2, locale: "fr-FR" });
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(3500); // l'ouverture est jouée en entier
      await sharp(await page.screenshot()).resize(large).webp({ quality: 84 }).toFile(path.join(racine, "catalogue", `${site}-${nom}.webp`));
      await page.close();
    }
  }
  await navigateur.close();
})();
