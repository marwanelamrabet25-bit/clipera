/* Essai du vrai modèle avec les demandes de l'application (tests/ai/demandes.json, personnes et biens fictifs). Consomme un peu de crédit.
   AI_GATEWAY_API_KEY=… node tests/ai/essai-reel.mjs [modèle] ; dans une construction Vercel, VERCEL_OIDC_TOKEN suffit.
   Contrôle : flux lisible, outils existants, paramètres conformes, texte final en français tiré des données. */
import { readFileSync } from "node:fs"; import Anthropic from "@anthropic-ai/sdk"; import { z } from "zod";
const D = JSON.parse(readFileSync(new URL("./demandes.json", import.meta.url), "utf8")); const model = process.argv[2] ?? "mistral/mistral-large-3";
const c = new Anthropic({ apiKey: process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN, authToken: null, baseURL: "https://ai-gateway.vercel.sh", timeout: 60_000, maxRetries: 3 });
const texte = (m) => m.content.filter((b) => b.type === "text").map((b) => b.text).join(""); let bad = 0;
const one = async (d) => {
  const t0 = Date.now(), pb = []; let r; try { r = await c.beta.messages.stream({ ...D.commun, model, messages: d.messages }).finalMessage(); } catch (e) { bad++; return `✖ ${d.nom} ${d.tour} : ${e.status ?? ""} ${e.message.slice(0, 400)}`; }
  const uses = r.content.filter((b) => b.type === "tool_use"); if (!["tool_use", "end_turn"].includes(r.stop_reason)) pb.push(`arrêt ${r.stop_reason}`); if (uses.length && r.stop_reason !== "tool_use") pb.push("outil sans arrêt tool_use"); if (!uses.length && !texte(r).trim()) pb.push("réponse vide");
  for (const u of uses) { const t = D.commun.tools.find((x) => x.name === u.name); if (!t) { pb.push(`outil inconnu ${u.name}`); continue; } const v = z.fromJSONSchema(t.input_schema).safeParse(u.input); if (!v.success) pb.push(`${u.name} : ${v.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ; ")}`); }
  if (pb.length) bad++; return `${pb.length ? "✖" : "✔"} ${d.nom} ${d.tour} (${Date.now() - t0} ms, ${r.usage.input_tokens} + ${r.usage.output_tokens} jetons, ${r.stop_reason}) ${pb.join(" | ")}\n    ${uses.map((u) => `${u.name} ${JSON.stringify(u.input)}`).join("\n    ")}${texte(r) ? `\n    « ${texte(r).replace(/\n+/g, " ⏎ ").slice(0, 900)} »` : ""}`;
};
console.log(`Modèle : ${model}`); for (const d of D.demandes) console.log(await one(d));
try { const r = await c.beta.messages.create({ ...D.annonce, model }); const o = JSON.parse(texte(r)); if (!o.titre || !o.texte || r.stop_reason !== "end_turn") throw new Error(`forme inattendue, arrêt ${r.stop_reason}`); console.log(`✔ annonce\n    ${o.titre}\n    ${o.texte.replace(/\n+/g, " ⏎ ")}`); } catch (e) { bad++; console.log(`✖ annonce : ${e.status ?? ""} ${e.message.slice(0, 400)}`); }
console.log(bad ? `${bad} problème(s)` : "Tout est conforme"); process.exitCode = 0;
