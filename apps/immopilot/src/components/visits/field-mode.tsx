"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Check, CloudOff, MessageCircle, Play, Square, X } from "lucide-react";
import { toast } from "sonner";
import { startVisit } from "@/lib/actions/records";
import type { VisitFull } from "@/lib/visit";
import { Button } from "../ui/button";
import { useForms } from "../forms";
import { useUi } from "../shell/shell";
import { useOnline } from "../shell/offline";
import { clock } from "../assistant/recorder";
import { ReportForm, visitTitle, when } from "./report-form";
import { VisitInfo } from "./info";
/** Mode terrain : une étape à la fois, gros boutons, utilisable d'une main et sans réseau pendant la visite. */
export function FieldMode({ v }: { v: VisitFull }) {
  const router = useRouter(); const online = useOnline(); const { openAssistant } = useUi(); const { create } = useForms(); const [step, setStep] = useState<"avant" | "pendant" | "apres" | "fin">(v.visit_reports ? "fin" : v.status === "en_cours" ? "pendant" : v.status === "terminee" ? "apres" : "avant"); const [t0, setT0] = useState(v.started_at ? Date.parse(v.started_at) : 0); const [sec, setSec] = useState(0); const [busy, setBusy] = useState(false); const [synced, setSynced] = useState(true);
  useEffect(() => { if (step !== "pendant" || !t0) return; const f = () => setSec(Math.max(0, Math.floor((Date.now() - t0) / 1000))); const i = setInterval(f, 1000); return () => clearInterval(i); }, [step, t0]);
  const go = async () => { setBusy(true); try { const r = await startVisit(v.id); if (!r.ok) { toast.error(r.error); setBusy(false); return; } } catch { toast.warning("Pas de réseau : la visite continue, le compte rendu sera envoyé plus tard."); } setT0(Date.now()); setStep("pendant"); setBusy(false); };
  const over = sec > 6 * 3600;
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-navy px-4 py-3 text-white"><Button variant="ghost" size="icon" aria-label="Quitter le mode terrain" className="-ml-2 text-white hover:bg-white/10 hover:text-white" onClick={() => router.push(`/visites/${v.id}`)}><X /></Button><div className="min-w-0 flex-1"><p className="truncate font-medium">{visitTitle(v)}</p><p className="num text-sm text-white/65">{step === "pendant" ? (over ? "Visite en cours" : `Visite en cours, ${clock(sec)}`) : when(v)}</p></div>{!online && <span className="flex items-center gap-1 text-sm text-[#fdb022]"><CloudOff className="size-4" />Hors ligne</span>}</header>
      <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-32 pt-5">
        {step === "avant" && <><h1 className="mb-4 text-xl font-semibold text-navy">Avant d’entrer</h1><VisitInfo v={v} /></>}
        {step === "pendant" && <><h1 className="mb-1 text-xl font-semibold text-navy">Pendant la visite</h1><p className="mb-5 text-ink-2">Notez au fil de l’eau, ou terminez d’abord. Tout reste sur cet appareil jusqu’à l’enregistrement.</p><ReportForm v={v} big onSaved={(s) => { setSynced(s); setStep("fin"); }} /><details className="mt-8 rounded-lg border bg-surface"><summary className="px-4 py-3.5 font-medium">Fiche du bien et du client</summary><div className="border-t p-4"><VisitInfo v={v} /></div></details></>}
        {step === "apres" && <><h1 className="mb-5 text-xl font-semibold text-navy">Compte rendu</h1><ReportForm v={v} big onSaved={(s) => { setSynced(s); setStep("fin"); }} /></>}
        {step === "fin" && <div className="py-10 text-center"><span className={`mx-auto mb-5 grid size-14 place-items-center rounded-full ${synced ? "bg-ok-wash text-ok" : "bg-warn-wash text-warn"}`}>{synced ? <Check className="size-7" /> : <CloudOff className="size-7" />}</span><h1 className="text-xl font-semibold text-navy">{synced ? "Visite terminée" : "Compte rendu en attente d’envoi"}</h1><p className="mx-auto mt-1 max-w-xs text-ink-2">{synced ? "Le compte rendu est dans la fiche du client et celle du bien." : "Il est gardé sur cet appareil et partira dès le retour du réseau. Ne vous déconnectez pas d’ici là."}</p><div className="mx-auto mt-8 grid max-w-xs gap-2.5"><Button size="lg" onClick={() => create("appointment", { contact_id: v.contact_id, property_id: v.property_id, type: "rdv_acheteur" }, { stay: true })}><CalendarPlus />Planifier la suite</Button><Button size="lg" variant="primary" asChild><Link href="/tableau-de-bord">Retour à ma journée</Link></Button></div></div>}
      </div>
      {(step === "avant" || step === "pendant") && <footer className="safe-b fixed inset-x-0 bottom-0 z-20 border-t bg-surface"><div className="mx-auto flex max-w-xl gap-2 px-4 py-3">{online && <Button size="lg" onClick={() => openAssistant()} aria-label="Parler à l’assistant"><MessageCircle className="text-brand" />Assistant</Button>}{step === "avant" ? <Button size="lg" variant="primary" className="flex-1" loading={busy} onClick={go}>{!busy && <Play />}Démarrer la visite</Button> : <Button size="lg" className="flex-1" onClick={() => setStep("apres")}><Square />Terminer la visite</Button>}</div></footer>}
    </div>
  );
}
