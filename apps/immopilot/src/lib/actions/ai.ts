"use server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { act, affected, must, UserError, type Result } from "@/lib/action";
import { getSession } from "@/lib/session";
import { MARKETING_KIND } from "@/lib/constants";
import { missingFacts, type ListingProperty } from "@/lib/listing";
import { aiConfigured } from "@/lib/ai/config";
import { aiError, getAI } from "@/lib/ai/client";
import { TOOLS, asJson } from "@/lib/ai/tools";
import type { Card, Msg, Proposal, ProposalPayload } from "@/lib/ai/types";

/** Exécute une proposition validée. Le verrou empêche une double exécution ; le succès n'est écrit qu'une fois la base à jour. */
export async function runProposal(id: string, edited?: Record<string, unknown>): Promise<Result<Proposal>> {
  return act(z.object({ id: z.guid(), edited: z.record(z.string(), z.unknown()).optional() }), { id, edited }, async (v, s) => {
    const lock = must(await s.db.from("ai_action_proposals").update({ status: "echouee", error: "en_cours", decided_at: new Date().toISOString() }).eq("id", v.id).eq("user_id", s.uid).eq("organization_id", s.org).or("status.eq.proposee,and(status.eq.echouee,error.neq.en_cours)").select("*"))[0];
    if (!lock) throw new UserError("Cette action a déjà été traitée."); const t = Object.hasOwn(TOOLS, lock.action) ? TOOLS[lock.action] : null; const payload = lock.payload as unknown as ProposalPayload; const input = { ...payload.input, ...(v.edited ?? {}) };
    const close = async (p: { status: string; error: string | null; result?: unknown }) => affected(await s.db.from("ai_action_proposals").update({ status: p.status, error: p.error, ...(p.result ? { result: asJson(p.result) } : {}), payload: asJson({ ...payload, input }) }).eq("id", v.id).select("id, action, summary, status, payload, result, error")) as unknown as Proposal;
    if (!t || t.kind !== "write") { await close({ status: "echouee", error: "Action inconnue." }); throw new UserError("Action inconnue."); }
    try { const r = await t.execute(input, s); return { ok: true, data: await close({ status: "executee", error: null, result: r }), message: r.text }; }
    catch (e) { const m = e instanceof UserError ? e.message : "L’enregistrement a échoué. Rien n’a été modifié."; if (!(e instanceof UserError)) console.error("proposition", e); await close({ status: "echouee", error: m }); throw new UserError(m); }
  });
}
export async function cancelProposal(id: string): Promise<Result> { return act(z.guid(), id, async (v, s) => { affected(await s.db.from("ai_action_proposals").update({ status: "annulee", decided_at: new Date().toISOString() }).eq("id", v).eq("user_id", s.uid).or("status.eq.proposee,status.eq.echouee").select("id")); }); }

export async function listConversations() { const s = await getSession(); return (await s.db.from("ai_conversations").select("id, title, updated_at").eq("organization_id", s.org).order("updated_at", { ascending: false }).limit(50)).data ?? []; }
export async function loadConversation(id: string): Promise<Msg[]> {
  const s = await getSession(); if (!z.guid().safeParse(id).success) return [];
  const [m, p] = await Promise.all([s.db.from("ai_messages").select("id, role, content, input_mode, cards, created_at").eq("conversation_id", id).order("created_at").limit(200), s.db.from("ai_action_proposals").select("id, message_id, action, summary, status, payload, result, error").eq("conversation_id", id).order("created_at")]);
  return (m.data ?? []).map((x) => ({ ...x, role: x.role as "user" | "assistant", cards: x.cards as unknown as Card[], proposals: (p.data ?? []).filter((y) => y.message_id === x.id) as unknown as Proposal[] }));
}
export async function deleteConversation(id: string): Promise<Result> { return act(z.guid(), id, async (v, s) => { affected(await s.db.from("ai_conversations").delete().eq("id", v).eq("user_id", s.uid).select("id")); }); }

const Out = z.object({ titre: z.string(), texte: z.string() });
/** Rédaction assistée : le modèle ne reçoit que la fiche, sans le propriétaire, l'adresse exacte ni les notes internes. */
export async function aiListing(propertyId: string, kind: string, wish: string): Promise<Result<{ title: string; body: string }>> {
  return act(z.object({ p: z.guid(), k: z.enum(Object.keys(MARKETING_KIND) as [string, ...string[]]), w: z.string().max(300) }), { p: propertyId, k: kind, w: wish ?? "" }, async (v, s) => {
    if (!aiConfigured()) throw new UserError("La rédaction par IA n’est pas activée sur ce serveur.");
    const p = must(await s.db.from("properties").select("title, type, reference, city, postal_code, price, surface, land_surface, rooms, bedrooms, bathrooms, floor, year_built, heating, dpe, ges, features, description").eq("id", v.p).eq("organization_id", s.org).single()); const m = (await s.db.from("mandates").select("fee_payer, fee_percent, fee_amount").eq("property_id", v.p).eq("status", "actif").limit(1).maybeSingle()).data;
    const facts = Object.fromEntries(Object.entries({ ...p, honoraires: m, contact: `${s.profile.first_name} ${s.profile.last_name}, ${s.orgName}`, telephone: s.profile.phone }).filter(([, x]) => x != null && !(Array.isArray(x) && !x.length))); const len = { annonce: "900 à 1 400 caractères", email: "600 à 900 caractères, avec objet, salutation et signature", facebook: "400 à 700 caractères", instagram: "300 à 500 caractères, suivis de 3 à 5 mots-dièse sobres" }[v.k];
    try {
      const { client, common } = await getAI(); const r = await client.beta.messages.create({ ...common, output_config: { ...common.output_config, format: { type: "json_schema", schema: { type: "object", properties: { titre: { type: "string" }, texte: { type: "string" } }, required: ["titre", "texte"], additionalProperties: false } } }, max_tokens: 6000,
        system: "Tu rédiges des textes commerciaux pour une agence immobilière française. Tu n’utilises que les informations de la fiche fournie : aucune surface, aucun équipement, diagnostic, distance, commerce, transport ou qualité qui n’y figure pas. Si une information manque, n’en parle pas. Style précis et sobre, phrases courtes, sans superlatif creux, sans emoji, sans majuscules d’accroche. Reprends le prix, les honoraires et le DPE exactement tels que fournis. Rien qui décrive l’acquéreur souhaité ou le voisinage par ses habitants.",
        messages: [{ role: "user", content: `Type de texte : ${MARKETING_KIND[v.k as keyof typeof MARKETING_KIND]} (${len}).\n<fiche>\n${JSON.stringify(facts, null, 1)}\n</fiche>\nNon renseigné, donc à ne pas mentionner : ${missingFacts(p as ListingProperty).join(", ") || "rien de notable"}.${v.w ? `\nConsigne de l’utilisateur : ${v.w}` : ""}` }] });
      if ((r.stop_reason as string) !== "end_turn") throw new UserError("La rédaction n’a pas abouti. Réessayez."); const o = Out.parse(JSON.parse(r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(""))); return { ok: true, data: { title: o.titre.slice(0, 200), body: o.texte.slice(0, 10_000) } };
    } catch (e) { if (e instanceof UserError) throw e; if (!(e instanceof Anthropic.APIError)) console.error("redaction", e); throw new UserError(aiError(e)); }
  });
}
