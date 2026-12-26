"use client";
import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { CheckSquare, PartyPopper, Plus } from "lucide-react";
import { addDays, dateLong } from "@/lib/format";
import { Button } from "../ui/button";
import { EmptyState, PageHeader } from "../ui/misc";
import { Select } from "../ui/field";
import { LinkTabs } from "../ui/tabs";
import { Pager, SearchBox, useQuery } from "../table/data-table";
import { useApp } from "../app-context";
import { useForms } from "../forms";
import { List } from "../records/bits";
import { TaskItem, type TaskRow } from "../records/tasks";
export function TasksView({ rows, total, counts, who, open }: { rows: TaskRow[]; total: number; counts: { t: number; l: number; u: number }; who: string | null; open: TaskRow | null }) {
  const { create, edit } = useForms(); const { today, uid, members } = useApp(); const sp = useSearchParams(); const { set } = useQuery(); const v = sp.get("vue") ?? "aujourdhui"; const seen = useRef<string | null>(null);
  // Un lien « ouvrir » (notification, recherche) affiche directement la tâche, puis se retire de l'adresse.
  useEffect(() => { if (open && seen.current !== open.id) { seen.current = open.id; edit("task", open.id, { ...open, due_time: open.due_time?.slice(0, 5) }); set({ ouvrir: null }); } }, [open, edit, set]);
  const add = <Button variant="primary" onClick={() => create("task", v === "a-venir" ? { due_date: addDays(today, 1) } : {}, { stay: true })}><Plus />Nouvelle tâche</Button>;
  const groups = v === "a-venir" ? rows.reduce((m, t) => { const k = t.due_date ?? "sans"; m.set(k, [...(m.get(k) ?? []), t]); return m; }, new Map<string, TaskRow[]>()) : null; const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const empty = v === "aujourdhui" ? <EmptyState icon={PartyPopper} title={counts.l ? "Rien d’autre pour aujourd’hui" : "Vous êtes à jour"} action={add}>{counts.l ? "Il reste des tâches en retard dans l’onglet voisin." : "Aucune tâche n’est prévue aujourd’hui."}</EmptyState> : v === "en-retard" ? <EmptyState icon={CheckSquare} title="Aucun retard" /> : v === "terminees" ? <EmptyState icon={CheckSquare} title="Aucune tâche terminée" /> : <EmptyState icon={CheckSquare} title="Rien de prévu" action={add}>Planifiez une relance ou un document à récupérer.</EmptyState>;
  return <><PageHeader title="Tâches">{members.length > 1 && <Select aria-label="Tâches de" className="w-48" value={who ?? "tous"} onChange={(e) => set({ qui: e.target.value === uid ? null : e.target.value })} options={[{ value: uid, label: "Mes tâches" }, { value: "tous", label: "Toute l’équipe" }, ...members.filter((m) => m.id !== uid).map((m) => ({ value: m.id, label: m.name }))]} />}{add}</PageHeader>
    <LinkTabs param="vue" tabs={[{ key: "aujourdhui", label: "Aujourd’hui", count: counts.t }, { key: "en-retard", label: "En retard", count: counts.l }, { key: "a-venir", label: "À venir", count: counts.u }, { key: "terminees", label: "Terminées" }]} />
    <SearchBox placeholder="Rechercher une tâche" className="mb-3 md:max-w-72" />
    {!rows.length ? <List>{sp.get("q") ? <EmptyState icon={CheckSquare} title="Aucune tâche ne correspond" /> : empty}</List> : groups ? <div className="space-y-5">{[...groups].map(([d, l]) => <section key={d}><h2 className="mb-2 text-sm font-medium text-muted">{d === "sans" ? "Sans échéance" : d === addDays(today, 1) ? "Demain" : cap(dateLong(d))}</h2><List>{l.map((t) => <TaskItem key={t.id} t={t} />)}</List></section>)}</div> : <List>{rows.map((t) => <TaskItem key={t.id} t={t} />)}</List>}<Pager total={total} /></>;
}
