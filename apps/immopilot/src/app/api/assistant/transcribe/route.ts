import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { voiceConfigured } from "@/lib/ai/config";

const MAX = 12 * 1024 * 1024; const hits = new Map<string, number[]>();
const no = (error: string, status: number) => Response.json({ error }, { status });
/** Transcription française. L'audio est relayé au service de transcription puis oublié : il n'est jamais enregistré. */
export async function POST(req: NextRequest) {
  const { data } = await (await createClient()).auth.getClaims(); const uid = data?.claims?.sub; if (!uid) return no("Votre session a expiré. Reconnectez-vous.", 401);
  if (!voiceConfigured()) return no("La dictée n’est pas activée sur ce serveur.", 503);
  const recent = (hits.get(uid) ?? []).filter((t) => t > Date.now() - 60_000); if (recent.length >= 12) return no("Trop de dictées à la suite. Patientez une minute.", 429); hits.set(uid, [...recent, Date.now()]);
  const type = req.headers.get("content-type") ?? ""; if (!/^audio\/[\w.+-]+(;.*)?$/.test(type)) return no("Format audio non reconnu.", 415);
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return no("Enregistrement trop long.", 413);
  const audio = await req.arrayBuffer(); if (audio.byteLength > MAX) return no("Enregistrement trop long.", 413); if (audio.byteLength < 800) return no("Rien n’a été enregistré.", 422);
  try {
    const r = await fetch("https://api.deepgram.com/v1/listen?model=nova-3&language=fr&smart_format=true&punctuate=true&mip_opt_out=true", { method: "POST", headers: { Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`, "Content-Type": type }, body: audio, signal: AbortSignal.timeout(45_000) });
    if (!r.ok) { console.error("deepgram", r.status); return no("La transcription a échoué. Réessayez, ou écrivez votre message.", 502); }
    const j = (await r.json()) as { results?: { channels?: { alternatives?: { transcript?: string; confidence?: number }[] }[] } }; const a = j.results?.channels?.[0]?.alternatives?.[0]; const text = a?.transcript?.trim() ?? "";
    return text ? Response.json({ text, confidence: a?.confidence ?? null }, { headers: { "Cache-Control": "no-store" } }) : no("Aucune parole n’a été reconnue. Rapprochez-vous du micro et réessayez.", 422);
  } catch { return no("La transcription ne répond pas. Réessayez, ou écrivez votre message.", 504); }
}
