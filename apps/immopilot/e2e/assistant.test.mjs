/* Assistant : les six scénarios du cahier des charges et les garde-fous, avec le faux serveur tests/ai/mock-anthropic.mjs.
   Lancer l'application avec ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://127.0.0.1:3199 */
import { after, before, test } from "node:test";
import { serve, requests } from "../tests/ai/mock-anthropic.mjs";
import { admin, assert, chromium, BASE, ok, open, orgId, until } from "./lib.mjs";
let b, p, mock, org; const last = () => p.locator("main ol > li").last();
before(async () => { mock = await serve(3199); b = await chromium.launch(); org = await orgId(); p = await open(b); await p.goto(`${BASE}/assistant`); });
after(async () => { await b?.close(); mock?.close(); });
const ask = async (t) => { await p.getByRole("button", { name: "Nouvelle conversation" }).first().click(); await p.getByLabel("Message à l’assistant").fill(t); await p.keyboard.press("Enter"); await p.locator("main ol > li").nth(1).waitFor(); await p.getByRole("button", { name: "Arrêter" }).waitFor({ state: "detached" }); return last().innerText(); };
const one = async (t, q) => ok(await q(admin.from(t).select("*").eq("organization_id", org)));

test("1. compte rendu de visite et relance, enregistrés seulement après validation", async () => {
  await ask("Je sors de la visite avec Monsieur Dupont pour la maison de Valdahon. Le bien lui plaît, il trouve le prix un peu élevé. Rappelle-moi demain."); assert.equal(await last().getByRole("button", { name: "Valider" }).count(), 2);
  assert.equal((await one("visit_reports", (q) => q.like("comments", "%peu élevé%"))).length, 0, "rien avant validation");
  await last().getByRole("button", { name: "Valider" }).first().click(); await last().getByText("Compte rendu enregistré").waitFor(); await last().getByRole("button", { name: "Valider" }).click(); await last().getByText("Tâche ajoutée").waitFor();
  const [r] = await one("visit_reports", (q) => q.like("comments", "%peu élevé%")); assert.equal(r.interest, "moyen"); assert.equal(r.source, "assistant"); assert.equal((await one("tasks", (q) => q.eq("title", "Relancer Jean Dupont"))).length, 1);
});
test("2. nouvelle cliente, modifiable avant enregistrement", async () => {
  await ask("Crée un nouveau client : Sophie Martin, elle cherche un appartement à Besançon, budget 160 000 euros."); await last().getByRole("button", { name: "Modifier" }).click(); const d = p.getByRole("dialog"); await d.getByLabel("Téléphone", { exact: true }).fill("06 39 98 01 60"); await d.getByRole("button", { name: "Enregistrer" }).click(); await last().getByText("Fiche client créée").waitFor();
  const [c] = await one("contacts", (q) => q.eq("last_name", "Martin")); assert.ok(c.phone.replace(/\D/g, "").endsWith("639980160")); const [k] = await one("buyer_criteria", (q) => q.eq("contact_id", c.id)); assert.equal(Number(k.budget_max), 160000); assert.deepEqual(k.cities, ["Besançon"]);
});
test("3. prix d’un bien : ancien et nouveau montant affichés, écart avec le mandat signalé", async () => {
  await ask("Passe la maison de Vercel à 235 000 euros."); const t = (await last().innerText()).replace(/\s/g, " "); assert.match(t, /240 000 €.*235 000 €/); assert.match(t, /avenant/); await last().getByRole("button", { name: "Valider" }).click(); await last().getByText("Bien mis à jour").waitFor(); assert.equal(Number((await one("properties", (q) => q.eq("reference", "2026-002")))[0].price), 235000);
});
test("4. journée de demain : uniquement les horaires de l’agenda", async () => { const t = await ask("Organise ma journée de demain"); assert.match(t, /09:30, Odile Ferrandier/); assert.match(t, /14:00, Yanis Belkhodja/); assert.match(t, /Sans horaire fixé[\s\S]*avis de valeur/); });
test("5. note rapide sur les disponibilités, puis annulation", async () => { await ask("Note que Nour Vasseur préfère être appelée après 17 heures."); await last().getByRole("button", { name: "Annuler" }).click(); await last().getByRole("button", { name: "Valider" }).waitFor({ state: "detached" }); assert.equal((await one("contacts", (q) => q.eq("last_name", "Vasseur").order("created_at")))[0].contact_preference, null); await ask("Note que Nour Vasseur préfère être appelée après 17 heures."); await last().getByRole("button", { name: "Valider" }).click(); await last().getByText("Fiche client mise à jour").waitFor(); assert.equal((await one("contacts", (q) => q.eq("last_name", "Vasseur").order("created_at")))[0].contact_preference, "après 17 heures"); });
test("6. bilan de la journée", async () => { assert.match(await ask("Fais le bilan de ma journée"), /\d+ éléments enregistrés/); });
test("conflit d’agenda signalé avant validation", async () => { await ask("Mets un rendez-vous avec Hélène demain à 14 h 15."); assert.match(await last().innerText(), /Yanis Belkhodja|déjà/); await last().getByRole("button", { name: "Annuler" }).click(); });
test("nouvelle conversation juste après « Annuler », réseau lent : l’échange reste affiché, puis se retrouve par son adresse", async () => {
  let loads = 0; const up = () => loads++; p.on("load", up); const slow = async (r) => { const h = r.request().headers(); if (h.rsc || h["next-action"]) await new Promise((k) => setTimeout(k, 200)); await r.continue().catch(() => {}); }; await p.route(/_rsc=|\/assistant/, slow);
  for (let i = 0; i < 5; i++) { await ask("Mets un rendez-vous avec Hélène demain à 14 h 15."); await last().getByRole("button", { name: "Annuler" }).click(); await p.waitForTimeout(45 * i); await ask("INVENTE"); await p.waitForTimeout(900); assert.equal(await p.locator("main ol > li").count(), 2, `essai ${i}`); assert.match(await last().innerText(), /outil_inconnu/); }
  assert.equal(loads, 0, "aucun rechargement de page"); await p.unrouteAll({ behavior: "ignoreErrors" }); p.off("load", up); const url = p.url(); assert.match(url, /\?c=/);
  await p.reload(); await last().getByText("outil_inconnu").waitFor(); await p.getByRole("link", { name: "Clients" }).first().click(); await p.waitForURL(/clients/); await p.goBack(); await last().getByText("outil_inconnu").waitFor(); assert.equal(p.url(), url);
});
test("identifiants inventés, outil inconnu et date invalide : refusés, rien n’est préparé", async () => { const n = (await one("ai_action_proposals", (q) => q)).length; assert.match(await ask("INVENTE"), /update_contact:erreur outil_inconnu:erreur create_task:erreur/); assert.equal((await one("ai_action_proposals", (q) => q)).length, n); });
test("fiche d’une autre agence : introuvable", async () => { const u = ok(await admin.from("organizations").select("id").neq("id", org).limit(1))[0]; const c = ok(await admin.from("contacts").insert({ organization_id: u.id, last_name: "Confidentiel" }).select("id").single()); try { assert.doesNotMatch(await ask(`ETRANGER ${c.id}`), /FUITE|Confidentiel/); } finally { await admin.from("contacts").delete().eq("id", c.id); } });
test("refus, panne, débit dépassé, appel tronqué : message clair, aucune action", async () => { assert.match(await ask("REFUS"), /ne peux pas répondre/); assert.match(await ask("DEBIT"), /très sollicité/); assert.match(await ask("PANNE"), /Rien n’a été modifié/); await ask("JSONCASSE"); assert.equal(requests.filter((r) => r.problems.length).length, 0, JSON.stringify(requests.flatMap((r) => r.problems))); });
test("double validation simultanée : une seule exécution", async () => {
  await ask("Crée un nouveau client : Sophie Martin, elle cherche un appartement à Besançon, budget 160 000 euros."); await until(() => /[?]c=/.test(p.url())); assert.match(await last().innerText(), /existe déjà/, "doublon signalé"); const p2 = await p.context().newPage(); await p2.goto(p.url()); const n = (await one("contacts", (q) => q)).length;
  await Promise.all([last().getByRole("button", { name: "Valider" }).click(), p2.locator("main ol > li").last().getByRole("button", { name: "Valider" }).click()]); await until(async () => (await one("contacts", (q) => q)).length > n); await p.waitForTimeout(600); assert.equal((await one("contacts", (q) => q)).length, n + 1); await p2.close();
});
test("conversation conservée et relue avec ses actions", async () => { await p.goto(`${BASE}/assistant`); await p.getByRole("button", { name: /Passe la maison de Vercel/ }).first().click(); await p.getByText("Bien mis à jour").waitFor(); assert.deepEqual(p.problems, []); });
