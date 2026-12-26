/* Assistant branché sur l'offre gratuite de Vercel (AI Gateway) au lieu de l'API Claude, avec le même faux serveur.
   Lancer une seconde application, sans ANTHROPIC_API_KEY, avec IMMOPILOT_AI_MODEL=mistral/mistral-large-3 AI_GATEWAY_API_KEY=test
   IMMOPILOT_AI_GATEWAY_URL=http://127.0.0.1:3198 pnpm start --port 3101, puis BASE_PASSERELLE=http://127.0.0.1:3101. Sans cette variable, la suite est ignorée. */
import { after, before, test as it } from "node:test";
import { serve, requests } from "../tests/ai/mock-anthropic.mjs";
const on = process.env.BASE_PASSERELLE; if (on) process.env.BASE = on; const { admin, assert, chromium, BASE, ok, open, orgId } = await import("./lib.mjs");
const test = (n, f) => it(n, { skip: on ? false : "BASE_PASSERELLE absente" }, f);
let b, p, mock, org; const last = () => p.locator("main ol > li").last();
before(async () => { if (!on) return; mock = await serve(3198); b = await chromium.launch(); org = await orgId(); p = await open(b); await p.goto(`${BASE}/assistant`); });
after(async () => { await b?.close(); mock?.close(); });
const ask = async (t) => { await p.getByRole("button", { name: "Nouvelle conversation" }).first().click(); await p.getByLabel("Message à l’assistant").fill(t); await p.keyboard.press("Enter"); await p.locator("main ol > li").nth(1).waitFor(); await p.getByRole("button", { name: "Arrêter" }).waitFor({ state: "detached" }); return last().innerText(); };

test("question sur la journée : outils appelés, réponse tirée de l’agenda", async () => { const t = await ask("Organise ma journée de demain"); assert.match(t, /09:30, Odile Ferrandier/); });
test("action proposée, rien d’enregistré sans validation", async () => {
  await ask("Mets un rendez-vous avec Hélène demain à 14 h 15."); const n = ok(await admin.from("ai_action_proposals").select("status").eq("organization_id", org).order("created_at", { ascending: false }).limit(1)); assert.equal(n[0].status, "proposee"); await last().getByRole("button", { name: "Annuler" }).click();
});
test("crédit du mois épuisé : dit clairement, réponse calculée à la place", async () => { const t = await ask("CREDIT Que dois-je faire aujourd’hui ?"); assert.match(t, /crédit du mois épuisé/); assert.match(t, /calculer sur vos données/); assert.ok(t.length > 200, t); });
test("débit dépassé et panne : message clair", async () => { assert.match(await ask("DEBIT"), /très sollicité/); assert.match(await ask("PANNE"), /Rien n’a été modifié/); });
test("rédaction d’annonce et réglages : bon service annoncé", async () => {
  const pr = ok(await admin.from("properties").select("id").eq("organization_id", org).eq("reference", "2026-002").single()); await p.goto(`${BASE}/marketing?bien=${pr.id}`);
  await p.getByRole("button", { name: "Rédiger avec l’IA" }).click(); await p.waitForFunction(() => [...document.querySelectorAll("textarea,input")].some((x) => /texte simulé/.test(x.value)));
  await p.goto(`${BASE}/parametres?section=assistant`); assert.match(await p.locator("main").innerText(), /Vercel AI Gateway/); assert.doesNotMatch(await p.locator("main").innerText(), /API Claude/);
});
test("chaque demande respecte le contrat de la passerelle", () => { assert.ok(requests.length > 6); assert.deepEqual(requests.flatMap((r) => r.problems), []); assert.ok(requests.every((r) => r.key === "test" && !r.beta && r.body.model === "mistral/mistral-large-3")); });
