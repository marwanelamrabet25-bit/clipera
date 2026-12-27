import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dans, OPEN, PRIVEES, PUBLIC, SITE } from "../../src/lib/adresses.ts";
const dossiers = (groupe: string) => readdirSync(`src/app/${groupe}`, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `/${d.name}`);

test("adresses : chaque page est rangée une seule fois, une page privée ne peut pas être oubliée", () => {
  const app = [...new Set(["(app)", "(print)", "(tunnel)", "(auth)"].flatMap(dossiers))]; assert.ok(app.length > 20);
  for (const d of app) assert.equal([PRIVEES, PUBLIC, OPEN].filter((l) => l.includes(d)).length, 1, `${d} doit figurer dans une liste, et une seule`);
  for (const d of dossiers("(app)")) assert.ok(PRIVEES.includes(d), `${d} fait partie du logiciel : il demande une connexion`);
  for (const d of PRIVEES) assert.ok(app.includes(d), `${d} n’existe plus`);
  for (const d of dossiers("(site)")) assert.ok(d === "/v" || SITE.includes(d), `${d} est une page du site public`);
});
test("adresses : une page et ce qu'elle contient, jamais une adresse qui lui ressemble", () => { assert.ok(dans(PRIVEES, "/clients")); assert.ok(dans(PRIVEES, "/clients/12")); assert.equal(dans(PRIVEES, "/clientsx"), false); assert.equal(dans(PRIVEES, "/tarif"), false); });
