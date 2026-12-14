// Exporte la planche de l'affiche en PDF vectoriel, à partir de source/affiche.html (Chromium via Playwright).
// La planche = le format A4 + 3 mm de marge technique tout autour (exports/_planche.pdf, fichier provisoire).
// outils/finaliser.py en tire ensuite les PDF A4 et A3 aux dimensions exactes, sans marge ni trait de coupe,
// puis les PNG 300 dpi et l'aperçu.
// Usage, depuis le dossier affiche-collecte-solidaire :
//   node outils/exporter.js && python3 outils/finaliser.py

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const racine = path.resolve(__dirname, '..');
const source = 'file://' + path.join(racine, 'source', 'affiche.html');
const sortie = path.join(racine, 'exports');
const planche = path.join(sortie, '_planche.pdf');
fs.mkdirSync(sortie, { recursive: true });

(async () => {
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  await page.goto(`${source}?export=fond-perdu`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.ajusterChamps && window.ajusterChamps());
  const polices = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length);
  await page.pdf({
    path: planche,
    width: '216mm',
    height: '303mm',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: '0', right: '0', bottom: '0', left: '0' },
  });
  console.log(`Planche -> exports/_planche.pdf  (${polices} polices chargées)`);
  await navigateur.close();
})();
