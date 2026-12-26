"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { History, MessageSquareText, SquarePen, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ago } from "@/lib/format";
import { deleteConversation, loadConversation } from "@/lib/actions/ai";
import type { Msg } from "@/lib/ai/types";
import { Button } from "../ui/button";
import { Sheet, useConfirm } from "../ui/overlay";
import { useRun } from "../records/bits";
import { Chat, useChat } from "./chat";
type Conv = { id: string; title: string; updated_at: string };
export function AssistantView({ list, initial, current }: { list: Conv[]; initial: Msg[]; current: string | null }) {
  const router = useRouter(); const chat = useChat(initial, current); const [hist, setHist] = useState(false); const confirm = useConfirm(); const { run } = useRun();
  const open = async (id: string | null) => { setHist(false); if (chat.busy) chat.stop(); chat.reset(id ? await loadConversation(id) : [], id); router.refresh(); };
  // L'adresse suit la conversation sans passer par Next : modifiée par lui pendant un rafraîchissement, elle fait recharger toute la page et l'échange affiché disparaît.
  const ready = useRef(false); useEffect(() => {
    if (location.pathname !== "/assistant") return; const at = new URLSearchParams(location.search).get("c");
    if (!ready.current) { ready.current = true; if (at && !chat.conv) { void loadConversation(at).then((m) => m.length && chat.reset(m, at)); return; } } // retour arrière du navigateur : conversation de l'adresse
    if (at !== chat.conv) globalThis.History.prototype.replaceState.call(history, history.state, "", chat.conv ? `/assistant?c=${chat.conv}` : "/assistant");
  });
  const remove = async (c: Conv) => { if (await confirm({ title: "Supprimer cette conversation ?", body: "Les actions déjà enregistrées ne changent pas.", confirm: "Supprimer", danger: true })) run(() => deleteConversation(c.id), "Conversation supprimée", (r) => { if (r.ok && chat.conv === c.id) void open(null); }); };
  const items = list.length ? <ul className="space-y-0.5">{list.map((c) => <li key={c.id} className={cn("group flex items-center rounded-md", chat.conv === c.id ? "bg-brand-wash" : "hover:bg-sunken")}><button type="button" onClick={() => open(c.id)} className="min-w-0 flex-1 px-3 py-2 text-left"><span className={cn("block truncate", chat.conv === c.id && "font-medium text-brand-ink")}>{c.title}</span><span className="block text-xs text-muted" suppressHydrationWarning>{ago(c.updated_at)}</span></button><Button variant="ghost" size="iconSm" aria-label={`Supprimer « ${c.title} »`} className="mr-1 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-60" onClick={() => remove(c)}><Trash2 /></Button></li>)}</ul> : <p className="flex items-center gap-2 px-3 py-2 text-sm text-muted"><MessageSquareText className="size-4" />Aucune conversation</p>;
  return (
    <div className="flex h-[calc(100dvh-56px)] max-md:h-[calc(100dvh-112px-env(safe-area-inset-bottom))] md:-mx-6">
      <aside className="flex w-64 shrink-0 flex-col border-r max-lg:hidden"><div className="p-3"><Button className="w-full" onClick={() => open(null)}><SquarePen />Nouvelle conversation</Button></div><div className="scroll-soft flex-1 overflow-y-auto px-3 pb-3">{items}</div></aside>
      <div className="flex min-w-0 flex-1 flex-col bg-surface"><div className="flex items-center justify-between border-b px-4 py-2 lg:hidden"><h1 className="font-semibold text-navy">IMMOPILOT AI</h1><span className="flex gap-1"><Button variant="ghost" size="icon" aria-label="Conversations" onClick={() => setHist(true)}><History /></Button><Button variant="ghost" size="icon" aria-label="Nouvelle conversation" onClick={() => open(null)}><SquarePen /></Button></span></div><Chat chat={chat} wide /></div>
      <Sheet open={hist} onOpenChange={setHist} title="Conversations">{items}</Sheet></div>
  );
}
