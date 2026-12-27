"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, ArchiveRestore, CalendarPlus, CheckSquare, Clock, Copy, Home, Mail, MoreHorizontal, NotebookPen, Pencil, Phone, SearchCheck, ShieldOff, SlidersHorizontal, MessageSquare, Download } from "lucide-react";
import { toast } from "sonner";
import { CONTACT_ROLE, CONTACT_STATUS, CONTACT_STATUS_TONE, MANDATE_STATUS, MANDATE_TYPE, PARTY_ROLE, PROPERTY_TYPE, label } from "@/lib/constants";
import { ago, dateMid, eur, m2, phoneFr, plural } from "@/lib/format";
import { propertyFull, propertyName } from "@/lib/names";
import { addCommunication, archiveContacts, eraseContact } from "@/lib/actions/records";
import type { Tables } from "@/lib/supabase/database.types";
import type { DocumentRow } from "@/lib/queries";
import { Avatar, Badge, EmptyState, Facts, Panel } from "../ui/misc";
import { Button, buttonStyles } from "../ui/button";
import { Menu, Modal, useConfirm } from "../ui/overlay";
import { LinkTabs } from "../ui/tabs";
import { Field, Input, Select, Textarea } from "../ui/field";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";
import { List, PropertyLine, RecordHeader, Timeline, useRun, type LogRow } from "../records/bits";
import { TaskItem, TaskPanel, type TaskRow } from "../records/tasks";
import { ApptLine, ApptPanel, VisitLine, VisitPanel, type ApptRow, type VisitLineRow } from "../records/appointments";
import { DocumentPanel } from "../records/documents";
import { MatchLine, type Match } from "./match";

type C = Tables<"contacts"> & { contact_roles: { role: string }[]; buyer_criteria: Tables<"buyer_criteria"> | null };
type Prop = { id: string; title: string | null; type: string; city: string; price: number | null; surface: number | null; rooms: number | null; property_statuses: { label: string; category: string } | null; property_photos: { storage_path: string }[] };
type Tpl = { id: string; name: string; subject: string | null; body: string };
export type ClientData = { c: C; logs: LogRow[]; owned: Prop[]; photos: Record<string, string>; matches: Match[]; visits: VisitLineRow[]; appts: ApptRow[]; tasks: TaskRow[]; docs: DocumentRow[]; deals: { role: string; transactions: { id: string; title: string; price: number | null; status: string; pipeline_stages: { label: string; kind: string } | null } | null }[]; mandates: { id: string; number: number | null; type: string; status: string; ends_at: string | null; properties: { id: string; title: string | null; type: string; city: string } | null }[]; templates: Tpl[] };

export function ClientSheet(d: ClientData) {
  const { c, logs, tasks, visits, appts, docs } = d; const tab = useSearchParams().get("onglet") ?? "vue"; const { create, edit } = useForms(); const confirm = useConfirm(); const { run } = useRun(); const router = useRouter(); const [mail, setMail] = useState(false); const { caps } = useApp();
  const roles = c.contact_roles.map((r) => r.role); const k = c.buyer_criteria; const buyer = !!k || roles.some((r) => ["acheteur", "acquereur"].includes(r)); const todo = tasks.filter((t) => t.status === "a_faire"); const ctx = { contact_id: c.id };
  const editMe = () => edit("contact", c.id, { ...c, roles, property_types: [], cities: [] }); const editCrit = () => edit("criteria", c.id, k ? { ...k, criteria_notes: k.notes } : { is_active: true, property_types: [], cities: [], must_have: [], nice_to_have: [] });
  const erase = async () => { if (await confirm({ title: `Effacer les données de ${c.display_name} ?`, body: "Coordonnées, notes, échanges et critères seront supprimés définitivement. Si un mandat est inscrit au registre, la fiche est anonymisée et le registre conservé, comme la loi l’exige.", confirm: "Effacer définitivement", danger: true })) run(() => eraseContact(c.id), undefined, (r) => { if (r.ok) { toast.success(r.data === "supprime" ? "Fiche et données supprimées" : "Données effacées. Le registre des mandats est conservé."); router.push("/clients"); } }); };
  if (c.anonymized_at) return <><RecordHeader back={{ href: "/clients", label: "Clients" }} title={c.display_name} /><p className="rounded-lg border bg-surface p-5 text-ink-2">Les données personnelles de cette fiche ont été effacées le {dateMid(c.anonymized_at)}. Seules les inscriptions obligatoires au registre des mandats sont conservées.</p></>;
  const quick = [c.phone && <a key="tel" href={`tel:${c.phone}`} className={buttonStyles()}><Phone />Appeler</a>, c.email && <Button key="mail" onClick={() => setMail(true)}><Mail />Email</Button>, <Button key="note" onClick={() => create("communication", { ...ctx, channel: "note" }, { stay: true })}><NotebookPen />Note</Button>, <Button key="tache" onClick={() => create("task", ctx, { stay: true })}><CheckSquare />Tâche</Button>, <Button key="rdv" onClick={() => create("appointment", ctx, { stay: true })}><CalendarPlus />RDV</Button>].filter(Boolean);
  return (
    <>
      <RecordHeader back={{ href: "/clients", label: "Clients" }} media={<Avatar name={c.display_name!} size={48} />} title={c.display_name} badges={<><Badge tone={CONTACT_STATUS_TONE[c.status]}>{label(CONTACT_STATUS, c.status)}</Badge>{c.archived_at && <Badge>Archivé</Badge>}</>} sub={[roles.map((r) => label(CONTACT_ROLE, r)).join(", "), c.city].filter(Boolean).join(" · ")}>
        <span className="hidden gap-2 lg:flex">{quick}</span>
        <Button variant="primary" onClick={() => create("communication", { ...ctx, channel: "appel" }, { stay: true })} className="max-md:flex-1"><MessageSquare />Consigner un échange</Button>
        <Menu trigger={<Button size="icon" aria-label="Plus d’actions"><MoreHorizontal /></Button>} items={[{ label: "Modifier la fiche", icon: Pencil, onSelect: editMe }, { label: "Critères de recherche", icon: SlidersHorizontal, onSelect: editCrit }, caps.metier && { label: "Ajouter un bien à vendre", icon: Home, onSelect: () => create("property", { owner_id: c.id }) }, "sep", { label: c.archived_at ? "Réactiver" : "Archiver", icon: c.archived_at ? ArchiveRestore : Archive, onSelect: () => run(() => archiveContacts([c.id], !c.archived_at), c.archived_at ? "Fiche réactivée" : "Fiche archivée") }, { label: "Exporter ses données (RGPD)", icon: Download, onSelect: () => window.location.assign(`/api/export/client/${c.id}`) }, (caps.gestion || caps.metier) && { label: "Effacer les données (RGPD)", icon: ShieldOff, danger: true, onSelect: erase }]} />
      </RecordHeader>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 lg:hidden">{quick}</div>
      <LinkTabs tabs={[{ key: "vue", label: "Vue générale" }, { key: "activite", label: "Activité" }, { key: "recherche", label: "Recherche", count: d.matches.length }, { key: "biens", label: "Biens associés", count: d.owned.length }, { key: "visites", label: "Visites", count: visits.length }, { key: "rendez-vous", label: "Rendez-vous", count: appts.length }, { key: "taches", label: "Tâches", count: todo.length }, { key: "documents", label: "Documents", count: docs.length }, { key: "historique", label: "Historique" }]} />
      {tab === "vue" && <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]"><div className="space-y-5">
        <Next {...d} buyer={buyer} editCrit={editCrit} />
        <Panel title="Derniers échanges" action={<Link href="?onglet=activite" scroll={false} className="text-sm font-medium text-brand-ink hover:underline">Tout voir</Link>} bodyClassName="p-4"><Timeline logs={logs} only="human" limit={5} /></Panel></div>
        <aside className="space-y-5 max-lg:order-first"><Panel title="Coordonnées" action={<Button variant="ghost" size="iconSm" aria-label="Modifier la fiche" onClick={editMe}><Pencil /></Button>} bodyClassName="p-4">
          {c.contact_preference && <p className="mb-4 flex items-start gap-2 rounded-md bg-warn-wash px-3 py-2 text-sm text-warn"><Clock className="mt-0.5 size-3.5 shrink-0" />{c.contact_preference}</p>}
          <Facts cols={1} items={[["Téléphone", c.phone && <a className="num hover:text-brand-ink" href={`tel:${c.phone}`}>{phoneFr(c.phone)}</a>], ["Autre téléphone", c.phone_alt && <a className="num hover:text-brand-ink" href={`tel:${c.phone_alt}`}>{phoneFr(c.phone_alt)}</a>], ["Email", c.email && <span className="flex items-center gap-1"><a className="truncate hover:text-brand-ink" href={`mailto:${c.email}`}>{c.email}</a><button type="button" aria-label="Copier l’email" className="grid size-7 place-items-center text-muted hover:text-ink" onClick={() => navigator.clipboard.writeText(c.email!).then(() => toast.success("Email copié"))}><Copy className="size-3.5" /></button></span>], ["Adresse", [c.address, [c.postal_code, c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")], ["Société", c.company !== c.display_name && c.company], ["Origine", c.source], ["Responsable", <MemberName key="r" id={c.assigned_to} />], ["Dernier échange", c.last_contact_at ? ago(c.last_contact_at) : "Aucun"]]} />
          {c.notes && <div className="mt-4 border-t pt-3"><p className="text-xs text-muted">Notes</p><p className="mt-1 whitespace-pre-line">{c.notes}</p></div>}</Panel>
          {buyer && <Panel title="Recherche" action={<Button variant="ghost" size="iconSm" aria-label="Modifier les critères" onClick={editCrit}><Pencil /></Button>} bodyClassName="p-4"><Criteria k={k} /></Panel>}</aside></div>}
      {tab === "activite" && <div className="max-w-3xl"><Timeline logs={logs} only="human" /></div>}
      {tab === "recherche" && <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[340px_minmax(0,1fr)]"><Panel title="Critères" action={<Button size="sm" onClick={editCrit}><Pencil />Modifier</Button>} bodyClassName="p-4" className="h-fit"><Criteria k={k} /></Panel>
        <Panel title="Biens correspondants" count={d.matches.length} icon={SearchCheck}>{d.matches.length ? <div className="divide-y">{d.matches.map((m) => <MatchLine key={m.property_id} m={m} by="property" seen={visits.some((v) => v.properties?.id === m.property_id && v.status === "terminee")} />)}</div> : <EmptyState icon={SearchCheck} title={k ? "Aucun bien ne correspond pour l’instant" : "Critères non renseignés"} action={!k && <Button variant="primary" onClick={editCrit}>Renseigner la recherche</Button>}>{k ? "Vous serez alerté dès qu’un bien compatible sera mis en vente." : "Budget, secteurs et type de bien suffisent pour lancer le rapprochement."}</EmptyState>}</Panel></div>}
      {tab === "biens" && <div className="space-y-5">{d.owned.length ? <List>{d.owned.map((p) => <PropertyLine key={p.id} p={p} src={d.photos[p.property_photos[0]?.storage_path]} right={<Badge>{p.property_statuses?.label}</Badge>} />)}</List> : <List><EmptyState icon={Home} title="Aucun bien à son nom" action={caps.metier && <Button onClick={() => create("property", { owner_id: c.id })}>Ajouter un bien</Button>} /></List>}
        {!!d.mandates.length && <Panel title="Mandats"><div className="divide-y">{d.mandates.map((m) => <Link key={m.id} href={`/mandats/${m.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-canvas"><span className="min-w-0"><span className="block truncate font-medium">{m.number ? `Mandat n° ${m.number}` : "Mandat en préparation"} · {label(MANDATE_TYPE, m.type)}</span><span className="block truncate text-sm text-muted">{[propertyName(m.properties), m.ends_at && `échéance ${dateMid(m.ends_at)}`].filter(Boolean).join(" · ")}</span></span><Badge>{label(MANDATE_STATUS, m.status)}</Badge></Link>)}</div></Panel>}
        {!!d.deals.length && <Panel title="Dossiers de vente"><div className="divide-y">{d.deals.map((x) => x.transactions && <Link key={x.transactions.id + x.role} href={`/transactions/${x.transactions.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-canvas"><span className="min-w-0"><span className="block truncate font-medium">{x.transactions.title}</span><span className="num block text-sm text-muted">{label(PARTY_ROLE, x.role)}{x.transactions.price != null && ` · ${eur(x.transactions.price)}`}</span></span><Badge tone={x.transactions.status === "gagne" ? "ok" : x.transactions.status === "perdu" ? "neutral" : "brand"}>{x.transactions.pipeline_stages?.label}</Badge></Link>)}</div></Panel>}</div>}
      {tab === "visites" && <VisitPanel items={visits} by="property" defaults={ctx} />}{tab === "rendez-vous" && <ApptPanel items={appts} defaults={ctx} />}{tab === "taches" && <TaskPanel tasks={tasks} defaults={ctx} />}{tab === "documents" && <DocumentPanel docs={docs} links={ctx} />}
      {tab === "historique" && <div className="max-w-3xl"><Timeline logs={logs} filterable links={false} /></div>}
      {mail && <MailModal c={c} templates={d.templates} property={d.owned[0] ?? null} onClose={() => setMail(false)} />}
    </>
  );
}

/** Ce qui vient ensuite avec ce client. */
function Next({ c, tasks, visits, appts, matches, buyer, editCrit }: ClientData & { buyer: boolean; editCrit: () => void }) {
  const { create } = useForms(); const now = new Date().toISOString(); const todo = tasks.filter((t) => t.status === "a_faire").sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9")).slice(0, 3);
  const nv = visits.filter((v) => v.scheduled_at > now && v.status !== "annulee"), na = appts.filter((a) => a.starts_at > now && a.status !== "annule"); const late = visits.filter((v) => v.scheduled_at < now && v.status !== "annulee" && !v.visit_reports); const none = !todo.length && !nv.length && !na.length && !late.length;
  return (
    <Panel title="À venir">{none ? <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4"><p className="text-ink-2">Aucune action prévue avec ce client.</p><Button variant="soft" onClick={() => create("task", { contact_id: c.id, title: `Rappeler ${c.display_name}`, kind: "appel" }, { stay: true })}>Prévoir une relance</Button></div>
      : <div className="divide-y">{late.map((v) => <VisitLine key={v.id} v={v} by="property" />)}{nv.map((v) => <VisitLine key={v.id} v={v} by="property" />)}{na.map((a) => <ApptLine key={a.id} a={a} />)}{todo.map((t) => <TaskItem key={t.id} t={t} context={false} />)}</div>}
      {buyer && (!c.buyer_criteria ? <button type="button" onClick={editCrit} className="block w-full border-t px-4 py-3 text-left text-sm font-medium text-brand-ink hover:bg-canvas">Renseigner sa recherche pour trouver les biens compatibles</button> : !!matches.length && <Link href="?onglet=recherche" scroll={false} className="block border-t px-4 py-3 text-sm font-medium text-brand-ink hover:bg-canvas">{plural(matches.length, "bien correspond", "biens correspondent")} à sa recherche</Link>)}</Panel>
  );
}
function Criteria({ k }: { k: C["buyer_criteria"] }) {
  if (!k) return <p className="text-sm text-muted">Critères non renseignés.</p>;
  return <>{!k.is_active && <p className="mb-3 rounded-md bg-sunken px-3 py-2 text-sm text-ink-2">Recherche en pause</p>}<Facts cols={1} items={[["Budget", k.budget_min ? `${eur(k.budget_min)} à ${eur(k.budget_max)}` : k.budget_max && `Jusqu’à ${eur(k.budget_max)}`], ["Type de bien", k.property_types.map((t) => label(PROPERTY_TYPE, t)).join(", ")], ["Secteurs", k.cities.join(", ")], ["Surface", k.surface_min && `${m2(k.surface_min)} minimum`], ["Pièces", k.rooms_min && `${k.rooms_min} minimum`], ["Chambres", k.bedrooms_min && `${k.bedrooms_min} minimum`], ["Terrain", k.land_min && `${m2(k.land_min)} minimum`], ["Indispensable", k.must_have.join(", ")], ["Souhaité", k.nice_to_have.join(", ")], ["Précisions", k.notes]]} /></>;
}

/** Prépare l'email, l'ouvre dans la messagerie de l'utilisateur, puis propose de le consigner. PILOT IMMO n'envoie rien lui-même. */
function MailModal({ c, templates, property, onClose }: { c: C; templates: Tpl[]; property: Prop | null; onClose: () => void }) {
  const app = useApp(); const { run, busy } = useRun(); const [subject, setSubject] = useState(""); const [body, setBody] = useState(""); const [opened, setOpened] = useState(false);
  const fill = (t: string) => t.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k: string) => ({ civilite: c.civility === "M." ? "Monsieur" : c.civility === "Mme" ? "Madame" : "", nom: c.last_name || c.display_name!, prenom: c.first_name, bien: property ? propertyFull(property) : "", agent: app.fullName, agence: app.orgName } as Record<string, string>)[k] ?? m).replace(/ +([,.])/g, "$1").replace(/ {2,}/g, " ");
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title={`Email à ${c.display_name}`} className="max-w-xl" footer={opened ? <><Button onClick={onClose}>Ne pas consigner</Button><Button variant="primary" loading={busy} onClick={() => run(() => addCommunication(null, { contact_id: c.id, channel: "email", direction: "sortant", subject, body }), "Email ajouté à l’historique", (r) => r.ok && onClose())}>Je l’ai envoyé, consigner</Button></> : <><Button onClick={onClose}>Annuler</Button><Button variant="primary" disabled={!subject.trim() && !body.trim()} onClick={() => { window.location.href = `mailto:${encodeURIComponent(c.email!)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; setOpened(true); }}>Ouvrir dans ma messagerie</Button></>}>
      {opened ? <p>Le message est ouvert dans votre messagerie : vérifiez-le et envoyez-le depuis là. Une fois parti, consignez-le ici pour garder l’historique à jour.</p> : <div className="mt-3 space-y-4">{!!templates.length && <Field label="Modèle" htmlFor="tpl"><Select id="tpl" placeholder="Message libre" defaultValue="" options={templates.map((t) => ({ value: t.id, label: t.name }))} onChange={(e) => { const t = templates.find((x) => x.id === e.target.value); if (t) { setSubject(fill(t.subject ?? "")); setBody(fill(t.body)); } }} /></Field>}<Field label="Objet" htmlFor="obj"><Input id="obj" value={subject} onChange={(e) => setSubject(e.target.value)} /></Field><Field label="Message" htmlFor="msg"><Textarea id="msg" rows={9} value={body} onChange={(e) => setBody(e.target.value)} /></Field></div>}
    </Modal>
  );
}
