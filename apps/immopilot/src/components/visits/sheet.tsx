"use client";
import Link from "next/link";
import { useState } from "react";
import { Footprints, Mic, Pencil, PencilLine } from "lucide-react";
import { INTEREST, INTEREST_TONE, VISIT_STATUS, VISIT_TONE, label } from "@/lib/constants";
import { dateTime } from "@/lib/format";
import type { VisitFull } from "@/lib/visit";
import { Button } from "../ui/button";
import { Badge, Facts, Panel } from "../ui/misc";
import { RecordHeader, useNow } from "../records/bits";
import { useEditAppointment } from "../records/appointments";
import { useApp } from "../app-context";
import { useUi } from "../shell/shell";
import { ReportForm, visitTitle, when } from "./report-form";
import { VisitInfo } from "./info";
export function VisitSheet({ v }: { v: VisitFull }) {
  const editAppt = useEditAppointment(); const { openAssistant } = useUi(); const { ai, voice } = useApp(); const r = v.visit_reports; const [editing, setEditing] = useState(false); const past = Date.parse(v.scheduled_at) < useNow(); const off = v.status === "annulee";
  return (
    <><RecordHeader back={{ href: "/visites", label: "Visites" }} title={visitTitle(v)} badges={<Badge tone={VISIT_TONE[v.status]}>{label(VISIT_STATUS, v.status)}</Badge>} sub={<span className="num">{when(v)}</span>}>{!off && !r && <Button variant={past ? "secondary" : "primary"} asChild className="max-md:flex-1"><Link href={`/visites/${v.id}/terrain`}><Footprints />Mode terrain</Link></Button>}<Button onClick={() => v.appointments && editAppt(v.appointments.id)}><Pencil />Modifier</Button></RecordHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">{r && !editing ? <Panel title="Compte rendu" action={<Button variant="ghost" size="sm" onClick={() => setEditing(true)}><PencilLine />Modifier</Button>} bodyClassName="p-5"><Facts cols={1} items={[["Intérêt", r.interest && <Badge tone={INTEREST_TONE[r.interest]}>{label(INTEREST, r.interest)}</Badge>], ["Ce qui a plu", r.positives.join(", ")], ["Ce qui a freiné", r.negatives.join(", ")], ["Observations", r.comments && <span className="whitespace-pre-line">{r.comments}</span>], ["Questions", r.questions], ["Suite prévue", r.next_action]]} /><p className="mt-5 border-t pt-3 text-sm text-muted">Enregistré le {dateTime(r.updated_at)}{r.source !== "manuel" && ", à partir d’une dictée"}</p></Panel>
          : off ? <p className="rounded-lg border bg-surface p-5 text-ink-2">Cette visite a été annulée. Modifiez le rendez-vous pour la rétablir.</p>
          : <Panel title="Compte rendu" action={ai && voice && !r && <Button size="sm" variant="soft" onClick={() => openAssistant(undefined, true)}><Mic />Raconter à l’assistant</Button>} bodyClassName="p-5">{!past && <p className="mb-5 rounded-md bg-sunken px-3 py-2 text-sm text-ink-2">La visite n’a pas encore eu lieu. Enregistrer un compte rendu la marquera comme terminée.</p>}<ReportForm v={v} onSaved={() => setEditing(false)} onSkip={editing ? () => setEditing(false) : undefined} /></Panel>}
          {v.appointments?.notes && <Panel title="Notes du rendez-vous" bodyClassName="p-4"><p className="whitespace-pre-line">{v.appointments.notes}</p></Panel>}</div>
        <VisitInfo v={v} /></div></>
  );
}
