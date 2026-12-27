import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { voiceConfigured } from "@/lib/ai/config";
import { transcribe, VOICE_ISSUE } from "@/lib/ai/voice";

const MAX = 12 * 1024 * 1024; const hits = new Map<string, number[]>();
const no = (error: string, status: number) => Response.json({ error }, { status });
/** Transcription française. L'audio est relayé au service de transcription puis oublié : il n'est jamais enregistré. */
export async function POST(req: NextRequest) {
  const { data } = await (await createClient()).auth.getClaims(); const uid = data?.claims?.sub; if (!uid) return no("Votre session a expiré. Reconnectez-vous.", 401);
  if (!voiceConfigured()) return no("La dictée n’est pas activée sur ce serveur.", 503);
  const recent = (hits.get(uid) ?? []).filter((t) => t > Date.now() - 60_000); if (recent.length >= 12) return no("Trop de dictées à la suite. Patientez une minute.", 429); hits.set(uid, [...recent, Date.now()]);
  const type = req.headers.get("content-type") ?? ""; if (!/^audio\/[\w.+-]+(;.*)?$/.test(type)) { console.error("dictee", JSON.stringify({ issue: "format", type: type.slice(0, 60) })); return no("Format audio non reconnu.", 415); }
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return no("Enregistrement trop long.", 413);
  const audio = await req.arrayBuffer(); if (audio.byteLength > MAX) return no("Enregistrement trop long.", 413); if (audio.byteLength < 800) { console.error("dictee", JSON.stringify({ issue: "vide", type, octets: audio.byteLength })); return no("Rien n’a été enregistré. Parlez quelques secondes avant de terminer.", 422); }
  const t0 = Date.now(); const r = await transcribe(audio, type); const trace = (issue: string, detail = "") => console.error("dictee", JSON.stringify({ issue, detail, type, octets: audio.byteLength, ms: Date.now() - t0 }));
  if (!r.ok) { trace(r.issue, r.detail); return no(VOICE_ISSUE[r.issue], r.issue === "injoignable" ? 504 : 502); }
  if (!r.text) { trace("aucune_parole"); return no("Aucune parole n’a été reconnue. Rapprochez-vous du micro et réessayez.", 422); }
  return Response.json({ text: r.text, confidence: r.confidence }, { headers: { "Cache-Control": "no-store" } });
}
