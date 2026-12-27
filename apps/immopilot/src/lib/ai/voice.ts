import "server-only";
import { voiceKey } from "./config";

export type VoiceIssue = "cle_refusee" | "cle_mal_copiee" | "credit_epuise" | "injoignable" | "refus";
export type VoiceState = "absente" | "ok" | VoiceIssue;
export const VOICE_ISSUE: Record<VoiceIssue, string> = {
  cle_refusee: "La clé de dictée est refusée par Deepgram. Elle doit être remplacée par un administrateur.",
  cle_mal_copiee: "La clé de dictée a été mal recopiée. Elle doit être remplacée par un administrateur.",
  credit_epuise: "Le crédit de dictée est épuisé chez Deepgram.",
  injoignable: "La transcription ne répond pas. Réessayez, ou écrivez votre message.",
  refus: "La transcription a échoué. Réessayez, ou écrivez votre message.",
};
type Result = { ok: true; text: string; confidence: number | null } | { ok: false; issue: VoiceIssue; detail: string };
export async function transcribe(audio: BodyInit, type: string, timeout = 45_000): Promise<Result> {
  const key = voiceKey(); if (!/^[\w.-]+$/.test(key)) return { ok: false, issue: "cle_mal_copiee", detail: "caractères inattendus" };
  try {
    const r = await fetch("https://api.deepgram.com/v1/listen?model=nova-3&language=fr&smart_format=true&punctuate=true&mip_opt_out=true", { method: "POST", headers: { Authorization: `Token ${key}`, "Content-Type": type }, body: audio, cache: "no-store", signal: AbortSignal.timeout(timeout) });
    if (!r.ok) return { ok: false, issue: r.status === 401 || r.status === 403 ? "cle_refusee" : r.status === 402 ? "credit_epuise" : "refus", detail: String(r.status) };
    const j = (await r.json()) as { results?: { channels?: { alternatives?: { transcript?: string; confidence?: number }[] }[] } }; const a = j.results?.channels?.[0]?.alternatives?.[0]; return { ok: true, text: a?.transcript?.trim() ?? "", confidence: a?.confidence ?? null };
  } catch (e) { return { ok: false, issue: "injoignable", detail: (e as Error).name }; }
}
/** Un quart de seconde de silence, 16 kHz mono : de quoi vérifier la clé et le crédit par une vraie demande. */
function silence() {
  const n = 8000, b = Buffer.alloc(44 + n); b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16_000, 24); b.writeUInt32LE(32_000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n, 40); return new Uint8Array(b);
}
let last: { at: number; state: Promise<VoiceState> } | null = null;
/** État réel de la dictée, revérifié au plus toutes les dix minutes, ou chaque minute après un échec. */
export async function voiceStatus(): Promise<VoiceState> {
  if (!voiceKey()) return "absente"; if (last && Date.now() - last.at < 600_000) return last.state;
  const mine = { at: Date.now(), state: transcribe(silence(), "audio/wav", 8_000).then((r) => { if (r.ok) return "ok" as const; console.error("dictee", JSON.stringify({ controle: true, issue: r.issue, detail: r.detail })); mine.at = Date.now() - 540_000; return r.issue; }) }; last = mine; return mine.state;
}
