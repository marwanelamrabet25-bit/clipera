"use client";
import Link from "next/link";
import { Archive, ArchiveRestore, Footprints, Home, LayoutGrid, List as ListIcon, Megaphone, Pencil, Plus } from "lucide-react";
import type { PropertyRow } from "@/lib/queries";
import { CATEGORY_TONE, PROPERTY_TYPE, STATUS_CATEGORY, label, toOptions } from "@/lib/constants";
import { dateMid, eur, m2 } from "@/lib/format";
import { propertyName } from "@/lib/names";
import { archiveProperties, setPropertyStatus } from "@/lib/actions/records";
import { Badge, DpeBadge, EmptyState, PageHeader } from "../ui/misc";
import { Button } from "../ui/button";
import { Menu, useConfirm } from "../ui/overlay";
import { Segmented } from "../ui/tabs";
import { DataTable, useQuery, type Column } from "../table/data-table";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";
import { Thumb, useRun } from "../records/bits";

const none = <span className="text-muted">—</span>;
export const PropertyStatus = ({ s }: { s: { label: string; category: string } | null }) => (s ? <Badge tone={CATEGORY_TONE[s.category]}>{s.label}</Badge> : null);

export function PropertiesView({ rows, total, photos, cards }: { rows: PropertyRow[]; total: number; photos: Record<string, string>; cards: boolean }) {
  const { create } = useForms(); const { statuses, members, caps } = useApp(); const { run } = useRun(); const confirm = useConfirm(); const { set } = useQuery(); const src = (p: PropertyRow) => photos[p.property_photos[0]?.storage_path];
  const cols: Column<PropertyRow>[] = [
    { key: "bien", label: "Bien", fixed: true, cell: (p) => <span className="flex items-center gap-3"><Thumb src={src(p)} className="h-10 w-13" /><span className="min-w-0"><span className="block truncate font-medium text-ink">{propertyName(p)}</span><span className="num block truncate text-xs text-muted">{p.reference} · {label(PROPERTY_TYPE, p.type)}</span></span></span> },
    { key: "ville", label: "Ville", sort: "ville", cell: (p) => <span className="block max-w-36 truncate" title={p.city}>{p.city}</span> }, { key: "statut", label: "Statut", cell: (p) => <PropertyStatus s={p.property_statuses} /> },
    { key: "prix", label: "Prix", sort: "prix", right: true, cell: (p) => (p.price == null ? none : <span className="font-medium">{eur(p.price)}</span>) }, { key: "surface", label: "Surface", sort: "surface", right: true, cell: (p) => (p.surface == null ? none : m2(p.surface)) }, { key: "pieces", label: "Pièces", right: true, cell: (p) => p.rooms ?? none },
    { key: "dpe", label: "DPE", hidden: true, cell: (p) => (p.dpe ? <DpeBadge value={p.dpe} /> : none) }, { key: "proprietaire", label: "Propriétaire", cell: (p) => (p.owner ? <Link href={`/clients/${p.owner.id}`} className="block truncate hover:text-brand-ink">{p.owner.display_name}</Link> : none) },
    { key: "vente", label: "En vente depuis", sort: "vente", hidden: true, cell: (p) => (p.listed_at ? dateMid(p.listed_at) : none) }, { key: "responsable", label: "Responsable", cell: (p) => <span className="whitespace-nowrap text-ink-2"><MemberName id={p.assigned_to} /></span> },
  ];
  const archive = async (ids: string[], v: boolean, done?: () => void) => { if (!v || (await confirm({ title: ids.length > 1 ? `Archiver ${ids.length} biens ?` : "Archiver ce bien ?", body: "Le bien quitte les listes, les alertes et les rapprochements. Tout son historique est conservé.", confirm: "Archiver" }))) run(() => archiveProperties(ids, v), v ? "Archivé" : "Bien réactivé", done); };
  const add = caps.metier && <Button variant="primary" onClick={() => create("property")}><Plus />Nouveau bien</Button>;
  return (
    <><PageHeader title="Biens" count={total}>{add}</PageHeader>
      <DataTable id="biens" rows={rows} total={total} columns={cols} href={(p) => `/biens/${p.id}`} search="Ville, adresse, référence" exportable="biens"
        toolbar={<span className="max-md:hidden"><Segmented label="Présentation" value={cards ? "cartes" : "liste"} onChange={(v) => set({ vue: v === "cartes" ? v : null })} options={[{ value: "liste", label: <ListIcon />, title: "Tableau" }, { value: "cartes", label: <LayoutGrid />, title: "Cartes" }]} /></span>}
        filters={[{ key: "categorie", label: "Situation", options: toOptions(STATUS_CATEGORY) }, { key: "statut", label: "Statut", options: statuses.map((s) => ({ value: s.id, label: s.label })) }, { key: "type", label: "Type", options: toOptions(PROPERTY_TYPE) }, { key: "prix", label: "Prix", single: true, options: [{ value: "0-150000", label: "Jusqu’à 150 000 €" }, { value: "150000-250000", label: "150 à 250 000 €" }, { value: "250000-400000", label: "250 à 400 000 €" }, { value: "400000-0", label: "Plus de 400 000 €" }] }, { key: "surface", label: "Surface", single: true, options: ["50", "80", "100", "150"].map((v) => ({ value: v, label: `${v} m² et plus` })) }, ...(members.length > 1 ? [{ key: "responsable", label: "Responsable", options: members.map((m) => ({ value: m.id, label: m.name })) }] : []), { key: "archives", label: "Archives", single: true, options: [{ value: "1", label: "Biens archivés" }] }]}
        empty={<EmptyState icon={Home} title="Votre portefeuille est vide" action={add}>Le type, la ville et le prix suffisent pour créer une fiche. Vous compléterez ensuite.</EmptyState>}
        card={(p) => <span className="flex items-center gap-3"><Thumb src={src(p)} className="h-16 w-20" /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{propertyName(p)}</span><span className="num block text-ink">{p.price != null ? eur(p.price) : "Prix à définir"}</span><span className="num flex items-center gap-1.5 truncate text-sm text-muted">{p.property_statuses?.label}{p.surface && ` · ${m2(p.surface)}`}{p.rooms && ` · ${p.rooms} p.`}</span></span></span>}
        body={cards && rows.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{rows.map((p) => <Link key={p.id} href={`/biens/${p.id}`} className="group overflow-hidden rounded-lg border bg-surface transition-[border-color,box-shadow] duration-200 hover:border-line-2 hover:shadow-[0_8px_24px_-12px_rgb(16_24_40/0.18)]"><div className="relative"><Thumb src={src(p)} className="aspect-[3/2] w-full rounded-none" /><span className="absolute left-3 top-3"><PropertyStatus s={p.property_statuses} /></span></div><div className="p-4"><p className="num text-lg font-semibold text-navy">{p.price != null ? eur(p.price) : "Prix à définir"}</p><p className="mt-0.5 truncate font-medium">{propertyName(p)}</p><p className="num mt-0.5 truncate text-sm text-muted">{[p.city, p.surface && m2(p.surface), p.rooms && `${p.rooms} pièces`, p.dpe && `DPE ${p.dpe}`].filter(Boolean).join(" · ")}</p></div></Link>)}</div> : undefined}
        menu={(p) => [{ label: "Ouvrir la fiche", icon: Pencil, href: `/biens/${p.id}` }, { label: "Planifier une visite", icon: Footprints, onSelect: () => create("appointment", { type: "visite", property_id: p.id }, { stay: true, title: "Nouvelle visite" }) }, { label: "Préparer une annonce", icon: Megaphone, href: `/marketing?bien=${p.id}` }, ...(caps.metier ? ["sep" as const, p.archived_at ? { label: "Réactiver", icon: ArchiveRestore, onSelect: () => archive([p.id], false) } : { label: "Archiver", icon: Archive, onSelect: () => archive([p.id], true) }] : [])]}
        bulk={caps.metier ? (ids, clear) => <><Menu align="start" items={statuses.map((s) => ({ label: s.label, onSelect: () => run(() => setPropertyStatus(ids, s.id), `Statut : ${s.label}`, clear) }))} trigger={<Button variant="ghost" size="sm">Changer le statut</Button>} /><Button variant="ghost" size="sm" onClick={() => archive(ids, true, clear)}><Archive />Archiver</Button></> : undefined} /></>
  );
}
