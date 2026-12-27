import test from "node:test";
import assert from "node:assert/strict";
import { attribuer, comparer, JOURS_MINIMUM, ROBOT, visitesNecessaires } from "../../src/lib/mesure/experience.ts";
import { EXPERIENCE, ORDRE, type Experience } from "../../src/content/experience.ts";
const x = (active: boolean, n = 2, id = "essai"): Experience => ({ id, active, debut: "2027-01-04", variantes: [{ id: "reference" }, ...["b", "c", "d"].slice(0, n - 1).map((id) => ({ id }))] });
const visiteurs = Array.from({ length: 20_000 }, (_, i) => `10.${i >> 16}.${(i >> 8) & 255}.${i & 255}|Mozilla/5.0`);

test("test A/B : à l'arrêt, tout le monde voit la même page", () => {
  assert.equal(EXPERIENCE.active, false, "la première version du site n'a qu'une seule page d'accueil"); assert.equal(new Set(ORDRE).size, 9);
  for (const v of visiteurs.slice(0, 200)) { assert.equal(attribuer(v, x(false)), "reference"); assert.equal(attribuer(v, x(true, 1)), "reference"); }
});
test("test A/B : partage égal, stable pour un même visiteur, rebattu d'un test à l'autre", () => {
  for (const n of [2, 3, 4]) { const c: Record<string, number> = {}; for (const v of visiteurs) { const r = attribuer(v, x(true, n)); c[r] = (c[r] ?? 0) + 1; } assert.equal(Object.keys(c).length, n); for (const k of Object.values(c)) assert.ok(Math.abs(k / visiteurs.length - 1 / n) < 0.015, `part de ${k} sur ${n} versions`); }
  assert.ok(visiteurs.slice(0, 500).every((v) => attribuer(v, x(true)) === attribuer(v, x(true)))); const change = visiteurs.filter((v) => attribuer(v, x(true, 2, "un")) !== attribuer(v, x(true, 2, "deux"))).length / visiteurs.length; assert.ok(change > 0.47 && change < 0.53);
  for (const r of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "facebookexternalhit/1.1", "Chrome-Lighthouse"]) assert.match(r, ROBOT); for (const h of ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0"]) assert.doesNotMatch(h, ROBOT);
});
test("test A/B : aucune conclusion hâtive", () => {
  const n = visitesNecessaires(0.05); assert.ok(n > 4500 && n < 6000, `${n} visites à 5 %`); assert.ok(visitesNecessaires(0.2) < visitesNecessaires(0.05)); assert.ok(Number.isFinite(visitesNecessaires(0)));
  assert.equal(comparer({ visites: 40, reussites: 1 }, { visites: 38, reussites: 6 }, 30).etat, "attendre", "quelques clics ne prouvent rien"); assert.equal(comparer({ visites: 9000, reussites: 450 }, { visites: 9000, reussites: 640 }, JOURS_MINIMUM - 1).etat, "attendre", "pas avant deux semaines"); assert.equal(comparer({ visites: 0, reussites: 0 }, { visites: 0, reussites: 0 }, 60).etat, "attendre");
  assert.equal(comparer({ visites: 9000, reussites: 450 }, { visites: 9000, reussites: 640 }, 20).etat, "mieux"); assert.equal(comparer({ visites: 9000, reussites: 450 }, { visites: 9000, reussites: 330 }, 20).etat, "moins"); assert.equal(comparer({ visites: 9000, reussites: 450 }, { visites: 9000, reussites: 470 }, 20).etat, "egal");
  // Deux pages identiques : la conclusion à tort doit rester rare.
  let graine = 7; const alea = () => ((graine = (graine * 48271) % 2147483647) / 2147483647); const tirer = () => { let k = 0; for (let i = 0; i < 6000; i++) if (alea() < 0.05) k++; return { visites: 6000, reussites: k }; }; let tort = 0; for (let i = 0; i < 400; i++) { const e = comparer(tirer(), tirer(), 20).etat; if (e === "mieux" || e === "moins") tort++; } assert.ok(tort <= 34, `${tort} erreurs sur 400`);
});
