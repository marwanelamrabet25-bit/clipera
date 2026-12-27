"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, Check, CircleAlert, Copy, FileText, Megaphone, MessageSquareText, MoreHorizontal, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Tables } from "@/lib/supabase/database.types";
import { MARKETING_KIND, label, toOptions } from "@/lib/constants";
import { ago } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { draftListing, missingFacts, unverified, type ListingFees, type ListingKind } from "@/lib/listing";
import { deleteRecord, saveMarketing, validateMarketing } from "@/lib/actions/records";
import { Badge, EmptyState, PageHeader, Panel } from "../ui/misc";
import { Button } from "../ui/button";
import { Field, Input, Textarea } from "../ui/field";
import { EntityPicker } from "../ui/entity-picker";
import { Menu, Modal, useConfirm } from "../ui/overlay";
import { LinkTabs, Segmented } from "../ui/tabs";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";
import { List, useRun } from "../records/bits";
import { useQuery } from "../table/data-table";
type Text = { id: string; kind: string; title: string | null; body: string; origin: string; status: string; updated_at: string; validated_by: string | null; property_id: string; properties: { id: string; title: string | null; type: string; city: string } | null };
type P = Tables<"properties">;
export function MarketingView({ texts, templates, property, fees, phone }: { texts: Text[]; templates: Tables<"message_templates">[]; property: P | null; fees: ListingFees; phone: string | null }) {
  const sp = useSearchParams(); const router = useRouter(); const { create, edit } = useForms(); const { run } = useRun(); const confirm = useConfirm(); const { caps } = useApp(); const vue = sp.get("vue") ?? "textes"; const cur = texts.find((t) => t.id === sp.get("texte")) ?? null; const writing = !!property;
  if (writing) return <Editor key={cur?.id ?? property.id} p={property} cur={cur} fees={fees} phone={phone} />;
  const remove = async (id: string, table: "marketing_contents" | "message_templates", what: string) => { if (await confirm({ title: `Supprimer ce ${what} ?`, confirm: "Supprimer", danger: true })) run(() => deleteRecord(table, id), `${what[0].toUpperCase()}${what.slice(1)} supprimé`); };
  return <><PageHeader title="Marketing">{vue === "modeles" ? <Button variant="primary" onClick={() => create("template")}><Plus />Nouveau modèle</Button> : <NewText />}</PageHeader><LinkTabs param="vue" tabs={[{ key: "textes", label: "Annonces et textes" }, { key: "modeles", label: "Modèles de messages" }]} />
    {vue === "modeles" ? <List>{templates.length ? templates.map((t) => <div key={t.id} className="flex items-center gap-3 px-4 py-3"><button type="button" onClick={() => edit("template", t.id, t)} className="min-w-0 flex-1 text-left"><span className="block truncate font-medium hover:text-brand-ink">{t.name}</span><span className="block truncate text-sm text-muted">{t.subject || t.body}</span></button><Menu trigger={<Button variant="ghost" size="iconSm" aria-label="Actions"><MoreHorizontal /></Button>} items={[{ label: "Modifier", icon: Pencil, onSelect: () => edit("template", t.id, t) }, { label: "Supprimer", icon: Trash2, danger: true, onSelect: () => void remove(t.id, "message_templates", "modèle") }]} /></div>) : <EmptyState icon={MessageSquareText} title="Aucun modèle" action={<Button variant="primary" onClick={() => create("template")}><Plus />Nouveau modèle</Button>}>Relance, remerciement, confirmation de visite : un modèle se remplit avec le nom du client et du bien.</EmptyState>}</List>
      : <List>{texts.length ? texts.map((t) => <div key={t.id} className="flex items-center gap-3 px-4 py-3"><button type="button" onClick={() => router.push(`/marketing?texte=${t.id}`)} className="min-w-0 flex-1 text-left"><span className="block truncate font-medium hover:text-brand-ink">{t.title || t.body.slice(0, 80)}</span><span className="block truncate text-sm text-muted" suppressHydrationWarning>{label(MARKETING_KIND, t.kind)} · {propertyFull(t.properties)} · {ago(t.updated_at)}</span></button><Badge tone={t.status === "valide" ? "ok" : "neutral"}>{t.status === "valide" ? "Validé" : "Brouillon"}</Badge><Menu trigger={<Button variant="ghost" size="iconSm" aria-label="Actions"><MoreHorizontal /></Button>} items={[{ label: "Copier le texte", icon: Copy, onSelect: () => void navigator.clipboard.writeText([t.title, t.body].filter(Boolean).join("\n\n")).then(() => toast.success("Texte copié")) }, caps.metier && { label: "Supprimer", icon: Trash2, danger: true, onSelect: () => void remove(t.id, "marketing_contents", "texte") }]} /></div>) : <EmptyState icon={Megaphone} title="Aucun texte" action={<NewText />}>Annonces, emails et publications sont rédigés à partir de la fiche du bien. Rien n’est publié sans vous.</EmptyState>}</List>}</>;
}
function NewText() { const { set } = useQuery(); const [open, setOpen] = useState(false); return <><Button variant="primary" onClick={() => setOpen(true)}><Plus />Rédiger un texte</Button><Modal open={open} onOpenChange={setOpen} title="Pour quel bien ?" footer={<Button onClick={() => setOpen(false)}>Annuler</Button>}><p className="mb-3 text-ink-2">Le texte part de la fiche : plus elle est complète, plus il est précis.</p><EntityPicker autoOpen kind="property" value={null} onChange={(id) => id && set({ bien: id })} /></Modal></>; }

function Editor({ p, cur, fees, phone }: { p: P; cur: Text | null; fees: ListingFees; phone: string | null }) {
  const app = useApp(); const router = useRouter(); const { run, busy } = useRun(); const { edit } = useForms(); const agency = { agent: app.fullName, phone, agency: app.orgName }; const start = (k: ListingKind) => draftListing(k, p, agency, fees);
  const [kind, setKind] = useState<ListingKind>((cur?.kind as ListingKind) ?? "annonce"); const [t, setT] = useState(cur ? { title: cur.title ?? "", body: cur.body } : start("annonce")); const [origin, setOrigin] = useState(cur && cur.origin !== "modele" ? "manuel" : "modele"); const [dirty, setDirty] = useState(!cur); const [touched, setTouched] = useState(false);
  const confirm = useConfirm(); const checks = unverified(`${t.title}\n${t.body}`, p), miss = missingFacts(p); const ok = cur?.status === "valide" && !dirty;
  const replace = async () => !touched || (await confirm({ title: "Remplacer votre texte ?", body: "Vos modifications non enregistrées seront perdues.", confirm: "Remplacer" }));
  const fresh = async (k: ListingKind) => { if (!(await replace())) return; setKind(k); setT(start(k)); setOrigin("modele"); setDirty(true); setTouched(false); };
  const save = () => run(() => saveMarketing(cur?.id ?? null, { property_id: p.id, kind, title: t.title, body: t.body, origin }), "Texte enregistré", (r) => { if (r.ok) { setDirty(false); setTouched(false); if (!cur) router.replace(`/marketing?texte=${r.id}`); } });
  const validate = async () => { if (await confirm({ title: "Valider ce texte ?", body: checks.length ? `À vérifier d’abord : ${checks.join(", ")}. Ces éléments ne figurent pas sur la fiche du bien.` : "Vous confirmez l’avoir relu. La publication reste à faire de votre côté : PILOT IMMO ne publie rien.", confirm: "Je valide" })) run(() => validateMarketing(cur!.id), "Texte validé"); };
  const write_ = (x: Partial<typeof t>) => { setT((o) => ({ ...o, ...x })); setDirty(true); setTouched(true); };
  return (
    <><PageHeader back={{ href: "/marketing", label: "Marketing" }} title={propertyFull(p)} description={ok ? <>Validé par <MemberName id={cur!.validated_by} /></> : undefined}>
        <Button onClick={() => navigator.clipboard.writeText([t.title, t.body].filter(Boolean).join("\n\n")).then(() => toast.success("Texte copié"))}><Copy />Copier</Button>{app.caps.metier && (dirty ? <Button variant="primary" loading={busy} onClick={save}>Enregistrer</Button> : ok ? <Badge tone="ok" icon={Check}>Validé</Badge> : <Button variant="primary" loading={busy} onClick={validate}><BadgeCheck />Valider</Button>)}</PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"><div className="min-w-0 space-y-4"><div className="no-scrollbar overflow-x-auto"><Segmented label="Type de texte" value={kind} onChange={(k) => (cur ? setKind(k) : void fresh(k))} options={toOptions(MARKETING_KIND) as { value: ListingKind; label: string }[]} /></div>
        <div className="space-y-4 rounded-lg border bg-surface p-5"><Field label={kind === "email" ? "Objet" : "Titre"} htmlFor="mt"><Input id="mt" value={t.title} maxLength={200} onChange={(e) => write_({ title: e.target.value })} /></Field><Field label="Texte" htmlFor="mb"><Textarea id="mb" rows={18} value={t.body} onChange={(e) => write_({ body: e.target.value })} /></Field><p className="num text-right text-sm text-muted">{t.body.length.toLocaleString("fr-FR")} caractères</p></div></div>
        <aside className="space-y-5">
          <Panel title="Rédaction" bodyClassName="space-y-3 p-4"><Button className="w-full" onClick={() => fresh(kind)}><FileText />Repartir de la fiche</Button><p className="text-sm text-muted">Le texte est composé à partir des champs de la fiche. Vous le complétez, puis vous le validez.</p><Button className="w-full" asChild><Link href={`/biens/${p.id}/fiche`} target="_blank"><Printer />Fiche commerciale à imprimer</Link></Button></Panel>
          <Panel title="Contrôle avant publication" bodyClassName="space-y-3 p-4 text-sm">{checks.length ? <div className="flex gap-2 text-warn"><CircleAlert className="mt-0.5 size-4 shrink-0" /><p>Absent de la fiche, à vérifier : {checks.join(", ")}.</p></div> : <p className="flex gap-2 text-ok"><Check className="mt-0.5 size-4 shrink-0" />Les équipements et montants cités figurent sur la fiche.</p>}{!!miss.length && <div className="flex gap-2 text-warn"><CircleAlert className="mt-0.5 size-4 shrink-0" /><p>Il manque {miss.join(", ")}. <button type="button" className="font-medium underline" onClick={() => edit("property", p.id, p)}>Compléter la fiche</button></p></div>}<p className="border-t pt-3 text-muted">Ce contrôle repère les équipements et chiffres courants. Il ne remplace pas votre relecture.</p></Panel></aside></div></>
  );
}
