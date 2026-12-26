"use client";
import { useSearchParams } from "next/navigation";
import { Footprints, Plus } from "lucide-react";
import type { VisitRow } from "@/lib/queries";
import { Button } from "../ui/button";
import { EmptyState, PageHeader } from "../ui/misc";
import { Select } from "../ui/field";
import { LinkTabs } from "../ui/tabs";
import { Pager, useQuery } from "../table/data-table";
import { useApp } from "../app-context";
import { useForms } from "../forms";
import { List } from "../records/bits";
import { VisitLine } from "../records/appointments";
const EMPTY: Record<string, [string, string]> = { "a-venir": ["Aucune visite prévue", "Planifiez une visite depuis un bien, un client ou ici."], "a-rediger": ["Tous les comptes rendus sont faits", "Une visite passée sans compte rendu apparaîtra ici."], realisees: ["Aucune visite réalisée", "Les comptes rendus enregistrés s’afficheront ici."], annulees: ["Aucune visite annulée", ""] };
export function VisitsView({ rows, total, todo }: { rows: VisitRow[]; total: number; todo: number }) {
  const { create } = useForms(); const { members } = useApp(); const { set } = useQuery(); const sp = useSearchParams(); const v = sp.get("vue") ?? "a-venir"; const add = <Button variant="primary" onClick={() => create("appointment", { type: "visite" }, { stay: true, title: "Nouvelle visite" })}><Plus />Nouvelle visite</Button>;
  return <><PageHeader title="Visites">{members.length > 1 && <Select aria-label="Responsable" className="w-48" placeholder="Toute l’équipe" value={sp.get("responsable") ?? ""} onChange={(e) => set({ responsable: e.target.value || null })} options={members.map((m) => ({ value: m.id, label: m.name }))} />}{add}</PageHeader><LinkTabs param="vue" tabs={[{ key: "a-venir", label: "À venir" }, { key: "a-rediger", label: "Compte rendu à faire", count: todo }, { key: "realisees", label: "Réalisées" }, { key: "annulees", label: "Annulées" }]} />
    <List>{rows.length ? rows.map((r) => <VisitLine key={r.id} v={r} />) : <EmptyState icon={Footprints} title={(EMPTY[v] ?? EMPTY["a-venir"])[0]} action={v === "a-venir" && add}>{(EMPTY[v] ?? EMPTY["a-venir"])[1]}</EmptyState>}</List><Pager total={total} /></>;
}
