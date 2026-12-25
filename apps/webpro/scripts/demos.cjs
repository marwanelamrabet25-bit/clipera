/**
 * Refait les captures des trois démonstrations affichées sur le site (src/assets/demos/).
 * Les sites doivent être construits et lancés : voir demos/README.md (ports 4301 à 4303).
 * Usage : node scripts/demos.cjs
 */
const { chromium } = require("playwright");
const path = require("node:path");
const sharp = require("node:module").createRequire(path.join(__dirname, "../../../demos/restaurant/package.json"))("sharp");
const dossier = path.join(__dirname, "../src/assets/demos");

/** Chaudeau est montré sur ordinateur, les deux autres sur téléphone : seul le haut de l'écran est gardé. */
const captures = [
  { nom: "chaudeau", port: 4303, ecran: { viewport: { width: 1280, height: 695 } }, hauteur: 695, large: 1600 },
  { nom: "maison-eleane", port: 4301, ecran: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, hauteur: 440, large: 780 },
  { nom: "atelier-noir", port: 4302, ecran: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, hauteur: 440, large: 780 },
];

(async () => {
  const navigateur = await chromium.launch();
  await Promise.all(
    captures.map(async ({ nom, port, ecran, hauteur, large }) => {
      const page = await navigateur.newPage({ ...ecran, deviceScaleFactor: 2, locale: "fr-FR" });
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(3500); // l'animation d'ouverture est terminée
      const image = await page.screenshot({ clip: { x: 0, y: 0, width: ecran.viewport.width, height: hauteur } });
      const { size } = await sharp(image).resize(large).webp({ quality: 90 }).toFile(path.join(dossier, `${nom}.webp`));
      console.log(`${nom}.webp : ${Math.round(size / 1024)} Ko`);
      await page.close();
    }),
  );
  await navigateur.close();
})();
