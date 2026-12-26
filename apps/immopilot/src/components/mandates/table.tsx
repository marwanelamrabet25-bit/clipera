"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, FileSignature, Pencil, Plus, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MandateRow } from "@/lib/queries";
import type { Tone } from "@/lib/constants";
import { MANDATE_STATUS, MANDATE_TYPE, label, toOptions } from "@/lib/constants";
import { dateMid, daysBetween, eur } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { registerMandate } from "@/lib/actions/records";
import { Badge, EmptyState, PageHeader } from "../ui/misc";
import { Button } from "../ui/button";
import { useConfirm } from "../ui/overlay";
import { DataTable, type Column } from "../table/data-table";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";
import { useRun } from "../records/bits";

/** État lisible d'un mandat : l'échéance compte plus que le statut brut. */
export function mandateState(m: { status: string; ends_at: string | null }, today: string): { text: string; tone: Tone } {
  if (m.status !== "actif") return { text: label(MANDATE_STATUS, m.status), tone: m.status === "vendu" ? "ok" : "neutral" };
  const d = m.ends_at ? daysBetween(today, m.ends_at) : 999; return d < 0 ? { text: "Échu", tone: "bad" } : d === 0 ? { text: "Échoit aujourd’hui", tone: "bad" } : d <= 30 ? { text: `Échoit dans ${d} j`, tone: "warn" } : { text: "En cours", tone: "ok" };
}
export function useRegister() {
  const confirm = useConfirm(); const { run, busy } = useRun();
  const register = async (id: string) => { if (await confirm({ title: "Inscrire ce mandat au registre ?", body: "Il reçoit le prochain numéro, sans rupture. Ensuite, les parties, le bien, le type et la date de signature ne pourront plus changer, et le mandat ne pourra plus être supprimé.", confirm: "Inscrire au registre" })) run(() => registerMandate(id)); };
  return { register, busy };
}
const T = ({ m }: { m: MandateRow }) => { const { today } = useApp(); const s = mandateState(m, today); return <Badge tone={s.tone}>{s.text}</Badge>; };
const COLS: Column<MandateRow>[] = [
  { key: "numero", label: "N°", sort: "numero", fixed: true, cell: (m) => <span className="num font-medium text-ink">{m.number ?? <span className="font-normal text-muted">À inscrire</span>}</span> },
  { key: "bien", label: "Bien", fixed: true, cell: (m) => <span className="block truncate">{m.properties ? propertyFull(m.properties) : "Mandat de recherche"}</span> }, { key: "mandant", label: "Mandant", cell: (m) => <span className="block truncate">{m.contacts.display_name}</span> },
  { key: "type", label: "Type", cell: (m) => label(MANDATE_TYPE, m.type) }, { key: "statut", label: "État", cell: (m) => <T m={m} /> }, { key: "echeance", label: "Échéance", sort: "echeance", cell: (m) => (m.ends_at ? <span className="num">{dateMid(m.ends_at)}</span> : <span className="text-muted">—</span>) },
  { key: "signature", label: "Signé le", sort: "signature", hidden: true, cell: (m) => (m.signed_at ? <span className="num">{dateMid(m.signed_at)}</span> : <span className="text-muted">—</span>) }, { key: "prix", label: "Prix", sort: "prix", right: true, cell: (m) => (m.price != null ? eur(m.price) : <span className="text-muted">—</span>) }, { key: "honoraires", label: "Honoraires", right: true, cell: (m) => (m.fee_amount != null ? eur(m.fee_amount) : m.fee_percent != null ? `${m.fee_percent.toLocaleString("fr-FR")} %` : <span className="text-muted">—</span>) }, { key: "responsable", label: "Responsable", hidden: true, cell: (m) => <MemberName id={m.assigned_to} /> },
];
export function MandateTabs() {
  const path = usePathname(); return <nav aria-label="Sections" className="-mx-4 mb-5 flex gap-1 border-b px-4 md:mx-0 md:px-0">{[["/mandats", "Mandats"], ["/estimations", "Estimations"]].map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className={cn("relative flex h-10 items-center px-2.5 text-base max-md:h-11", path === h ? "font-medium text-navy after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand" : "text-muted hover:text-ink")}>{l}</Link>)}</nav>;
}
export function MandatesView({ rows, total, soon }: { rows: MandateRow[]; total: number; soon: number }) {
  const { create, edit } = useForms(); const { caps, members } = useApp(); const { register } = useRegister(); const add = caps.metier && <Button variant="primary" onClick={() => create("mandate")}><Plus />Nouveau mandat</Button>;
  return <><PageHeader title="Mandats" count={total} description={soon ? `${soon} à renouveler ou à clôturer dans les 30 jours` : undefined}><Button asChild className="max-md:hidden"><a href="/api/export?liste=registre" download><BookOpenText />Registre (CSV)</a></Button>{add}</PageHeader><MandateTabs />
    <DataTable id="mandats" rows={rows} total={total} columns={COLS} href={(m) => `/mandats/${m.id}`} search="Mandant ou numéro" exportable="mandats" filters={[{ key: "statut", label: "État", single: true, options: [...toOptions(MANDATE_STATUS), { value: "echu", label: "Échu" }] }, { key: "type", label: "Type", options: toOptions(MANDATE_TYPE) }, ...(members.length > 1 ? [{ key: "responsable", label: "Responsable", options: members.map((m) => ({ value: m.id, label: m.name })) }] : [])]}
      card={(m) => <span className="block"><span className="flex items-center justify-between gap-2"><span className="truncate font-medium">{m.properties ? propertyFull(m.properties) : "Mandat de recherche"}</span><T m={m} /></span><span className="num block truncate text-sm text-muted">{[m.number && `N° ${m.number}`, m.contacts.display_name, m.ends_at && `échéance ${dateMid(m.ends_at)}`].filter(Boolean).join(" · ")}</span></span>}
      menu={(m) => [{ label: "Ouvrir", icon: ScrollText, href: `/mandats/${m.id}` }, caps.metier && { label: "Modifier", icon: Pencil, onSelect: () => edit("mandate", m.id, { ...m, contact_id: m.contacts.id, property_id: m.properties?.id }) }, caps.metier && m.status === "brouillon" && { label: "Inscrire au registre", icon: FileSignature, onSelect: () => void register(m.id) }]}
      empty={<EmptyState icon={ScrollText} title="Aucun mandat" action={add}>Préparez un mandat en brouillon, puis inscrivez-le au registre une fois signé. Le numéro est attribué à ce moment-là.</EmptyState>} /></>;
}
