"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, CalendarDays, CheckSquare, Euro, FileText, Footprints, Handshake, Home, Mail, MessageSquareText, NotebookPen, Phone, ScrollText, UserRound, ArrowLeft, Calculator, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { dateLong, eur, m2, parisDate, relDay, time } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import type { Result } from "@/lib/action";
import { EmptyState } from "../ui/misc";
import { MemberName } from "../app-context";
import { Segmented } from "../ui/tabs";

/** Heure figée au premier affichage : le rendu reste stable. */
export function useNow() { const [now] = useState(() => Date.now()); return now; }
/** Exécute une action serveur : indique l'attente, puis annonce le résultat réel. */
export function useRun() {
  // `refreshing` dure jusqu'à l'arrivée des données à jour : à utiliser quand la page est réinitialisée avec elles.
  const [busy, start] = useTransition(); const [refreshing, refresh] = useTransition(); const router = useRouter();
  const run = (fn: () => Promise<Result>, ok?: string, done?: (r: Result) => void) => start(async () => {
    try { const r = await fn(); if (r.ok) { if (ok || r.message) toast.success(r.message ?? ok); refresh(() => router.refresh()); } else toast.error(r.error); done?.(r); } catch { toast.error("Connexion interrompue : rien n’a été enregistré."); }
  });
  return { busy, refreshing, run };
}

export function RecordHeader({ back, title, media, badges, sub, children }: { back: { href: string; label: string }; title: React.ReactNode; media?: React.ReactNode; badges?: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-5">
      <Link href={back.href} className="mb-2.5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-ink max-md:h-8"><ArrowLeft className="size-3.5" />{back.label}</Link>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3"><div className="flex min-w-0 items-center gap-3.5">{media}<div className="min-w-0"><div className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><h1 className="text-2xl font-semibold text-navy">{title}</h1>{badges}</div>{sub && <p className="mt-0.5 text-ink-2">{sub}</p>}</div></div>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</div>
    </header>
  );
}

export type LogRow = { id: string; kind: string; summary: string; details: unknown; occurred_at: string; actor_id: string | null; contacts?: { id: string; display_name: string | null } | null; properties?: { id: string; title: string | null; type: string; city: string } | null };
const ICON: Record<string, LucideIcon> = { contact: UserRound, bien: Home, prix: Euro, estimation: Calculator, mandat: ScrollText, transaction: Handshake, visite: Footprints, rendez_vous: CalendarDays, compte_rendu: NotebookPen, tache: CheckSquare, document: FileText, echange: Phone, note: MessageSquareText };
const HUMAN = ["echange", "note", "compte_rendu", "visite", "rendez_vous"];
type Det = { texte?: string; positifs?: string[]; negatifs?: string[]; commentaires?: string | null; suite?: string | null };

/** Chronologie : le plus récent d'abord, regroupée par jour. */
export function Timeline({ logs, only, filterable, links, empty = "Les échanges, visites et documents s’inscriront ici au fil du temps.", limit = 30 }: { logs: LogRow[]; only?: "human"; filterable?: boolean; links?: boolean; empty?: string; limit?: number }) {
  const [f, setF] = useState<"tout" | "echanges">("tout"); const [n, setN] = useState(limit);
  const all = logs.filter((l) => (only === "human" || f === "echanges" ? HUMAN.includes(l.kind) : true)); const list = all.slice(0, n);
  const days = Map.groupBy ? Map.groupBy(list, (l) => parisDate(l.occurred_at)) : list.reduce((m, l) => { const k = parisDate(l.occurred_at); m.set(k, [...(m.get(k) ?? []), l]); return m; }, new Map<string, LogRow[]>());
  return (
    <div>
      {filterable && <div className="mb-4"><Segmented label="Filtrer l’historique" value={f} onChange={setF} options={[{ value: "tout", label: "Tout" }, { value: "echanges", label: "Échanges et visites" }]} /></div>}
      {!list.length && <EmptyState icon={MessageSquareText} title="Rien pour l’instant">{empty}</EmptyState>}
      <ol className="space-y-6">{[...days].map(([d, items]) => <li key={d}><p className="mb-2.5 text-sm font-medium text-muted">{(() => { const r = relDay(d); const l = dateLong(d); return /^(aujourd|hier)/.test(r) ? `${r[0].toUpperCase()}${r.slice(1)}` : `${l[0].toUpperCase()}${l.slice(1)}`; })()}</p>
        <ol className="space-y-3.5">{items.map((l) => { const I = l.summary.startsWith("Email") ? Mail : (ICON[l.kind] ?? FileText); const x = (l.details ?? {}) as Det; const human = HUMAN.includes(l.kind); return (
          <li key={l.id} className="flex gap-3"><span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", human ? "bg-brand-wash text-brand-ink" : "bg-sunken text-muted")}><I className="size-3.5" aria-hidden /></span>
            <div className="min-w-0 flex-1 pt-0.5"><p className={human ? "text-ink" : "text-ink-2"}>{l.summary}</p>
              {(x.texte || x.commentaires) && <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{x.texte ?? x.commentaires}</p>}
              {(!!x.positifs?.length || !!x.negatifs?.length) && <p className="mt-1 text-sm text-muted">{!!x.positifs?.length && <>Points forts : {x.positifs.join(", ")}. </>}{!!x.negatifs?.length && <>Freins : {x.negatifs.join(", ")}.</>}</p>}{x.suite && <p className="mt-1 text-sm text-ink-2">Suite prévue : {x.suite}</p>}
              <p className="mt-0.5 text-xs text-muted">{time(l.occurred_at)}{l.actor_id && <> · <MemberName id={l.actor_id} fallback="Ancien collaborateur" /></>}{links && l.contacts && <> · <Link className="hover:text-brand-ink" href={`/clients/${l.contacts.id}`}>{l.contacts.display_name}</Link></>}{links && l.properties && <> · <Link className="hover:text-brand-ink" href={`/biens/${l.properties.id}`}>{propertyFull(l.properties)}</Link></>}</p></div></li>); })}</ol></li>)}</ol>
      {all.length > n && <button type="button" onClick={() => setN(n + 30)} className="mt-5 text-sm font-medium text-brand-ink hover:underline">Afficher la suite</button>}
    </div>
  );
}

type PL = { id: string; title: string | null; type: string; city: string; price?: number | null; surface?: number | null; rooms?: number | null; reference?: string };
export function Thumb({ src, className, alt = "" }: { src?: string | null; className?: string; alt?: string }) {
  // Photos privées : liens signés de courte durée, donc pas d'optimiseur d'images partagé.
  return src ? <img src={src} alt={alt} loading="lazy" className={cn("shrink-0 rounded-md bg-sunken object-cover", className)} /> : <span className={cn("grid shrink-0 place-items-center rounded-md bg-sunken text-[#98a2b3]", className)}><Building2 className="size-[38%] max-h-8 max-w-8" strokeWidth={1.5} aria-hidden /></span>;
}
export function PropertyLine({ p, src, right, href }: { p: PL; src?: string | null; right?: React.ReactNode; href?: string }) {
  return <Link href={href ?? `/biens/${p.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-canvas"><Thumb src={src} className="size-11" /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{propertyFull(p)}</span><span className="num block truncate text-sm text-muted">{[p.price != null && eur(p.price), p.surface && m2(p.surface), p.rooms && `${p.rooms} pièces`].filter(Boolean).join(" · ") || "Informations à compléter"}</span></span>{right}</Link>;
}
export const List = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cn("divide-y overflow-hidden rounded-lg border bg-surface", className)}>{children}</div>;
