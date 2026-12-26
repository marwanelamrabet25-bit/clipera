/* Faux serveur Messages API pour les tests : rejoue des scénarios fixes en flux SSE et contrôle la forme des requêtes.
   Il vérifie notre boucle d'outils et nos garde-fous, pas la qualité des réponses du vrai modèle. */
import http from "node:http";
const last = (m) => m.at(-1); const isText = (m) => m.role === "user" && (typeof m.content === "string" || m.content.some((b) => b.type === "text"));
const plain = (c) => (typeof c === "string" ? c : c.filter((b) => b.type === "text").map((b) => b.text).join("\n"));
export const requests = [];
function check(b) {
  const e = []; if (b.tool_choice && b.tool_choice.type !== "auto") e.push("tool_choice forcé"); if ("temperature" in b || "top_p" in b) e.push("échantillonnage"); if (b.thinking?.type === "disabled") e.push("thinking"); if (last(b.messages).role !== "user") e.push("dernier message assistant"); if (b.messages[0].role !== "user") e.push("premier message");
  b.messages.forEach((m, i) => { if (m.role === "assistant" && Array.isArray(m.content)) { const ids = m.content.filter((x) => x.type === "tool_use").map((x) => x.id), n = b.messages[i + 1], got = Array.isArray(n?.content) ? n.content.filter((x) => x.type === "tool_result").map((x) => x.tool_use_id) : []; if (ids.some((x) => !got.includes(x))) e.push("tool_result manquant"); } });
  for (const t of b.tools ?? []) if (t.input_schema?.type !== "object") e.push(`schéma ${t.name}`);
  if (b.model.includes("/")) { // passerelle Vercel : ni option propre à Claude, ni fournisseur qui s'entraîne sur les échanges
    for (const k of ["fallbacks", "betas", "cache_control", "thinking"]) if (k in b) e.push(`${k} avec un autre modèle`); if (b.output_config?.effort) e.push("effort"); if (b.tools?.some((t) => "eager_input_streaming" in t)) e.push("eager_input_streaming"); if (b.providerOptions?.gateway?.disallowPromptTraining !== true) e.push("entraînement non exclu");
  } else if (b.providerOptions) e.push("providerOptions"); return e;
}
/** Résultats d'outils reçus depuis le dernier message de l'utilisateur, indexés par nom. */
function turn(messages) {
  const at = messages.findLastIndex(isText), names = {}, out = []; for (const m of messages.slice(at + 1)) { if (m.role === "assistant") for (const x of m.content) if (x.type === "tool_use") names[x.id] = x.name; if (m.role === "user") for (const x of m.content) out.push({ name: names[x.tool_use_id], error: !!x.is_error, text: typeof x.content === "string" ? x.content : plain(x.content) }); }
  return { step: messages.slice(at + 1).filter((m) => m.role === "assistant").length, said: plain(messages[at].content), out, get: (n) => { const r = out.findLast((x) => x.name === n && !x.error); try { return r && JSON.parse(r.text); } catch { return r?.text; } } };
}
const call = (...l) => ({ tools: l }), say = (t) => ({ text: t });
function script(b) {
  const { step, said, get, out } = turn(b.messages), msg = said.split("</contexte>").pop(); const today = said.match(/\((\d{4}-\d\d-\d\d)\)/)?.[1], tomorrow = said.match(/Demain : [^(]*\((\d{4}-\d\d-\d\d)\)/)?.[1];
  if (/REFUS/.test(msg)) return { stop: "refusal" }; if (/PANNE/.test(msg)) return { status: 500 }; if (/DEBIT/.test(msg)) return { status: 429 }; if (/CREDIT/.test(msg)) return { status: 402 };
  if (/JSONCASSE/.test(msg)) return step === 0 ? { raw: ["search_contacts", '{"query": "Dup'], stop: "max_tokens" } : say("fini");
  if (/INVENTE/.test(msg)) return step === 0 ? call(["update_contact", { contact_id: "00000000-0000-4000-8000-000000000000", city: "Dole" }], ["outil_inconnu", {}], ["create_task", { title: "x", due_date: "demain" }]) : say(out.map((o) => `${o.name}:${o.error ? "erreur" : "ok"}`).join(" "));
  if (/ETRANGER/.test(msg)) return step === 0 ? call(["get_contact", { contact_id: msg.match(/[0-9a-f-]{36}/)[0] }]) : say(out[0].error ? "Fiche introuvable." : `FUITE ${out[0].text}`);
  if (/visite avec M(onsieur|\.) Dupont/.test(msg)) { // scénario 1
    if (step === 0) return { ...call(["search_contacts", { query: "Dupont" }]), text: "Je retrouve la visite." }; if (step === 1) return call(["get_contact", { contact_id: get("search_contacts")[0].id }]);
    const c = get("get_contact"), v = c?.visites?.[0]; if (step === 2) return call(["create_visit_report", { visit_id: v.visit_id, interest: "moyen", positives: ["jardin", "luminosité"], negatives: ["prix"], comments: "Trouve le prix un peu élevé." }], ["create_task", { title: "Relancer Jean Dupont", kind: "relance", due_date: tomorrow, contact_id: c.id, property_id: v.property_id }]); return say("J’ai préparé le compte rendu et la relance de vendredi."); }
  if (/Sophie Martin/.test(msg)) { if (step === 0) return call(["search_contacts", { query: "Sophie Martin" }]); if (step === 1) return call(["create_contact", { first_name: "Sophie", last_name: "Martin", roles: ["acheteur"], budget_max: 160000, property_types: ["appartement"], cities: ["Besançon"] }]); return say("La fiche de Sophie Martin est prête."); }
  if (/maison de Vercel/.test(msg)) { if (step === 0) return call(["search_properties", { query: "maison de Vercel" }]); const r = get("search_properties"); if (step === 1) return call(["update_property", { property_id: r[0].id, price: 235000 }]); return say("J’ai préparé le nouveau prix."); }
  if (/Organise ma journée de demain/.test(msg)) { if (step === 0) return call(["get_daily_schedule", { date: tomorrow }]); const d = get("get_daily_schedule"); return say(`Demain :\n${d.rendez_vous.map((r) => `- ${r.de}, ${r.client?.display_name ?? r.titre}`).join("\n")}\n\nSans horaire fixé :\n${d.taches_du_jour.map((t) => `- ${t.title}`).join("\n")}`); }
  if (/après 17 heures/.test(msg)) { if (step === 0) return call(["search_contacts", { query: "Vasseur" }]); if (step === 1) return call(["update_contact", { contact_id: get("search_contacts")[0].id, contact_preference: "après 17 heures" }]); return say("La préférence est prête à être enregistrée."); }
  if (/bilan de ma journée/.test(msg)) { if (step === 0) return call(["get_day_recap", { date: today }]); const d = get("get_day_recap"); return say(`${d.enregistre.length} éléments enregistrés, ${d.visites.filter((v) => !v.compte_rendu_fait).length} compte rendu à faire.`); }
  if (/rendez-vous avec Hélène/.test(msg)) { if (step === 0) return call(["search_contacts", { query: "Carminati" }]); if (step === 1) return call(["create_appointment", { type: "rdv_vendeur", date: tomorrow, start: "14:15", contact_id: get("search_contacts")[0].id }]); return say("Le rendez-vous est prêt, avec un conflit à vérifier."); }
  return say("Réponse simulée.");
}
let n = 0;
export const serve = (port) => new Promise((ok) => { const s = http.createServer((req, res) => { let raw = ""; req.on("data", (d) => (raw += d)); req.on("end", () => {
  const b = JSON.parse(raw); const problems = check(b); requests.push({ body: b, beta: req.headers["anthropic-beta"], key: req.headers["x-api-key"] ?? req.headers.authorization?.replace("Bearer ", ""), problems }); const fail = (c, m) => { res.writeHead(c, { "content-type": "application/json" }); res.end(JSON.stringify({ type: "error", error: { type: c === 429 ? "rate_limit_error" : c === 400 ? "invalid_request_error" : "api_error", message: m } })); }; if (problems.length) return fail(400, problems.join(", "));
  const usage = { input_tokens: 10, output_tokens: 5 }; if (b.output_config?.format) { const f = JSON.parse(b.messages[0].content.match(/<fiche>\n([\s\S]*)\n<\/fiche>/)[1]); res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ id: "msg", type: "message", role: "assistant", model: b.model, content: [{ type: "text", text: JSON.stringify({ titre: `${f.title} à ${f.city}`, texte: `Bien de ${f.surface} m² à ${f.city}. (texte simulé)` }) }], stop_reason: "end_turn", stop_sequence: null, usage })); }
  const r = script(b); if (r.status) return fail(r.status, "simulé"); res.writeHead(200, { "content-type": "text/event-stream" }); const ev = (t, d) => res.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`); let i = 0;
  ev("message_start", { message: { id: `msg_${++n}`, type: "message", role: "assistant", model: b.model, content: [], stop_reason: null, stop_sequence: null, usage } });
  if (r.text) { ev("content_block_start", { index: i, content_block: { type: "text", text: "" } }); for (const w of r.text.match(/\S+\s*/g)) ev("content_block_delta", { index: i, delta: { type: "text_delta", text: w } }); ev("content_block_stop", { index: i++ }); }
  for (const [name, input] of r.raw ? [r.raw] : (r.tools ?? [])) { ev("content_block_start", { index: i, content_block: { type: "tool_use", id: `toolu_${++n}`, name, input: {} } }); for (const p of (typeof input === "string" ? input : JSON.stringify(input)).match(/[\s\S]{1,20}/g)) ev("content_block_delta", { index: i, delta: { type: "input_json_delta", partial_json: p } }); ev("content_block_stop", { index: i++ }); }
  ev("message_delta", { delta: { stop_reason: r.stop ?? (r.tools ? "tool_use" : "end_turn"), stop_sequence: null }, usage }); ev("message_stop", {}); res.end();
}); }); s.listen(port, "127.0.0.1", () => ok(s)); });
if (process.argv[1] === new URL(import.meta.url).pathname) { await serve(Number(process.env.PORT ?? 3199)); console.log("Faux serveur prêt"); }
