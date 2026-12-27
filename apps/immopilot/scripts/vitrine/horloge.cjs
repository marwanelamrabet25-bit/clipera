/* Captures de la page d'accueil : le serveur local vit à une date choisie, un jour de travail ordinaire.
   Chargé seulement par captures.mjs (NODE_OPTIONS). PILOT_HORLOGE désigne un fichier contenant l'heure voulue. */
/* eslint-disable-next-line @typescript-eslint/no-require-imports -- chargé par NODE_OPTIONS --require, donc en CommonJS */
const { readFileSync, statSync } = require("node:fs");
const file = process.env.PILOT_HORLOGE;
if (file) {
  const Real = Date; let shift = 0, seen = 0;
  const read = () => { try { const m = statSync(file).mtimeMs; if (m !== seen) { seen = m; shift = Real.parse(readFileSync(file, "utf8").trim()) - m; } } catch { /* pas encore écrit */ } };
  read(); setInterval(read, 100).unref();
  globalThis.Date = class Date extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } static parse(x) { return Real.parse(x); } static UTC(...a) { return Real.UTC(...a); } };
}
