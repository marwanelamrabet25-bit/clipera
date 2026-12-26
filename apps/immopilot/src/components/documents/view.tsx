"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileCheck2, FileText, Lock } from "lucide-react";
import type { DocumentRow } from "@/lib/queries";
import { DOC_CATEGORY, label, toOptions } from "@/lib/constants";
import { dateMid, fileSize } from "@/lib/format";
import { EmptyState, PageHeader, Panel } from "../ui/misc";
import { LinkTabs } from "../ui/tabs";
import { DataTable, type Column } from "../table/data-table";
import { MemberName } from "../app-context";
import { DocIcon, DocLinks, UploadButton, useDocMenu } from "../records/documents";
export type MissingGroup = { id: string; kind: "mandat" | "transaction"; title: string; items: { category: string; label: string }[] };
const COLS: Column<DocumentRow>[] = [{ key: "nom", label: "Nom", sort: "nom", fixed: true, cell: (d) => <span className="flex min-w-0 items-center gap-3"><DocIcon mime={d.mime_type} /><span className="truncate font-medium text-ink">{d.name}</span>{d.visibility === "restreint" && <Lock className="size-3.5 shrink-0 text-muted" aria-label="Accès restreint" />}</span> }, { key: "categorie", label: "Catégorie", cell: (d) => label(DOC_CATEGORY, d.category) }, { key: "liens", label: "Rattaché à", cell: (d) => <DocLinks d={d} /> }, { key: "date", label: "Ajouté le", sort: "date", cell: (d) => <span className="num">{dateMid(d.created_at)}</span> }, { key: "par", label: "Par", hidden: true, cell: (d) => <MemberName id={d.uploaded_by} /> }, { key: "taille", label: "Taille", sort: "taille", right: true, cell: (d) => fileSize(d.size_bytes) }];
export function DocumentsView({ rows, total, missing, groups }: { rows: DocumentRow[]; total: number; missing: number; groups: MissingGroup[] }) {
  const { menu, open, viewer } = useDocMenu(); const miss = useSearchParams().get("vue") === "manquants";
  return <><PageHeader title="Documents" count={miss ? undefined : total}><UploadButton variant="primary" /></PageHeader><LinkTabs param="vue" tabs={[{ key: "tous", label: "Tous" }, { key: "manquants", label: "Manquants", count: missing }]} />
    {miss ? groups.length ? <div className="grid gap-4 lg:grid-cols-2">{groups.map((g) => <Panel key={g.id} title={<Link href={`/${g.kind === "mandat" ? "mandats" : "transactions"}/${g.id}?onglet=documents`} className="truncate hover:text-brand-ink">{g.title}</Link>}><ul className="divide-y">{g.items.map((i) => <li key={i.category} className="flex items-center justify-between gap-3 px-4 py-2.5"><span>{i.label}</span><UploadButton size="sm" category={i.category} links={g.kind === "mandat" ? { mandate_id: g.id } : { transaction_id: g.id }}>Ajouter</UploadButton></li>)}</ul></Panel>)}</div> : <div className="rounded-lg border bg-surface"><EmptyState icon={FileCheck2} title="Dossiers complets">Tous les documents attendus sont rattachés à vos mandats et transactions en cours.</EmptyState></div>
      : <DataTable id="documents" rows={rows} total={total} columns={COLS} onOpen={(d) => void open(d.id)} search="Nom du document" filters={[{ key: "categorie", label: "Catégorie", options: toOptions(DOC_CATEGORY) }]} menu={menu} card={(d) => <span className="flex items-center gap-3"><DocIcon mime={d.mime_type} /><span className="min-w-0"><span className="block truncate font-medium">{d.name}</span><span className="num block truncate text-sm text-muted">{label(DOC_CATEGORY, d.category)} · {dateMid(d.created_at)}</span></span></span>} empty={<EmptyState icon={FileText} title="Aucun document" action={<UploadButton />}>Vos fichiers sont stockés dans un espace privé et rattachés aux clients, biens, mandats et dossiers.</EmptyState>} />}{viewer}</>;
}
