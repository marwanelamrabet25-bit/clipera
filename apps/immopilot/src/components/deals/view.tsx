"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCorners, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { Handshake, KanbanSquare, List as ListIcon, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { TransactionRow } from "@/lib/queries";
import { dateMid, daysBetween, eur, parisDate, relDay } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { moveTransaction } from "@/lib/actions/records";
import { Badge, EmptyState, PageHeader } from "../ui/misc";
import { Button } from "../ui/button";
import { Menu, useConfirm } from "../ui/overlay";
import { Segmented } from "../ui/tabs";
import { DataTable, SearchBox, useQuery, type Column } from "../table/data-table";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";

type T = TransactionRow; type Next = Record<string, { title: string; due: string | null }>;
const party = (t: T, r: string) => t.transaction_parties.find((p) => p.role === r)?.contacts?.display_name;
const none = <span className="text-muted">—</span>;
const COLS: Column<T>[] = [
  { key: "nom", label: "Dossier", sort: "nom", fixed: true, cell: (t) => <span className="min-w-0"><span className="block truncate font-medium text-ink">{t.title}</span><span className="block truncate text-xs text-muted">{propertyFull(t.properties)}</span></span> },
  { key: "etape", label: "Étape", sort: "etape", cell: (t) => <Badge tone={t.status === "gagne" ? "ok" : t.status === "perdu" ? "neutral" : "brand"}>{t.pipeline_stages?.label}</Badge> }, { key: "vendeur", label: "Vendeur", cell: (t) => party(t, "vendeur") ?? none }, { key: "acquereur", label: "Acquéreur", cell: (t) => party(t, "acquereur") ?? none },
  { key: "prix", label: "Prix", sort: "prix", right: true, cell: (t) => (t.price != null ? eur(t.price) : none) }, { key: "honoraires", label: "Honoraires", sort: "honoraires", right: true, cell: (t) => (t.fee_amount != null ? eur(t.fee_amount) : none) }, { key: "acte", label: "Acte", sort: "acte", cell: (t) => (t.deed_date ? dateMid(t.deed_date) : none) }, { key: "responsable", label: "Responsable", cell: (t) => <MemberName id={t.assigned_to} /> },
];

export function DealsView({ rows, total, next, list }: { rows: T[]; total: number; next: Next; list?: boolean }) {
  const { create } = useForms(); const { stages, members, caps } = useApp(); const { set } = useQuery(); const sp = useSearchParams(); const add = caps.metier && <Button variant="primary" onClick={() => create("transaction")}><Plus />Nouveau dossier</Button>;
  const toggle = <Segmented label="Présentation" value={list ? "liste" : "pipeline"} onChange={(v) => set({ vue: v === "liste" ? "liste" : null, etape: null, statut: null, tri: null })} options={[{ value: "pipeline", label: <KanbanSquare />, title: "Pipeline" }, { value: "liste", label: <ListIcon />, title: "Tableau" }]} />;
  const empty = <EmptyState icon={Handshake} title="Aucun dossier de vente" action={add}>Ouvrez un dossier dès qu’une vente se dessine : parties, prix, dates et documents y sont réunis.</EmptyState>;
  const open = rows.filter((t) => t.status === "ouvert"); const fees = open.reduce((n, t) => n + (t.fee_amount ?? 0), 0);
  return (
    <><PageHeader title="Transactions" count={list ? total : open.length} description={!list && fees > 0 ? `${eur(fees)} d’honoraires dans les dossiers ouverts` : undefined}>{add}</PageHeader>
      {list ? <DataTable id="transactions" rows={rows} total={total} columns={COLS} href={(t) => `/transactions/${t.id}`} search="Nom du dossier" exportable="transactions" toolbar={toggle} empty={empty} filters={[{ key: "etape", label: "Étape", options: stages.map((s) => ({ value: s.id, label: s.label })) }, ...(members.length > 1 ? [{ key: "responsable", label: "Responsable", options: members.map((m) => ({ value: m.id, label: m.name })) }] : [])]} card={(t) => <span className="block"><span className="flex items-center justify-between gap-2"><span className="truncate font-medium">{t.title}</span><Badge tone={t.status === "gagne" ? "ok" : t.status === "perdu" ? "neutral" : "brand"}>{t.pipeline_stages?.label}</Badge></span><span className="num block truncate text-sm text-muted">{[t.price != null && eur(t.price), party(t, "acquereur")].filter(Boolean).join(" · ")}</span></span>} menu={(t) => [{ label: "Ouvrir le dossier", icon: Pencil, href: `/transactions/${t.id}` }]} />
        : <><div className="mb-3 flex items-center gap-2"><SearchBox placeholder="Nom du dossier" className="flex-1 md:max-w-72" /><span className="ml-auto">{toggle}</span></div>{rows.length ? <Board rows={rows} next={next} /> : <div className="rounded-lg border bg-surface">{sp.get("q") ? <EmptyState icon={Handshake} title="Aucun dossier ne porte ce nom" /> : empty}</div>}</>}</>
  );
}

function Board({ rows, next }: { rows: T[]; next: Next }) {
  const { stages, caps } = useApp(); const router = useRouter(); const confirm = useConfirm(); const [at, setAt] = useState<Record<string, { to: string; from: string }>>({}); const [drag, setDrag] = useState<T | null>(null); const [tab, setTab] = useState(stages.find((s) => rows.some((r) => r.stage_id === s.id))?.id ?? stages[0]?.id);
  const box = useRef<HTMLDivElement>(null); useEffect(() => { const b = box.current, f = b?.querySelector<HTMLElement>("section:not([data-n=\"0\"])"); if (b && f && f.offsetLeft + f.offsetWidth > b.clientWidth) b.scrollLeft = f.offsetLeft - b.offsetLeft - 24; }, []);
  const stageOf = (t: T) => (at[t.id]?.from === t.stage_id ? at[t.id].to : t.stage_id); const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }), useSensor(KeyboardSensor));
  const move = async (t: T, to: string) => {
    if (to === stageOf(t)) return; const s = stages.find((x) => x.id === to)!; if (s.kind !== "ouvert" && !(await confirm({ title: `Passer « ${t.title} » à « ${s.label} » ?`, body: s.kind === "gagne" ? "Le dossier sera compté dans les ventes conclues à la date de l’acte, ou à aujourd’hui si l’acte n’est pas encore passé." : "Le dossier quitte le pipeline actif. Vous pourrez le rouvrir.", confirm: "Confirmer" }))) return;
    setAt((x) => ({ ...x, [t.id]: { to, from: t.stage_id } })); const r = await moveTransaction(t.id, to).catch(() => ({ ok: false as const, error: "Connexion interrompue : le dossier n’a pas bougé." }));
    if (r.ok) { toast.success(`Dossier passé à « ${s.label} »`); router.refresh(); } else { setAt((x) => { const n = { ...x }; delete n[t.id]; return n; }); toast.error(r.error); }
  };
  return (
    <DndContext id="pipeline" sensors={sensors} collisionDetection={(a) => { const over = pointerWithin(a); return over.length ? over : closestCorners(a); }} onDragStart={(e) => setDrag(rows.find((r) => r.id === e.active.id) ?? null)} onDragCancel={() => setDrag(null)} onDragEnd={(e) => { const t = drag; setDrag(null); if (t && e.over) void move(t, String(e.over.id)); }}>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 md:hidden">{stages.map((s) => { const n = rows.filter((r) => stageOf(r) === s.id).length; return <button key={s.id} type="button" aria-pressed={tab === s.id} onClick={() => setTab(s.id)} className={cn("h-10 shrink-0 rounded-md border px-3 text-sm", tab === s.id ? "border-brand bg-brand-wash font-medium text-brand-ink" : "bg-surface text-ink-2")}>{s.label}{n > 0 && <span className="num ml-1.5 text-muted">{n}</span>}</button>; })}</div>
      <div ref={box} className="scroll-soft -mx-6 flex gap-3 overflow-x-auto px-6 pb-4 max-md:-mx-4 max-md:px-4 lg:-mx-8 lg:px-8">{stages.map((s) => <Col key={s.id} s={s} show={tab === s.id} items={rows.filter((r) => stageOf(r) === s.id)} next={next} move={caps.metier ? move : undefined} />)}</div>
      <DragOverlay dropAnimation={null}>{drag && <Card t={drag} n={next[drag.id]} lifted />}</DragOverlay>
    </DndContext>
  );
}
function Col({ s, items, next, move, show }: { s: { id: string; label: string; kind: string }; items: T[]; next: Next; move?: (t: T, to: string) => void; show: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: s.id }); const sum = items.reduce((n, t) => n + (t.price ?? 0), 0);
  return <section ref={setNodeRef} aria-label={s.label} data-n={items.length} className={cn("flex shrink-0 flex-col rounded-lg bg-sunken/70 p-2 transition-[width,background-color] max-md:w-full md:min-h-[calc(100dvh-250px)]", items.length || isOver ? "w-68" : "w-40", isOver && "bg-brand-wash", !show && "max-md:hidden")}><header className="flex items-center justify-between gap-2 px-1.5 pb-2 pt-1"><h2 className="flex items-center gap-1.5 truncate text-sm font-medium">{s.kind !== "ouvert" && <span className={cn("size-2 rounded-full", s.kind === "gagne" ? "bg-[#17b26a]" : "bg-[#98a2b3]")} />}{s.label}{!!items.length && <span className="num font-normal text-muted">{items.length}</span>}</h2>{sum > 0 && <span className="num text-xs text-muted">{eur(sum)}</span>}</header><div className="flex-1 space-y-2">{items.map((t) => <Drag key={t.id} t={t} n={next[t.id]} move={move} />)}{!items.length && <p className="px-2 py-6 text-center text-sm text-[#98a2b3]">Aucun dossier</p>}</div></section>;
}
function Drag({ t, n, move }: { t: T; n?: Next[string]; move?: (t: T, to: string) => void }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: t.id, disabled: !move }); return <div ref={setNodeRef} {...listeners} {...attributes} role="group" aria-roledescription="dossier déplaçable" className={cn("touch-manipulation outline-none", isDragging && "opacity-30")}><Card t={t} n={n} move={move} /></div>;
}
function Card({ t, n, move, lifted }: { t: T; n?: Next[string]; move?: (t: T, to: string) => void; lifted?: boolean }) {
  const { stages, today } = useApp(); const days = daysBetween(parisDate(t.stage_changed_at), today); const who = party(t, "acquereur") ?? party(t, "vendeur");
  return <article className={cn("group rounded-md border bg-surface p-3", lifted ? "rotate-1 cursor-grabbing shadow-pop" : "cursor-grab transition-[border-color] hover:border-line-2")}><div className="flex items-start gap-1"><Link href={`/transactions/${t.id}`} draggable={false} className="min-w-0 flex-1 font-medium leading-5 hover:text-brand-ink">{t.title}</Link>{move && <span onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}><Menu trigger={<Button variant="ghost" size="iconSm" aria-label="Déplacer vers" className="-mr-1.5 -mt-1.5 opacity-50 group-hover:opacity-100"><MoreHorizontal /></Button>} items={[{ heading: "Déplacer vers" }, ...stages.map((s) => ({ label: s.label, disabled: s.id === t.stage_id, onSelect: () => move(t, s.id) }))]} /></span>}</div>
    {t.price != null && <p className="num mt-0.5 font-semibold text-navy">{eur(t.price)}</p>}{who && <p className="mt-0.5 truncate text-sm text-muted">{who}</p>}
    {t.status === "ouvert" && <p className={cn("mt-2 truncate border-t pt-2 text-sm", n ? (n.due && n.due < today ? "text-bad" : "text-ink-2") : "text-warn")}>{n ? `${n.title}${n.due ? `, ${relDay(n.due, today)}` : ""}` : "Aucune prochaine action"}</p>}{t.status === "ouvert" && days > 20 && <p className="mt-1 text-xs text-muted">À cette étape depuis {days} jours</p>}</article>;
}
