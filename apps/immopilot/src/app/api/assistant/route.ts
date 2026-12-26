import type { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { getMembers, getSession, getStatuses } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { UserError } from "@/lib/action";
import { aiConfigured } from "@/lib/ai/config";
import { aiError, getAI, outOfCredit } from "@/lib/ai/client";
import { nowContext, pageContext, systemPrompt } from "@/lib/ai/prompt";
import { TOOLS, asJson, describeTools } from "@/lib/ai/tools";
import { essential } from "@/lib/ai/essential";
import type { Card, Ev, Proposal, ProposalPayload } from "@/lib/ai/types";

export const maxDuration = 180;
const Body = z.object({ conversation_id: z.guid().nullish(), message: z.string().trim().min(1).max(6000), mode: z.enum(["texte", "voix"]).default("texte"), path: z.string().max(300).optional() });
const HOURLY = 150, ROUNDS = 12;
type M = Anthropic.Beta.BetaMessageParam;

export async function POST(req: NextRequest) {
  if (!(await (await createClient()).auth.getClaims()).data?.claims?.sub) return Response.json({ error: "Votre session a expiré. Reconnectez-vous." }, { status: 401 });
  const s = await getSession(); const p = Body.safeParse(await req.json().catch(() => null)); if (!p.success) return Response.json({ error: "Message vide ou trop long." }, { status: 400 }); const { message, mode, path } = p.data;
  const { count } = await s.db.from("ai_messages").select("id, ai_conversations!inner(user_id)", { count: "exact", head: true }).eq("role", "user").eq("ai_conversations.user_id", s.uid).gte("created_at", new Date(Date.now() - 36e5).toISOString()); if ((count ?? 0) >= HOURLY) return Response.json({ error: "Vous avez atteint la limite de messages pour cette heure." }, { status: 429 });
  let conv = p.data.conversation_id ? (await s.db.from("ai_conversations").select("id, title").eq("id", p.data.conversation_id).eq("organization_id", s.org).maybeSingle()).data : null;
  if (!conv) conv = (await s.db.from("ai_conversations").insert({ organization_id: s.org, title: message.replace(/\s+/g, " ").slice(0, 80) }).select("id, title").single()).data; if (!conv) return Response.json({ error: "La conversation n’a pas pu être ouverte." }, { status: 500 }); const cid = conv.id;
  const [past, props, where] = await Promise.all([s.db.from("ai_messages").select("role, content, cards").eq("conversation_id", cid).order("created_at", { ascending: false }).limit(24), s.db.from("ai_action_proposals").select("summary, status").eq("conversation_id", cid).order("created_at", { ascending: false }).limit(10), pageContext(s, path)]);
  const um = await s.db.from("ai_messages").insert({ organization_id: s.org, conversation_id: cid, role: "user", content: message, input_mode: mode, context: { path: path ?? null } }).select("id").single(); if (um.error) return Response.json({ error: "Votre message n’a pas pu être enregistré." }, { status: 500 });
  const ai = aiConfigured() ? await getAI() : null; const abort = new AbortController(); req.signal.addEventListener("abort", () => abort.abort()); const enc = new TextEncoder();

  const stream = new ReadableStream({ async start(ctl) {
    const send = (e: Ev) => { try { ctl.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { /* client parti */ } };
    let text = ""; const cards: Card[] = [], made: string[] = []; const addCards = (l: Card[] = []) => { for (const c of l) if (!cards.some((x) => x.href === c.href) && cards.length < 5) { cards.push(c); send({ e: "card", card: c }); } };
    const finish = async () => { const { data } = await s.db.from("ai_messages").insert({ organization_id: s.org, conversation_id: cid, role: "assistant", content: text.trim(), cards: asJson(cards) }).select("id").single(); if (data && made.length) await s.db.from("ai_action_proposals").update({ message_id: data.id }).in("id", made); await s.db.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", cid); send({ e: "done", id: data?.id ?? "" }); };
    try {
      send({ e: "conv", id: cid, title: conv!.title });
      if (!ai) { const r = await essential(message, s); text = r.text; send({ e: "text", d: text }); addCards(r.cards); await finish(); return; }
      const [members, statuses] = await Promise.all([getMembers(), getStatuses()]); const old = (past.data ?? []).reverse(); while (old.length && old[0].role !== "user") old.shift();
      const history: M[] = []; for (const m of old) { const c = m.content || "(sans texte)"; const last = history.at(-1); if (last && last.role === m.role) last.content = `${last.content as string}\n\n${c}`; else history.push({ role: m.role as "user" | "assistant", content: c }); } if (history.at(-1)?.role === "user") history.push({ role: "assistant", content: "(réponse interrompue)" });
      const seen = old.flatMap((m) => (m.cards as unknown as Card[]) ?? []).slice(-6).map((c) => `${c.title} (${c.href})`); const state = (props.data ?? []).reverse().map((x) => `${x.summary} : ${{ proposee: "en attente de validation", executee: "validée et enregistrée", annulee: "annulée par l’utilisateur", echouee: "échec" }[x.status]}`);
      const ctx = [nowContext(), where, seen.length && `Fiches déjà affichées : ${[...new Set(seen)].join(" ; ")}`, state.length && `Actions préparées plus tôt : ${state.join(" ; ")}`, mode === "voix" && "Message dicté, transcrit automatiquement."].filter(Boolean).join("\n");
      const messages: M[] = [...history, { role: "user", content: [{ type: "text", text: `<contexte>\n${ctx}\n</contexte>` }, { type: "text", text: message }] }]; const system = systemPrompt(s, members, statuses); const tools = describeTools(ai.claude); let retry = 0, max = 6000;
      for (let round = 0; ; round++) {
        if (round >= ROUNDS) { const t = "Cette demande comporte trop d’étapes. Découpez-la en deux messages."; send({ e: "text", d: `\n\n${t}` }); text += `\n\n${t}`; break; }
        let started = false; const st = ai.client.beta.messages.stream({ ...ai.common, max_tokens: max, system, tools, messages, ...(ai.claude && { cache_control: { type: "ephemeral" as const } }) }, { signal: abort.signal });
        st.on("text", (d) => { if (!started && text && !/\n$/.test(text)) { text += "\n\n"; send({ e: "text", d: "\n\n" }); } started = true; text += d; send({ e: "text", d }); });
        let msg: Anthropic.Beta.BetaMessage; const before = text; try { msg = await st.finalMessage(); retry = 0; } catch (e) { if (abort.signal.aborted || e instanceof Anthropic.APIError || retry++ >= 2 || text !== before) throw e; continue; } // entrée d'outil illisible : on relance ce tour
        const stop = msg.stop_reason as string;
        if (stop === "refusal") { const t = "Je ne peux pas répondre à cette demande."; send({ e: "text", d: `${text ? "\n\n" : ""}${t}` }); text = [text, t].filter(Boolean).join("\n\n"); break; }
        if (stop === "schema_enforcement_failed" && retry++ < 2) continue; if (stop === "pause_turn") { messages.push({ role: "assistant", content: msg.content }); continue; }
        const uses = msg.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use"); if (stop === "max_tokens" && uses.length && max < 20_000) { max = 20_000; continue; } // appel d'outil tronqué : jamais exécuté
        if (stop !== "tool_use") break; messages.push({ role: "assistant", content: msg.content });
        const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
        for (const u of uses) {
          const t = Object.hasOwn(TOOLS, u.name) ? TOOLS[u.name] : null; const say = (content: string, is_error = false) => results.push({ type: "tool_result", tool_use_id: u.id, content, is_error }); if (!t) { say("Outil inconnu.", true); continue; } send({ e: "step", label: t.step });
          const v = t.input.safeParse(u.input); if (!v.success) { say(`Paramètres invalides : ${v.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ; ")}`, true); continue; }
          try {
            if (t.kind === "read") { const r = await t.run(v.data as never, s); addCards(r.cards); say(JSON.stringify(r.data).slice(0, 40_000)); }
            else { const r = await t.prepare(v.data as never, s); const { data: row, error } = await s.db.from("ai_action_proposals").insert({ organization_id: s.org, conversation_id: cid, action: u.name, payload: asJson(r.payload), summary: r.summary.slice(0, 300) }).select("id, action, summary, status, result, error").single(); if (error) throw error; made.push(row.id); send({ e: "proposal", p: { ...row, payload: r.payload as ProposalPayload } as Proposal }); say(`Proposition affichée à l’utilisateur, en attente de sa validation. Rien n’est encore enregistré.${r.payload.warnings.length ? ` À signaler : ${r.payload.warnings.join(" ")}` : ""}`); }
          } catch (e) { if (!(e instanceof UserError)) console.error("outil", u.name, e); say(e instanceof UserError ? e.message : "Cette opération a échoué. Rien n’a été modifié.", true); }
        }
        messages.push({ role: "user", content: results });
      }
      if (!text.trim()) { text = made.length ? "J’ai préparé ce qui suit. Vérifiez, puis validez." : "Je n’ai pas de réponse à cette demande."; send({ e: "text", d: text }); } await finish();
    } catch (e) {
      if (!abort.signal.aborted && outOfCredit(e) && !text.trim() && !made.length) { console.error("assistant", (e as Error).message); try { const r = await essential(message, s); text = `${aiError(e)} Voici ce que je peux calculer sur vos données.\n\n${r.text}`; send({ e: "text", d: text }); addCards(r.cards); await finish(); return; } catch (x) { console.error("assistant", x); } }
      if (!abort.signal.aborted) { console.error("assistant", e instanceof Error ? e.message : e); send({ e: "error", message: aiError(e) }); } if (text.trim() || made.length) await finish();
    } finally { try { ctl.close(); } catch { /* déjà fermé */ } }
  }, cancel() { abort.abort(); } });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
