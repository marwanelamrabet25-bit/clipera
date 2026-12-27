"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BellRing, Building2, CalendarDays, CalendarPlus, Check, CheckSquare, EyeOff, Footprints, MapPin, Phone, Settings2, SunMedium, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { APPOINTMENT_COLOR, APPOINTMENT_TYPE, RULES, label } from "@/lib/constants";
import { dateLong, plural, relDay, parisDate, time } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { prix } from "@/content/offre";
import { jour } from "@/lib/dates";
import { dismissAlert } from "@/lib/actions/account";
import { Badge, EmptyState, Panel } from "../ui/misc";
import { Button } from "../ui/button";
import { Menu, Tip } from "../ui/overlay";
import { Segmented } from "../ui/tabs";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";
import { useQuery } from "../table/data-table";
import { useQuickActions } from "../shell/shell";
import { Timeline, useRun, type LogRow } from "../records/bits";
import { TaskItem, type TaskRow } from "../records/tasks";
import { useEditAppointment, type ApptRow } from "../records/appointments";

export type Alert = { alert_key: string; rule: string; priority: number; title: string; reason: string; link: string; contact_id: string | null; property_id: string | null; transaction_id: string | null; mandate_id: string | null; visit_id: string | null };
type Appt = Omit<ApptRow, "contacts" | "properties" | "visits"> & { contacts: { id: string; display_name: string | null; phone: string | null } | null; properties: { id: string; title: string | null; type: string; city: string; address: string | null } | null; visits: { id: string; status: string; visit_reports: { id: string } | null } | null };
type Props = { team: boolean; hour: number; kpis: Record<"clients" | "biens" | "mandats" | "visites" | "transactions" | "taches", number>; agenda: Appt[]; next: { id: string; title: string; starts_at: string } | null; tasks: TaskRow[]; alerts: Alert[]; activity: LogRow[]; fresh: boolean; bienvenue: boolean };

export function Dashboard(d: Props) {
  const app = useApp(); const { set } = useQuery(); const late = d.tasks.filter((t) => t.due_date && t.due_date < app.today).length; const now = new Date().toISOString(); const nextUp = d.agenda.find((a) => a.starts_at > now);
  const line = [d.agenda.length && plural(d.agenda.length, "rendez-vous", "rendez-vous"), late && plural(late, "tâche en retard", "tâches en retard"), d.alerts.length && plural(d.alerts.length, "point à surveiller", "points à surveiller")].filter(Boolean) as string[]; const day = dateLong(app.today);
  const kpis: [string, number, string][] = [["Clients actifs", d.kpis.clients, "/clients?statut=nouveau,actif"], ["Biens en vente", d.kpis.biens, "/biens?categorie=marche"], ["Mandats en cours", d.kpis.mandats, "/mandats?statut=actif"], ["Visites prévues", d.kpis.visites, "/visites"], ["Dossiers de vente", d.kpis.transactions, "/transactions"], ["Tâches à faire", d.kpis.taches, "/taches"]];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-muted">{day[0].toUpperCase() + day.slice(1)}</p><h1 className="mt-0.5 text-3xl font-semibold text-navy max-md:text-2xl">{d.hour >= 18 || d.hour < 5 ? "Bonsoir" : "Bonjour"} {app.firstName}</h1><p className="mt-1 text-ink-2">{d.fresh ? "Votre espace est prêt. Trois premières fiches suffisent pour le rendre utile." : line.length ? `Aujourd’hui : ${line.join(", ")}.${nextUp ? ` Prochain rendez-vous à ${time(nextUp.starts_at)}.` : ""}` : "Rien d’urgent aujourd’hui."}</p></div>
        <div className="flex items-center gap-2">{app.caps.gestion && app.members.length > 1 && <Segmented label="Périmètre" value={d.team ? "equipe" : "moi"} onChange={(v) => set({ vue: v === "equipe" ? "equipe" : null })} options={[{ value: "moi", label: "Moi" }, { value: "equipe", label: "Équipe" }]} />}</div></div>
      {d.bienvenue && <Bienvenue />}
      {d.fresh ? <FirstSteps /> : <>
        <Quick />
        <ul className="grid grid-cols-3 overflow-hidden rounded-lg border bg-surface lg:grid-cols-6">{kpis.map(([l, n, h], i) => <li key={l} className={cn("border-line", i % 3 && "border-l", i > 2 && "max-lg:border-t", i === 3 && "lg:border-l")}><Link href={h} className="group block px-4 py-3.5 transition-colors hover:bg-canvas max-md:px-3"><span className="num block text-2xl font-semibold text-navy">{n.toLocaleString("fr-FR")}</span><span className="block text-sm text-muted group-hover:text-brand-ink max-md:text-xs">{l}</span></Link></li>)}</ul>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5"><Day items={d.agenda} next={d.next} team={d.team} /><Priorities tasks={d.tasks} /></div>
          <div className="min-w-0 space-y-5"><Watch alerts={d.alerts} /><Panel title="Activité récente" bodyClassName="p-4"><Timeline logs={d.activity} links limit={6} /></Panel></div>
        </div></>}
    </div>
  );
}

function Quick() {
  const list = useQuickActions().filter((a) => ["Nouveau client", "Nouveau bien", "Nouvelle visite", "Nouveau rendez-vous", "Nouvelle tâche", "Nouvelle estimation"].includes(a.label));
  return <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" aria-label="Actions rapides">{list.map((a) => { const I = a.icon!; return a.href ? <Button key={a.label} size="sm" asChild><Link href={a.href}><I className="text-muted" />{a.label}</Link></Button> : <Button key={a.label} size="sm" onClick={a.onSelect}><I className="text-muted" />{a.label}</Button>; })}</div>;
}

function Day({ items, next, team }: { items: Appt[]; next: Props["next"]; team: boolean }) {
  const { create } = useForms(); const { today } = useApp(); const edit = useEditAppointment(); const now = new Date().toISOString();
  return (
    <Panel title={team ? "La journée de l’équipe" : "Ma journée"} icon={SunMedium} action={<Link href="/agenda" className="text-sm font-medium text-brand-ink hover:underline">Agenda</Link>}>
      {!items.length ? <EmptyState className="py-9" icon={CalendarDays} title="Aucun rendez-vous aujourd’hui" action={<Button onClick={() => create("appointment")}><CalendarPlus />Planifier</Button>}>{next ? `Prochain : ${next.title}, ${relDay(parisDate(next.starts_at), today)} à ${time(next.starts_at)}.` : "Votre agenda est libre."}</EmptyState>
        : <ol className="divide-y">{items.map((a) => { const c = APPOINTMENT_COLOR[a.type]; const past = a.ends_at < now, live = a.starts_at <= now && !past; const todo = a.visits && !a.visits.visit_reports && a.starts_at < now;
          return <li key={a.id} className={cn("flex items-center gap-3.5 px-4 py-3", todo && "max-sm:flex-wrap", past && !todo && "opacity-60")}><span className="num w-14 shrink-0 whitespace-nowrap"><span className="block font-medium">{time(a.starts_at)}</span><span className="block text-xs text-muted">{time(a.ends_at)}</span></span><span className="w-1 self-stretch rounded-full" style={{ background: c.bar }} aria-hidden />
            <span className={cn("min-w-0 flex-1", todo && "max-sm:min-w-[60%]")}><button type="button" onClick={() => edit(a.id)} className="block max-w-full truncate text-left font-medium hover:text-brand-ink">{a.contacts?.display_name ?? a.title}</button><span className="block text-sm leading-5 text-muted">{label(APPOINTMENT_TYPE, a.type)}{a.properties && <>{" · "}<Link href={`/biens/${a.properties.id}`} className="hover:text-brand-ink">{propertyFull(a.properties)}</Link></>}{(a.location || a.properties?.address) && <span className="block"><MapPin className="-mt-0.5 mr-1 inline size-3.5" />{a.location || a.properties?.address}</span>}{team && <>{" · "}<MemberName id={a.assigned_to} /></>}</span></span>
            {live && <Badge tone="ok">En cours</Badge>}{todo ? <Button size="sm" variant="soft" asChild className="max-sm:ml-[87px]"><Link href={`/visites/${a.visits!.id}`}>Compte rendu</Link></Button> : a.visits && !past ? <Button size="sm" asChild><Link href={`/visites/${a.visits.id}/terrain`}><Footprints /><span className="max-sm:sr-only">Visite</span></Link></Button> : a.contacts?.phone && !past && <Button size="icon" variant="ghost" asChild><a href={`tel:${a.contacts.phone}`} aria-label={`Appeler ${a.contacts.display_name}`}><Phone /></a></Button>}</li>; })}</ol>}
    </Panel>
  );
}

function Priorities({ tasks }: { tasks: TaskRow[] }) {
  const { create } = useForms(); const { today } = useApp(); const rank = (t: TaskRow) => (t.due_date && t.due_date < today ? 0 : t.due_date === today ? 1 : 2); const list = [...tasks].sort((a, b) => rank(a) - rank(b)); const [all, setAll] = useState(false);
  return <Panel title="Mes priorités" icon={CheckSquare} count={tasks.length} action={<Link href="/taches" className="text-sm font-medium text-brand-ink hover:underline">Toutes les tâches</Link>}>{list.length ? <><div className="divide-y">{(all ? list : list.slice(0, 7)).map((t) => <TaskItem key={t.id} t={t} />)}</div>{list.length > 7 && !all && <button type="button" onClick={() => setAll(true)} className="w-full border-t px-4 py-2.5 text-left text-sm font-medium text-brand-ink hover:bg-canvas">Afficher les {list.length - 7} autres</button>}</> : <EmptyState className="py-9" icon={Check} title="Tout est à jour" action={<Button onClick={() => create("task")}>Ajouter une tâche</Button>}>Aucune tâche en retard, due aujourd’hui ou prioritaire.</EmptyState>}</Panel>;
}

export function AlertAction({ a, primary }: { a: Alert; primary?: boolean }) {
  const { create } = useForms(); const v = primary ? "soft" : "ghost"; const go = (href: string, l: string) => <Button size="sm" variant={v} asChild><Link href={href}>{l}</Link></Button>;
  switch (a.rule) {
    case "visite_sans_compte_rendu": return go(a.link, "Rédiger");
    case "client_sans_reponse": return <Button size="sm" variant={v} onClick={() => create("task", { contact_id: a.contact_id, title: `Rappeler ${a.title.replace(/ : à recontacter$/, "")}`, kind: "appel" }, { stay: true })}>Prévoir un appel</Button>;
    case "acheteur_correspondant": return <Button size="sm" variant={v} onClick={() => create("appointment", { type: "visite", contact_id: a.contact_id, property_id: a.property_id }, { stay: true, title: "Nouvelle visite" })}>Proposer une visite</Button>;
    case "dossier_sans_action": return <Button size="sm" variant={v} onClick={() => create("task", { transaction_id: a.transaction_id, property_id: a.property_id }, { stay: true })}>Ajouter une action</Button>;
    case "document_manquant": return go(`${a.link}?onglet=documents`, "Compléter");
    default: return go(a.link, "Ouvrir");
  }
}
/** Points à surveiller : trois actions au plus, chacune avec sa raison ; le reste se déplie. */
function Watch({ alerts }: { alerts: Alert[] }) {
  const { caps } = useApp(); const { run } = useRun(); const [all, setAll] = useState(false); const rest = alerts.slice(3);
  const hide = (a: Alert) => <Menu className="w-56" trigger={<Button variant="ghost" size="iconSm" aria-label={`Masquer : ${a.title}`} className="text-muted opacity-60 hover:opacity-100"><EyeOff /></Button>} items={[{ heading: `Règle : ${RULES[a.rule]?.label}` }, ...([[1, "Masquer jusqu’à demain"], [7, "Masquer une semaine"], [30, "Masquer un mois"]] as const).map(([n, l]) => ({ label: l, onSelect: () => run(() => dismissAlert(a.alert_key, n), "Alerte masquée") }))]} />;
  return (
    <Panel title="À surveiller" icon={BellRing} action={caps.gestion && <Tip label="Régler les alertes"><Button variant="ghost" size="iconSm" asChild><Link href="/parametres?section=alertes" aria-label="Régler les alertes"><Settings2 /></Link></Button></Tip>}>
      {!alerts.length ? <EmptyState className="py-9" icon={BellRing} title="Rien à signaler">Visites sans compte rendu, clients à relancer, mandats qui expirent : vous serez prévenu ici.</EmptyState> : <>
        <ul className="divide-y">{alerts.slice(0, 3).map((a) => <li key={a.alert_key} className="px-4 py-3.5"><div className="flex items-start gap-2"><div className="min-w-0 flex-1"><Link href={a.link} className="font-medium hover:text-brand-ink">{a.title}</Link><p className="mt-0.5 text-sm text-muted">{a.reason}</p></div>{hide(a)}</div><div className="mt-2.5"><AlertAction a={a} primary /></div></li>)}</ul>
        {!!rest.length && <div className="border-t"><button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-brand-ink hover:bg-canvas">{all ? "Réduire" : plural(rest.length, "autre point à surveiller", "autres points à surveiller")}<ArrowRight className={cn("size-3.5 transition-transform", all ? "-rotate-90" : "rotate-90")} /></button>
          {all && <ul className="divide-y border-t">{rest.map((a) => <li key={a.alert_key} className="flex items-center gap-2 px-4 py-2.5"><div className="min-w-0 flex-1"><Link href={a.link} className="block truncate hover:text-brand-ink">{a.title}</Link><p className="text-sm text-muted">{a.reason}</p></div><AlertAction a={a} />{hide(a)}</li>)}</ul>}</div>}</>}
    </Panel>
  );
}

/** Juste après l'activation : la date, le montant et comment arrêter. Ensuite, ces informations restent dans les paramètres. */
function Bienvenue() {
  const { acces: a } = useApp(); const { set } = useQuery(); if ((a.etat !== "essai" && a.etat !== "actif") || a.arret) return null; const m = prix(a.centimes ?? 0), essai = a.etat === "essai";
  return <section aria-label="Votre abonnement" className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 rounded-lg border border-brand-line bg-brand-wash/50 p-5"><div className="min-w-0 max-w-2xl"><h2 className="text-lg font-semibold text-navy">{essai ? <>Votre essai est ouvert jusqu’au {jour(a.echeance)}</> : "Votre espace est ouvert"}</h2><p className="mt-1 text-ink-2">{essai ? <>Rien n’a été prélevé. Le premier paiement de {m} aura lieu ce jour-là, sauf si vous résiliez avant dans <Link href="/parametres?section=abonnement" className="font-medium text-brand-ink hover:underline">Paramètres, rubrique Abonnement</Link>. Un email vous préviendra trois jours avant.</> : <>Votre paiement de {m} est accepté. Le prochain aura lieu le {jour(a.echeance)}. Tout se gère dans <Link href="/parametres?section=abonnement" className="font-medium text-brand-ink hover:underline">Paramètres, rubrique Abonnement</Link>.</>}</p></div><Button size="sm" onClick={() => set({ bienvenue: null })}><Check />C’est noté</Button></section>;
}
function FirstSteps() {
  const { create } = useForms(); const steps = [["Ajoutez un client", "Un nom et un téléphone suffisent. Pour un acheteur, indiquez aussi budget et secteurs.", UserPlus, () => create("contact")], ["Ajoutez un bien", "Type, ville et prix. Les acheteurs compatibles apparaissent aussitôt sur sa fiche.", Building2, () => create("property")], ["Planifiez un rendez-vous", "Visite, estimation ou appel : il s’affiche ici le jour venu, avec un rappel.", CalendarPlus, () => create("appointment")]] as const;
  return <ol className="overflow-hidden rounded-lg border bg-surface md:grid md:grid-cols-3 md:divide-x max-md:divide-y">{steps.map(([t, p, I, go], i) => <li key={t}><button type="button" onClick={go} className="group flex h-full w-full flex-col items-start p-6 text-left transition-colors hover:bg-canvas"><span className="mb-5 flex w-full items-center justify-between"><I className="size-5 text-brand" /><span className="num text-sm text-muted">{i + 1} sur 3</span></span><span className="text-lg font-semibold text-navy group-hover:text-brand-ink">{t}</span><span className="mt-1 text-ink-2">{p}</span></button></li>)}</ol>;
}
