"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CloudOff } from "lucide-react";
import { toast } from "sonner";
import { INTEREST, NEGATIVES, POSITIVES, toOptions } from "@/lib/constants";
import { addDays, dateMid, time } from "@/lib/format";
import { propertyName } from "@/lib/names";
import { saveVisitReport } from "@/lib/actions/records";
import { dropDraft, putDraft, readDrafts, type VisitDraft } from "@/lib/drafts";
import type { VisitFull } from "@/lib/visit";
import { Button } from "../ui/button";
import { Chips, Field, Input, Switch, Textarea } from "../ui/field";
import { useApp } from "../app-context";
import { Dictate } from "../assistant/recorder";

type R = { interest: string; positives: string[]; negatives: string[]; questions: string; comments: string; next_action: string };
/** Compte rendu court. Chaque frappe est gardée sur l'appareil jusqu'à la confirmation du serveur. */
export function ReportForm({ v, onSaved, big, onSkip }: { v: VisitFull; onSaved: (synced: boolean) => void; big?: boolean; onSkip?: () => void }) {
  const { today } = useApp(); const router = useRouter(); const x = v.visit_reports; const init: R = { interest: x?.interest ?? "", positives: x?.positives ?? [], negatives: x?.negatives ?? [], questions: x?.questions ?? "", comments: x?.comments ?? "", next_action: x?.next_action ?? "" };
  const [r, setR] = useState(init); const [follow, setFollow] = useState(!x && !!v.contact_id); const [due, setDue] = useState(addDays(today, 2)); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null); const [restored, setRestored] = useState(false); const [voiced, setVoiced] = useState(false); const touched = useRef(false);
  useEffect(() => { const d = readDrafts()[v.id]; if (d) { const t = setTimeout(() => { setR({ ...init, ...(d.report as Partial<R>) }); setFollow(!!d.followUp); if (d.followUp) setDue(d.followUp.due_date); setRestored(true); touched.current = true; }, 0); return () => clearTimeout(t); } }, [v.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const followUp = () => (follow && due ? { title: r.next_action.trim().slice(0, 190) || `Relancer ${v.contacts?.display_name ?? "le visiteur"} après la visite`, due_date: due, contact_id: v.contact_id, property_id: v.property_id } : null);
  const draft = (ready: boolean): VisitDraft => ({ visit_id: v.id, title: `Visite du ${dateMid(v.scheduled_at)}`, report: { ...r, visit_id: v.id, source: voiced ? "vocal" : "manuel" }, followUp: followUp(), ready, saved_at: new Date().toISOString() });
  useEffect(() => { if (touched.current) putDraft(draft(false)); }); // brouillon à jour à chaque rendu
  const set = (p: Partial<R>) => { touched.current = true; setErr(null); setR((o) => ({ ...o, ...p })); };
  const toggle = (k: "positives" | "negatives") => ({ options: (k === "positives" ? POSITIVES : NEGATIVES).map((o) => ({ value: o, label: o })), value: r[k], onChange: (l: string | string[]) => set({ [k]: l as string[] }) }); const extra = (k: "positives" | "negatives", base: string[]) => r[k].filter((z) => !base.includes(z));
  const save = async () => {
    if (!r.interest && !r.positives.length && !r.negatives.length && !r.comments.trim() && !r.questions.trim()) { setErr("Indiquez au moins l’intérêt du visiteur ou une observation."); return; }
    setBusy(true); const d = draft(true); const offline = () => { if (putDraft(d)) { touched.current = false; toast.warning("Pas de réseau : compte rendu gardé sur cet appareil", { description: "Il sera envoyé dès le retour de la connexion." }); onSaved(false); } else setErr("Pas de réseau, et cet appareil refuse le stockage local. Gardez cette page ouverte."); };
    if (!navigator.onLine) { offline(); setBusy(false); return; }
    try { const res = await saveVisitReport(d.report, d.followUp); if (res.ok) { touched.current = false; dropDraft(v.id); toast.success(d.followUp ? "Compte rendu enregistré, relance planifiée" : "Compte rendu enregistré"); router.refresh(); onSaved(true); } else setErr(res.error); } catch { offline(); }
    setBusy(false);
  };
  return (
    <div className="space-y-6">
      {restored && <p className="flex items-center gap-2 rounded-md bg-warn-wash px-3 py-2 text-sm text-warn"><CloudOff className="size-4 shrink-0" />Vos notes sont gardées sur cet appareil. Elles ne sont pas encore enregistrées dans la fiche.</p>}
      <Field label="Intérêt du visiteur"><Chips label="Intérêt" options={toOptions(INTEREST)} value={r.interest} onChange={(i) => set({ interest: i as string })} /></Field>
      <Field label="Ce qui a plu"><Chips multiple label="Points forts" {...toggle("positives")} />{extra("positives", POSITIVES).length > 0 && <p className="mt-2 text-sm text-ink-2">Aussi : {extra("positives", POSITIVES).join(", ")}</p>}</Field>
      <Field label="Ce qui a freiné"><Chips multiple label="Freins" {...toggle("negatives")} />{extra("negatives", NEGATIVES).length > 0 && <p className="mt-2 text-sm text-ink-2">Aussi : {extra("negatives", NEGATIVES).join(", ")}</p>}</Field>
      <Field label="Observations" htmlFor="obs"><Textarea id="obs" rows={big ? 4 : 5} value={r.comments} onChange={(e) => set({ comments: e.target.value })} placeholder="Réactions, questions, délai, financement…" /><Dictate className="mt-2" label="Dicter mes observations" onText={(t) => { setVoiced(true); setR((o) => ({ ...o, comments: [o.comments.trim(), t].filter(Boolean).join("\n") })); touched.current = true; }} /></Field>
      <div className="space-y-4 rounded-lg border bg-canvas/60 p-4"><div className="flex items-center justify-between gap-3"><span className="font-medium">Prévoir une relance</span><Switch label="Prévoir une relance" checked={follow} onChange={(f) => { touched.current = true; setFollow(f); }} /></div>
        {follow && <div className="grid gap-3 sm:grid-cols-[1fr_170px]"><Field label="À faire" htmlFor="na"><Input id="na" value={r.next_action} placeholder={`Relancer ${v.contacts?.display_name ?? "le visiteur"}`} onChange={(e) => set({ next_action: e.target.value })} /></Field><Field label="Pour le" htmlFor="due"><Input id="due" type="date" value={due} min={today} onChange={(e) => { touched.current = true; setDue(e.target.value); }} /></Field></div>}</div>
      {err && <p role="alert" className="rounded-md border border-bad-line bg-bad-wash px-3 py-2.5 text-sm text-bad">{err}</p>}
      <div className="flex gap-2">{onSkip && <Button size="lg" onClick={onSkip}>Plus tard</Button>}<Button variant="primary" size={big ? "lg" : "md"} className={big ? "flex-1" : ""} loading={busy} onClick={save}>{x ? "Mettre à jour" : "Enregistrer le compte rendu"}</Button></div>
    </div>
  );
}
export const visitTitle = (v: VisitFull) => `${v.contacts?.display_name ?? "Visiteur"} · ${propertyName(v.properties)}`;
export const when = (v: VisitFull) => `${dateMid(v.scheduled_at)} à ${time(v.scheduled_at)}`;
