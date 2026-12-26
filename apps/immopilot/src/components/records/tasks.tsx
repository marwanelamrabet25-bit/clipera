"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, CheckSquare, Clock, MoreHorizontal, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { addDays, daysBetween, mondayOf, relDay } from "@/lib/format";
import { PRIORITY, PRIORITY_TONE, label } from "@/lib/constants";
import { propertyFull } from "@/lib/names";
import { deleteRecord, postponeTask, setTasksStatus } from "@/lib/actions/records";
import { Badge, EmptyState } from "../ui/misc";
import { Button } from "../ui/button";
import { Menu, useConfirm } from "../ui/overlay";
import { useForms } from "../forms";
import { MemberName, useApp } from "../app-context";
import { List, useRun } from "./bits";

export type TaskRow = { id: string; title: string; description: string | null; kind: string; priority: string; status: string; due_date: string | null; due_time: string | null; assigned_to: string | null; contact_id: string | null; property_id: string | null; transaction_id: string | null; mandate_id: string | null; completed_at: string | null; contacts?: { id: string; display_name: string | null } | null; properties?: { id: string; title: string | null; type: string; city: string } | null; transactions?: { id: string; title: string } | null };

export function TaskItem({ t, context = true, highlight }: { t: TaskRow; context?: boolean; highlight?: boolean }) {
  const { today, uid } = useApp(); const { edit } = useForms(); const confirm = useConfirm(); const { run } = useRun(); const [done, setDone] = useState<boolean | null>(null);
  const isDone = done ?? t.status === "terminee"; const late = !isDone && t.due_date != null && t.due_date < today;
  const open = () => edit("task", t.id, { ...t, due_time: t.due_time?.slice(0, 5) });
  const toggle = () => { const next = !isDone; setDone(next); run(() => setTasksStatus([t.id], next ? "terminee" : "a_faire"), undefined, (r) => { if (!r.ok) setDone(null); else { if (next) toast.success("Tâche terminée", { action: { label: "Annuler", onClick: () => { setDone(false); run(() => setTasksStatus([t.id], "a_faire")); } } }); } }); };
  const later = (d: string) => run(() => postponeTask(t.id, d), `Reportée : ${relDay(d, today)}`);
  return (
    <div className={cn("group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-canvas", highlight && "bg-brand-wash/60")}>
      <button type="button" role="checkbox" aria-checked={isDone} aria-label={isDone ? `Rouvrir : ${t.title}` : `Terminer : ${t.title}`} onClick={toggle} className={cn("relative mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors before:absolute before:-inset-3", isDone ? "border-ok bg-ok text-white" : "border-[#b4bccb] hover:border-brand hover:bg-brand-wash")}><Check className={cn("size-3 transition-opacity", isDone ? "opacity-100" : "opacity-0 group-hover:opacity-40")} strokeWidth={3} /></button>
      <div className="min-w-0 flex-1"><button type="button" onClick={open} className={cn("text-left hover:text-brand-ink", isDone && "text-muted line-through")}>{t.title}</button>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">{t.due_date && <span className={cn("num", late && "font-medium text-bad")}>{late ? `En retard, ${relDay(t.due_date, today)}` : (() => { const r = relDay(t.due_date, today); return r[0].toUpperCase() + r.slice(1); })()}{t.due_time && ` à ${t.due_time.slice(0, 5).replace(":", " h ")}`}</span>}
          {context && t.contacts && <span>· <Link href={`/clients/${t.contacts.id}`} className="hover:text-brand-ink">{t.contacts.display_name}</Link></span>}{context && t.properties && <span>· <Link href={`/biens/${t.properties.id}`} className="hover:text-brand-ink">{propertyFull(t.properties)}</Link></span>}{context && t.transactions && <span>· <Link href={`/transactions/${t.transactions.id}`} className="hover:text-brand-ink">{t.transactions.title}</Link></span>}{t.assigned_to !== uid && <span>· <MemberName id={t.assigned_to} /></span>}</p></div>
      {!isDone && (t.priority === "urgente" || t.priority === "haute") && <Badge tone={PRIORITY_TONE[t.priority]}>{label(PRIORITY, t.priority)}</Badge>}
      <Menu trigger={<Button variant="ghost" size="iconSm" aria-label="Actions" className="-my-1 opacity-60 group-hover:opacity-100"><MoreHorizontal /></Button>} items={[{ label: "Modifier", icon: Pencil, onSelect: open }, isDone ? { label: "Rouvrir", icon: RotateCcw, onSelect: toggle } : null, ...(!isDone ? ["sep" as const, { heading: "Reporter" }, { label: "À demain", icon: Clock, onSelect: () => later(addDays(today, 1)) }, { label: "À lundi prochain", icon: Clock, onSelect: () => later(addDays(mondayOf(today), 7)) }, { label: "D’une semaine", icon: Clock, onSelect: () => later(addDays(t.due_date && t.due_date > today ? t.due_date : today, 7)) }] : []), "sep", { label: "Supprimer", icon: Trash2, danger: true, onSelect: async () => { if (await confirm({ title: "Supprimer cette tâche ?", body: t.title, confirm: "Supprimer", danger: true })) run(() => deleteRecord("tasks", t.id), "Tâche supprimée"); } }]} />
    </div>
  );
}
export function TaskPanel({ tasks, defaults, context = false }: { tasks: TaskRow[]; defaults: Record<string, unknown>; context?: boolean }) {
  const { create } = useForms(); const { today } = useApp(); const todo = tasks.filter((t) => t.status === "a_faire").sort((a, b) => daysBetween(b.due_date ?? "2999-01-01", a.due_date ?? "2999-01-01")); const done = tasks.filter((t) => t.status === "terminee"); const add = <Button onClick={() => create("task", { due_date: today, ...defaults }, { stay: true })}><Plus />Ajouter une tâche</Button>;
  if (!tasks.length) return <List><EmptyState icon={CheckSquare} title="Aucune tâche" action={add}>Notez la prochaine action pour ne rien laisser en suspens.</EmptyState></List>;
  return <div className="space-y-5"><div className="flex justify-end">{add}</div>{!!todo.length && <List>{todo.map((t) => <TaskItem key={t.id} t={t} context={context} />)}</List>}{!!done.length && <div><p className="mb-2 text-sm font-medium text-muted">Terminées</p><List>{done.map((t) => <TaskItem key={t.id} t={t} context={context} />)}</List></div>}</div>;
}
