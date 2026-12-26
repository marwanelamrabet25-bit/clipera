"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Download, Eye, FileText, Image as Img, Lock, MoreHorizontal, Pencil, Trash2, TriangleAlert, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { browserClient } from "@/lib/supabase/client";
import { DOC_CATEGORY, label, toOptions } from "@/lib/constants";
import { dateMid, fileSize, plural } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { addDocument, deleteDocument, documentUrl } from "@/lib/actions/records";
import type { DocumentRow } from "@/lib/queries";
import { Button } from "../ui/button";
import { Select, Switch } from "../ui/field";
import { EmptyState } from "../ui/misc";
import { Menu, Modal, useConfirm } from "../ui/overlay";
import { useForms } from "../forms";
import { useApp } from "../app-context";
import { List, useRun } from "./bits";

const MAX = 25 * 1024 * 1024;
const OK = /\.(pdf|jpe?g|png|webp|heic|docx?|xlsx?|odt|ods|txt|csv)$/i;
const guess = (n: string) => { const x = n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); return ([["mandat", "mandat_signe"], ["cni|identite|passeport", "piece_identite"], ["titre", "titre_propriete"], ["dpe", "dpe"], ["diag|amiante|plomb|electri", "diagnostics"], ["fonciere", "taxe_fonciere"], ["offre", "offre_signee"], ["compromis|promesse", "compromis"], ["financement|pret|banque", "financement"], ["acte", "acte"], ["copro|reglement|pv", "copropriete"], ["estimation|avis", "estimation"], ["plan|photo", "photo_plan"]] as const).find(([r]) => new RegExp(r).test(x))?.[1] ?? "autre"; };
type Links = { contact_id?: string | null; property_id?: string | null; mandate_id?: string | null; transaction_id?: string | null };

/** Choix des fichiers, classement, puis envoi réel vers le stockage privé. */
export function UploadButton({ links = {}, category, children, variant = "secondary", size = "md" }: { links?: Links; category?: string; children?: React.ReactNode; variant?: "primary" | "secondary" | "ghost" | "soft"; size?: "sm" | "md" }) {
  const app = useApp(); const router = useRouter(); const input = useRef<HTMLInputElement>(null); const [files, setFiles] = useState<{ file: File; cat: string; state: "" | "envoi" | "ok" | "echec"; why?: string }[]>([]); const [busy, setBusy] = useState(false); const [secret, setSecret] = useState(false);
  const choose = (l: FileList | null) => { const all = [...(l ?? [])]; const bad = all.filter((f) => f.size > MAX || !OK.test(f.name)); if (bad.length) toast.error(`${bad.map((b) => b.name).join(", ")} : format non pris en charge ou fichier de plus de 25 Mo.`); setFiles(all.filter((f) => !bad.includes(f)).map((file) => ({ file, cat: category ?? guess(file.name), state: "" }))); if (input.current) input.current.value = ""; };
  const send = async () => {
    setBusy(true); const db = browserClient(); let ok = 0; const upd = (i: number, p: object) => setFiles((x) => x.map((f, k) => (k === i ? { ...f, ...p } : f)));
    for (const [i, f] of files.entries()) {
      if (f.state === "ok") { ok++; continue; } upd(i, { state: "envoi" });
      const path = `${app.org}/${crypto.randomUUID()}/${f.file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.-]+/g, "-").slice(-80)}`; const type = f.file.type || "application/octet-stream";
      const up = await db.storage.from("documents").upload(path, f.file, { contentType: type }).catch(() => null);
      if (!up || up.error) { upd(i, { state: "echec", why: "L’envoi a été interrompu." }); continue; }
      const r = await addDocument({ name: f.file.name.replace(/\.[^.]+$/, "").slice(0, 200) || "Document", category: f.cat, visibility: secret ? "restreint" : "organisation", ...links }, { path, mime: type, size: f.file.size }).catch(() => ({ ok: false as const, error: "Connexion interrompue." }));
      if (r.ok) { ok++; upd(i, { state: "ok" }); } else { await db.storage.from("documents").remove([path]); upd(i, { state: "echec", why: r.error }); }
    }
    setBusy(false); router.refresh(); if (ok === files.length) { toast.success(ok > 1 ? `${ok} documents ajoutés` : "Document ajouté"); setFiles([]); }
  };
  return (
    <><input ref={input} type="file" multiple hidden accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx,.xls,.xlsx,.odt,.ods,.txt,.csv" onChange={(e) => choose(e.target.files)} /><Button variant={variant} size={size} onClick={() => input.current?.click()}><Upload />{children ?? "Ajouter un document"}</Button>
      <Modal open={!!files.length} onOpenChange={(o) => !o && !busy && setFiles([])} className="max-w-lg" title={files.length > 1 ? `Classer ${files.length} documents` : "Classer le document"} footer={<><Button disabled={busy} onClick={() => setFiles([])}>Annuler</Button><Button variant="primary" loading={busy} onClick={send}>{files.some((f) => f.state === "echec") ? "Réessayer" : "Ajouter"}</Button></>}>
        <ul className="scroll-soft max-h-[50dvh] space-y-3 overflow-y-auto">{files.map((f, i) => <li key={i} className="grid gap-2 sm:grid-cols-[1fr_200px] sm:items-center"><span className="min-w-0"><span className="block truncate text-ink">{f.file.name}</span><span className={cn("block text-sm", f.state === "echec" ? "text-bad" : "text-muted")}>{f.state === "echec" ? f.why : f.state === "envoi" ? "Envoi en cours…" : f.state === "ok" ? "Ajouté" : fileSize(f.file.size)}</span></span><Select aria-label={`Catégorie de ${f.file.name}`} value={f.cat} disabled={busy} options={toOptions(DOC_CATEGORY)} onChange={(e) => setFiles((x) => x.map((y, k) => (k === i ? { ...y, cat: e.target.value } : y)))} /></li>)}</ul>
        <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3"><span className="text-sm">Réserver à la direction et à moi</span><Switch label="Réserver à la direction et à moi" checked={secret} onChange={setSecret} /></div>
      </Modal></>
  );
}

export function useDocument() {
  const [view, setView] = useState<{ url: string; mime: string; name: string; id: string } | null>(null);
  const download = async (id: string) => { const r = await documentUrl(id, true); if (r.ok && r.data) window.location.assign(r.data.url); else if (!r.ok) toast.error(r.error); };
  const open = async (id: string) => { const r = await documentUrl(id); if (!r.ok || !r.data) { toast.error(r.ok ? "Fichier introuvable." : r.error); return; } if (/pdf|^image\/(png|jpe?g|webp)/.test(r.data.mime)) setView({ ...r.data, id }); else await download(id); };
  const viewer = <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} title={view?.name ?? ""} className="flex h-[92dvh] max-w-5xl flex-col [&>div:first-of-type]:min-h-0 [&>div:first-of-type]:flex-1" footer={<><Button onClick={() => view && download(view.id)}><Download />Télécharger</Button><Button variant="primary" onClick={() => setView(null)}>Fermer</Button></>}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {view && (view.mime.includes("pdf") ? <iframe src={view.url} title={view.name} className="h-full w-full rounded-md border" /> : <img src={view.url} alt={view.name} className="mx-auto h-full max-w-full object-contain" />)}</Modal>;
  return { open, download, viewer };
}
export function useDocMenu() {
  const { edit } = useForms(); const confirm = useConfirm(); const { run } = useRun(); const doc = useDocument();
  const menu = (d: DocumentRow) => [{ label: "Ouvrir", icon: Eye, onSelect: () => void doc.open(d.id) }, { label: "Télécharger", icon: Download, onSelect: () => void doc.download(d.id) }, { label: "Modifier", icon: Pencil, onSelect: () => edit("document", d.id, d) }, "sep" as const, { label: "Supprimer", icon: Trash2, danger: true, onSelect: async () => { if (await confirm({ title: "Supprimer ce document ?", body: `« ${d.name} » sera définitivement supprimé.`, confirm: "Supprimer", danger: true })) run(() => deleteDocument(d.id), "Document supprimé"); } }];
  return { menu, ...doc };
}
export const DocIcon = ({ mime }: { mime: string }) => <span className={cn("grid size-9 shrink-0 place-items-center rounded-md", mime.includes("pdf") ? "bg-bad-wash text-bad" : mime.startsWith("image") ? "bg-brand-wash text-brand-ink" : "bg-sunken text-muted")}>{mime.startsWith("image") ? <Img className="size-4" /> : <FileText className="size-4" />}</span>;
export const DocLinks = ({ d }: { d: DocumentRow }) => { const l = [d.transactions && [`/transactions/${d.transactions.id}`, d.transactions.title], d.mandates && [`/mandats/${d.mandates.id}`, d.mandates.number ? `Mandat n° ${d.mandates.number}` : "Mandat"], d.properties && [`/biens/${d.properties.id}`, propertyFull(d.properties)], d.contacts && [`/clients/${d.contacts.id}`, d.contacts.display_name]].filter(Boolean) as string[][]; return l.length ? <span className="truncate">{l.map(([h, t], i) => <span key={h}>{i > 0 && " · "}<Link href={h} className="hover:text-brand-ink">{t}</Link></span>)}</span> : <span className="text-muted">Non rattaché</span>; };

export function DocumentPanel({ docs, links, missing = [] }: { docs: DocumentRow[]; links: Links; missing?: { category: string; label: string }[] }) {
  const { menu, open, viewer } = useDocMenu();
  return (
    <div className="space-y-4">
      {!!missing.length && <div className="rounded-lg border border-warn-line bg-warn-wash p-4"><p className="flex items-center gap-2 font-medium text-warn"><TriangleAlert className="size-4" />{plural(missing.length, "document manquant", "documents manquants")}</p><ul className="mt-3 space-y-2">{missing.map((m) => <li key={m.category} className="flex items-center justify-between gap-3"><span>{m.label}</span><UploadButton size="sm" links={links} category={m.category}>Ajouter</UploadButton></li>)}</ul></div>}
      {docs.length ? <><div className="flex justify-end"><UploadButton links={links} /></div><List>{docs.map((d) => <div key={d.id} className="flex items-center gap-3 px-4 py-2.5"><DocIcon mime={d.mime_type} /><button type="button" onClick={() => open(d.id)} className="min-w-0 flex-1 text-left"><span className="flex items-center gap-1.5 hover:text-brand-ink"><span className="truncate">{d.name}</span>{d.visibility === "restreint" && <Lock className="size-3.5 shrink-0 text-muted" aria-label="Accès restreint" />}</span><span className="num block text-sm text-muted">{label(DOC_CATEGORY, d.category)} · {fileSize(d.size_bytes)} · {dateMid(d.created_at)}</span></button><Menu items={menu(d)} trigger={<Button variant="ghost" size="iconSm" aria-label="Actions"><MoreHorizontal /></Button>} /></div>)}</List></>
        : <List><EmptyState icon={FileText} title="Aucun document" action={<UploadButton links={links} />}>PDF, images et fichiers bureautiques, jusqu’à 25 Mo.</EmptyState></List>}{viewer}
    </div>
  );
}
