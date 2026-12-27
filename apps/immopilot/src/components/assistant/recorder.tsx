"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { useApp } from "../app-context";

export type RecState = "idle" | "demande" | "ecoute" | "transcription";
const LIMIT = 300; // secondes
const micError = (n: string) => n === "NotFoundError" || n === "OverconstrainedError" ? "Aucun micro détecté sur cet appareil." : n === "NotReadableError" || n === "AbortError" ? "Le micro est déjà utilisé par une autre application. Fermez-la, puis réessayez." : n === "NotAllowedError" || n === "SecurityError" ? "Le micro est bloqué pour ce site. Touchez l’icône à gauche de l’adresse, autorisez le micro, puis rechargez la page. Sur iPhone : Réglages, Apps, Safari, Micro." : `Le micro n’a pas pu démarrer (${n || "cause inconnue"}).`;
/** Micro → transcription. L'audio reste en mémoire le temps de l'envoi, rien n'est conservé. */
export function useRecorder(onText: (t: string) => void) {
  const [state, setState] = useState<RecState>("idle"); const [seconds, setSeconds] = useState(0); const [error, setError] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null), stream = useRef<MediaStream | null>(null), ctx = useRef<AudioContext | null>(null), analyser = useRef<AnalyserNode | null>(null), timer = useRef<ReturnType<typeof setInterval>>(undefined), abort = useRef<AbortController | null>(null), drop = useRef(false), cb = useRef(onText);
  useEffect(() => { cb.current = onText; });
  const free = useCallback(() => { clearInterval(timer.current); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; void ctx.current?.close().catch(() => {}); ctx.current = null; analyser.current = null; }, []);
  const stop = useCallback(() => { if (rec.current?.state === "recording") rec.current.stop(); }, []);
  const cancel = useCallback(() => { drop.current = true; abort.current?.abort(); if (rec.current?.state === "recording") rec.current.stop(); free(); setState("idle"); }, [free]);
  const start = useCallback(async () => {
    setError(null); drop.current = false; if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") { setError("Ce navigateur ne permet pas l’enregistrement."); return; }
    setState("demande");
    try { stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { setState("idle"); setError(micError((e as DOMException).name)); return; }
    if (drop.current) { free(); return; }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t)); const chunks: Blob[] = []; let r: MediaRecorder;
    try { r = new MediaRecorder(stream.current, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48_000 }); } catch { try { r = new MediaRecorder(stream.current); } catch (e) { free(); setState("idle"); setError(`L’enregistrement n’a pas pu démarrer sur ce navigateur (${(e as DOMException).name}).`); return; } } rec.current = r;
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    r.onstop = async () => {
      free(); if (drop.current) return; setState("transcription"); const mime = r.mimeType || "audio/webm"; abort.current = new AbortController();
      try { const res = await fetch("/api/assistant/transcribe", { method: "POST", headers: { "Content-Type": mime }, body: new Blob(chunks, { type: mime }), signal: abort.current.signal }); const j = await res.json().catch(() => ({})); if (drop.current) return; if (res.ok) cb.current(j.text); else setError(j.error ?? "La transcription a échoué."); } catch { if (!drop.current) setError("Pas de connexion : la dictée n’a pas pu être transcrite."); }
      setState("idle");
    };
    // L'onde n'est qu'un repère visuel : si le navigateur la refuse (micro Bluetooth, fréquence différente), l'enregistrement continue sans elle.
    try { ctx.current = new AudioContext(); const a = ctx.current.createAnalyser(); a.fftSize = 256; a.smoothingTimeConstant = 0.75; ctx.current.createMediaStreamSource(stream.current).connect(a); analyser.current = a; void ctx.current.resume().catch(() => {}); } catch { analyser.current = null; }
    r.onerror = () => { drop.current = true; free(); setState("idle"); setError("L’enregistrement s’est interrompu. Réessayez."); };
    try { r.start(1000); } catch (e) { free(); setState("idle"); setError(`L’enregistrement n’a pas pu démarrer sur ce navigateur (${(e as DOMException).name}).`); return; }
    setSeconds(0); const t0 = Date.now(); timer.current = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); setSeconds(s); if (s >= LIMIT) stop(); }, 250); setState("ecoute");
  }, [free, stop]);
  useEffect(() => () => { drop.current = true; if (rec.current?.state === "recording") rec.current.stop(); free(); }, [free]);
  return { state, seconds, error, start, stop, cancel, analyser, clearError: () => setError(null) };
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Onde sonore calculée à partir du micro, jamais simulée. */
export function Wave({ analyser, className, bars = 32 }: { analyser: React.RefObject<AnalyserNode | null>; className?: string; bars?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0; const buf = new Uint8Array(128); const el = ref.current!; const half = bars / 2;
    const draw = () => { const a = analyser.current; if (a) { a.getByteFrequencyData(buf); for (let i = 0; i < bars; i++) { const k = i < half ? half - 1 - i : i - half; const v = buf[2 + Math.floor((k / half) * 44)] / 255; (el.children[i] as HTMLElement).style.transform = `scaleY(${Math.max(0.07, v * v * 1.15).toFixed(3)})`; } } id = requestAnimationFrame(draw); };
    draw(); return () => cancelAnimationFrame(id);
  }, [analyser, bars]);
  return <div ref={ref} aria-hidden className={cn("flex h-10 items-center justify-center gap-[3px]", className)}>{Array.from({ length: bars }, (_, i) => <span key={i} className="h-full w-[3px] origin-center rounded-full bg-current" style={{ transform: "scaleY(.07)" }} />)}</div>;
}

/** Bouton de dictée pour un champ : le texte reconnu s'ajoute, l'utilisateur relit avant d'enregistrer. */
export function Dictate({ onText, label = "Dicter", className }: { onText: (t: string) => void; label?: string; className?: string }) {
  const { voice } = useApp(); const r = useRecorder(onText); useEffect(() => { if (r.error) { toast.error(r.error); r.clearError(); } }, [r]);
  if (!voice) return null;
  if (r.state === "idle" || r.state === "demande") return <Button variant="soft" className={className} loading={r.state === "demande"} onClick={r.start}>{r.state === "idle" && <Mic />}{label}</Button>;
  return <div className={cn("flex h-11 items-center gap-3 rounded-md bg-navy pl-4 pr-1.5 text-white", className)} role="status">{r.state === "transcription" ? <><Loader2 className="size-4 animate-spin" /><span className="flex-1 text-sm">Transcription…</span></> : <><span className="size-2 animate-pulse rounded-full bg-[#f97066]" /><span className="num text-sm">{clock(r.seconds)}</span><Wave analyser={r.analyser} bars={24} className="h-6 flex-1 text-brand-2" /><Button variant="primary" size="sm" onClick={r.stop} aria-label="Terminer la dictée"><Square className="!size-3 fill-current" />Terminer</Button></>}<Button variant="ghost" size="iconSm" className="text-white/70 hover:bg-white/10 hover:text-white" aria-label="Annuler la dictée" onClick={r.cancel}><X /></Button></div>;
}
