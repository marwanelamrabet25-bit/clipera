// Exporte l'affiche en PDF à partir de source/affiche.html (Chromium via Playwright).
//   - PDF A4 (210 × 297 mm) : impression au collège et diffusion numérique ;
//   - PDF imprimeur (fonds perdus 3 mm + traits de coupe) : pour un imprimeur professionnel.
// Usage, depuis le dossier affiche-collecte-solidaire :  node outils/exporter.js
// Ensuite : python3 outils/finaliser.py  (boîtes PDF, PNG 300 dpi, aperçu JPEG)

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const racine = path.resolve(__dirname, '..');
const source = 'file://' + path.join(racine, 'source', 'affiche.html');
const sortie = path.join(racine, 'exports');
fs.mkdirSync(sortie, { recursive: true });

const travaux = [
  { mode: 'a4', fichier: 'affiche-collecte-solidaire_A4.pdf', largeur: '210mm', hauteur: '297mm' },
  { mode: 'imprimeur', fichier: 'affiche-collecte-solidaire_A4_imprimeur_fonds-perdus.pdf', largeur: '236mm', hauteur: '323mm' },
];

(async () => {
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  for (const t of travaux) {
    await page.goto(`${source}?export=${t.mode}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.ajusterChamps && window.ajusterChamps());
    const polices = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length);
    await page.pdf({
      path: path.join(sortie, t.fichier),
      width: t.largeur,
      height: t.hauteur,
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
    console.log(`PDF ${t.mode.padEnd(10)} -> exports/${t.fichier}  (${polices} polices chargées)`);
  }
  await navigateur.close();
})();
