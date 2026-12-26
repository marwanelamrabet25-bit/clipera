"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Maximize2, SquarePen, X } from "lucide-react";
import { Button } from "../ui/button";
import { Tip } from "../ui/overlay";
import { Chat, useChat } from "./chat";
const IDEA: [RegExp, string][] = [[/^\/clients\/./, "Résume-moi ce client et ce qu’il attend"], [/^\/biens\/./, "Quels acheteurs correspondent à ce bien ?"], [/^\/transactions\/./, "Résume ce dossier et ce qui le bloque"], [/^\/visites\/./, "Prépare-moi cette visite"]];
/** Panneau latéral : la page reste visible et utilisable. Plein écran sur téléphone. */
export function AssistantPanel({ state, onClose }: { state: { open: boolean; prompt?: string; voice?: boolean; n: number }; onClose: () => void }) {
  const chat = useChat(); const path = usePathname(); const seen = useRef(0); const { send } = chat; const { open, prompt, n } = state;
  useEffect(() => { if (open && prompt && seen.current !== n) { seen.current = n; void send(prompt); } }, [open, prompt, n, send]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[role=dialog][data-state=open],[role=alertdialog]")) onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open, onClose]);
  if (!open) return null;
  return <aside aria-label="Assistant IMMOPILOT" className="fixed inset-y-0 right-0 z-40 flex w-[440px] max-w-full flex-col border-l bg-surface shadow-pop duration-200 animate-in slide-in-from-right-6 fade-in max-md:inset-0 max-md:w-full max-md:border-0"><header className="flex h-14 shrink-0 items-center gap-1 border-b pl-4 pr-2"><h2 className="flex-1 font-semibold text-navy">Assistant</h2>{!!chat.msgs.length && <Tip label="Nouvelle conversation"><Button variant="ghost" size="icon" aria-label="Nouvelle conversation" onClick={() => chat.reset()}><SquarePen /></Button></Tip>}<Tip label="Ouvrir en grand"><Button variant="ghost" size="icon" asChild className="max-md:hidden"><Link href={chat.conv ? `/assistant?c=${chat.conv}` : "/assistant"} aria-label="Ouvrir en grand" onClick={onClose}><Maximize2 /></Link></Button></Tip><Button variant="ghost" size="icon" aria-label="Fermer l’assistant" onClick={onClose}><X /></Button></header><Chat chat={chat} autoVoice={state.voice ? n : 0} context={IDEA.find(([r]) => r.test(path))?.[1]} /></aside>;
}
