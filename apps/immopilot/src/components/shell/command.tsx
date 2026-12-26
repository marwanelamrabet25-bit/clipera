"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Command } from "cmdk";
import { Dialog } from "radix-ui";
import { Building2, CheckSquare, FileText, Footprints, Handshake, Loader2, ScrollText, Search, Sparkles, Users, type LucideIcon } from "lucide-react";
import { globalSearch } from "@/lib/actions/records";
import { useQuickActions, useUi } from "./shell";
import { NAV, NAV_BOTTOM } from "./nav";
import { Kbd } from "../ui/misc";
import { norm, phoneFr } from "@/lib/format";

const CAT: Record<string, [string, LucideIcon]> = { client: ["Clients", Users], bien: ["Biens", Building2], mandat: ["Mandats", ScrollText], visite: ["Visites", Footprints], transaction: ["Transactions", Handshake], tache: ["Tâches", CheckSquare], document: ["Documents", FileText] };
type Hit = Awaited<ReturnType<typeof globalSearch>>[number];
const item = "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 outline-none data-[selected=true]:bg-sunken max-md:py-3";
const group = "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted";

export function CommandPalette({ mode, onClose }: { mode: null | "search" | "actions"; onClose: () => void }) {
  return (
    <Dialog.Root open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy/35 data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content aria-describedby={undefined} className="fixed left-1/2 top-[12vh] z-50 w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg bg-surface shadow-pop outline-none duration-150 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-[0.98] max-md:top-3">
          <Dialog.Title className="sr-only">{mode === "actions" ? "Actions rapides" : "Recherche globale"}</Dialog.Title>{mode && <Body mode={mode} onClose={onClose} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Body({ mode, onClose }: { mode: "search" | "actions"; onClose: () => void }) {
  const [q, setQ] = useState(""); const [res, setRes] = useState<{ q: string; hits: Hit[] }>({ q: "", hits: [] }); const [failed, setFailed] = useState(false);
  const router = useRouter(); const actions = useQuickActions(); const { openAssistant } = useUi(); const seq = useRef(0); const term = q.trim();
  const active = mode === "search" && term.length >= 2; const busy = active && res.q !== term && !failed;
  useEffect(() => { if (!active) return; const n = ++seq.current; const t = setTimeout(() => globalSearch(term).then((hits) => { if (n === seq.current) { setRes({ q: term, hits }); setFailed(false); } }).catch(() => n === seq.current && setFailed(true)), 140); return () => clearTimeout(t); }, [term, active]);
  const go = (href: string) => { onClose(); router.push(href); }; const f = (l: string) => !term || norm(l).includes(norm(term));
  const hits = active ? res.hits : []; const [sel, setSel] = useState(""); const first = active && !busy ? (Object.keys(CAT).map((k) => hits.find((h) => h.category === k)).find(Boolean)?.id ?? "") : ""; const [seen, setSeen] = useState(""); if (first && seen !== first + term) { setSeen(first + term); setSel(first); }
  const pages = [...NAV.flatMap((g) => g.items), ...NAV_BOTTOM].filter((p) => f(p.label)); const acts = actions.filter((a) => f(a.label));
  return (
    <Command shouldFilter={false} label="Recherche" value={sel} onValueChange={setSel}>
      <div className="flex items-center gap-3 border-b px-4">{busy ? <Loader2 className="size-4 animate-spin text-muted" /> : <Search className="size-4 text-muted" />}<Command.Input autoFocus value={q} onValueChange={setQ} placeholder={mode === "actions" ? "Que voulez-vous créer ?" : "Rechercher un client, un bien, une tâche, un document…"} className="h-12 flex-1 bg-transparent text-lg outline-none" /><Kbd>Échap</Kbd></div>
      <Command.List className="scroll-soft max-h-[min(60vh,440px)] overflow-y-auto p-1.5">
        {Object.entries(CAT).map(([k, [lbl, Icon]]) => { const h = hits.filter((x) => x.category === k); return !!h.length && <Command.Group key={k} heading={lbl} className={group}>{h.map((x) => <Command.Item key={x.id} value={x.id} onSelect={() => go(x.link)} className={item}><Icon className="size-4 shrink-0 text-muted" aria-hidden /><span className="min-w-0 flex-1"><span className="block truncate">{x.title}</span>{x.subtitle && <span className="num block truncate text-xs text-muted">{x.subtitle.replace(/\+33\d{9}/, (n) => phoneFr(n) ?? n)}</span>}</span></Command.Item>)}</Command.Group>; })}
        {!!acts.length && <Command.Group heading="Actions" className={group}>{acts.map((a) => { const I = a.icon!; return <Command.Item key={a.label} value={a.label} onSelect={() => { onClose(); if (a.href) router.push(a.href); else setTimeout(() => a.onSelect?.(), 0); }} className={item}><I className="size-4 text-muted" aria-hidden />{a.label}</Command.Item>; })}</Command.Group>}
        {mode === "search" && !!pages.length && !hits.length && <Command.Group heading="Aller à" className={group}>{pages.map((p) => <Command.Item key={p.href} value={p.href} onSelect={() => go(p.href)} className={item}><p.icon className="size-4 text-muted" aria-hidden />{p.label}</Command.Item>)}</Command.Group>}
        {active && !busy && !hits.length && <p className="px-3 py-4 text-center text-sm text-muted">{failed ? "La recherche n’a pas abouti. Vérifiez votre connexion." : `Aucune fiche ne correspond à « ${term} ».`}</p>}
        {term.length > 3 && <Command.Group className="mt-1 border-t pt-1"><Command.Item value="assistant" onSelect={() => { onClose(); openAssistant(term); }} className={item}><Sparkles className="size-4 text-brand" aria-hidden /><span className="truncate">Demander à l’assistant : « {term} »</span></Command.Item></Command.Group>}
      </Command.List>
    </Command>
  );
}
