"use client";
import { Archive, ArchiveRestore, CalendarPlus, CheckSquare, Mail, Pencil, Phone, Plus, UserPlus, Users } from "lucide-react";
import type { ContactRow } from "@/lib/queries";
import { CONTACT_ROLE, CONTACT_STATUS, CONTACT_STATUS_TONE, label, toOptions } from "@/lib/constants";
import { ago, eur, phoneFr } from "@/lib/format";
import { archiveContacts, bulkContacts } from "@/lib/actions/records";
import { Avatar, Badge, EmptyState, PageHeader } from "../ui/misc";
import { Button } from "../ui/button";
import { Menu, useConfirm } from "../ui/overlay";
import { DataTable, type Column } from "../table/data-table";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";
import { useRun } from "../records/bits";

const COLS: Column<ContactRow>[] = [
  { key: "nom", label: "Nom", sort: "nom", fixed: true, cell: (c) => <span className="flex items-center gap-3"><Avatar name={c.display_name!} size={30} /><span className="min-w-0"><span className="block truncate font-medium text-ink">{c.display_name}</span>{c.company && c.company !== c.display_name && <span className="block truncate text-xs text-muted">{c.company}</span>}</span></span> },
  { key: "role", label: "Type", cell: (c) => <span className="text-ink-2">{c.contact_roles.map((r) => label(CONTACT_ROLE, r.role)).join(", ") || <span className="text-muted">—</span>}</span> },
  { key: "statut", label: "Statut", sort: "statut", cell: (c) => <Badge tone={CONTACT_STATUS_TONE[c.status]}>{label(CONTACT_STATUS, c.status)}</Badge> },
  { key: "telephone", label: "Téléphone", cell: (c) => (c.phone ? <a href={`tel:${c.phone}`} className="num whitespace-nowrap hover:text-brand-ink">{phoneFr(c.phone)}</a> : <span className="text-muted">—</span>) },
  { key: "email", label: "Email", hidden: true, cell: (c) => (c.email ? <a href={`mailto:${c.email}`} className="block truncate hover:text-brand-ink">{c.email}</a> : <span className="text-muted">—</span>) },
  { key: "ville", label: "Ville", sort: "ville", cell: (c) => c.city ?? <span className="text-muted">—</span> },
  { key: "budget", label: "Budget", right: true, cell: (c) => (c.buyer_criteria?.budget_max ? eur(c.buyer_criteria.budget_max) : <span className="text-muted">—</span>) },
  { key: "echange", label: "Dernier échange", sort: "echange", cell: (c) => <span className="whitespace-nowrap text-ink-2">{c.last_contact_at ? ago(c.last_contact_at) : <span className="text-muted">Aucun</span>}</span> },
  { key: "responsable", label: "Responsable", cell: (c) => <span className="whitespace-nowrap text-ink-2"><MemberName id={c.assigned_to} /></span> },
];

export function ClientsTable({ rows, total }: { rows: ContactRow[]; total: number }) {
  const { create } = useForms(); const { members } = useApp(); const { run } = useRun(); const confirm = useConfirm();
  const archive = async (ids: string[], v: boolean, done?: () => void) => { if (!v || (await confirm({ title: ids.length > 1 ? `Archiver ${ids.length} clients ?` : "Archiver ce client ?", body: "La fiche quitte les listes et les alertes. Son historique est conservé et vous pourrez la réactiver.", confirm: "Archiver" }))) run(() => archiveContacts(ids, v), v ? "Archivé" : "Fiche réactivée", done); };
  const add = <Button variant="primary" onClick={() => create("contact")}><UserPlus />Nouveau client</Button>;
  return (
    <><PageHeader title="Clients" count={total}>{add}</PageHeader>
      <DataTable id="clients" rows={rows} total={total} columns={COLS} href={(c) => `/clients/${c.id}`} search="Nom, téléphone, email, ville" exportable="clients"
        filters={[{ key: "role", label: "Type", options: toOptions(CONTACT_ROLE) }, { key: "statut", label: "Statut", options: toOptions(CONTACT_STATUS) }, ...(members.length > 1 ? [{ key: "responsable", label: "Responsable", options: members.map((m) => ({ value: m.id, label: m.name })) }] : []), { key: "archives", label: "Archives", options: [{ value: "1", label: "Clients archivés" }], single: true }, { key: "a_trier", label: "Conservation des données", options: [{ value: "1", label: "Sans échange depuis trop longtemps" }], single: true }]}
        empty={<EmptyState icon={Users} title="Aucun client pour l’instant" action={add}>Ajoutez votre premier contact : un nom suffit pour commencer.</EmptyState>}
        card={(c) => <span className="flex items-center gap-3"><Avatar name={c.display_name!} size={38} /><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate font-medium">{c.display_name}</span>{c.status !== "actif" && <Badge tone={CONTACT_STATUS_TONE[c.status]}>{label(CONTACT_STATUS, c.status)}</Badge>}</span><span className="num block truncate text-sm text-muted">{[c.contact_roles.map((r) => label(CONTACT_ROLE, r.role)).join(", "), c.city, c.buyer_criteria?.budget_max && eur(c.buyer_criteria.budget_max)].filter(Boolean).join(" · ") || "Contact"}</span></span></span>}
        menu={(c) => [{ label: "Ouvrir la fiche", icon: Pencil, href: `/clients/${c.id}` }, c.phone && { label: "Appeler", icon: Phone, onSelect: () => window.location.assign(`tel:${c.phone}`) }, c.email && { label: "Écrire un email", icon: Mail, onSelect: () => window.location.assign(`mailto:${c.email}`) }, { label: "Ajouter une tâche", icon: CheckSquare, onSelect: () => create("task", { contact_id: c.id }, { stay: true }) }, { label: "Planifier un rendez-vous", icon: CalendarPlus, onSelect: () => create("appointment", { contact_id: c.id }, { stay: true }) }, "sep", c.archived_at ? { label: "Réactiver", icon: ArchiveRestore, onSelect: () => archive([c.id], false) } : { label: "Archiver", icon: Archive, onSelect: () => archive([c.id], true) }]}
        bulk={(ids, clear) => <>{members.length > 1 && <Menu align="start" items={members.map((m) => ({ label: m.name, onSelect: () => run(() => bulkContacts(ids, { assigned_to: m.id }), `Confié à ${m.name}`, clear) }))} trigger={<Button variant="ghost" size="sm">Confier à</Button>} />}<Menu align="start" items={toOptions(CONTACT_STATUS).map((o) => ({ label: o.label, onSelect: () => run(() => bulkContacts(ids, { status: o.value }), "Statut modifié", clear) }))} trigger={<Button variant="ghost" size="sm">Changer le statut</Button>} /><Button variant="ghost" size="sm" onClick={() => archive(ids, true, clear)}><Archive />Archiver</Button></>} />
      <Button variant="primary" className="fixed bottom-[76px] right-4 z-20 size-12 rounded-full p-0 shadow-pop md:hidden" aria-label="Nouveau client" onClick={() => create("contact")}><Plus className="!size-5" /></Button></>
  );
}
