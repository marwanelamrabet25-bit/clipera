"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Checkbox, Dialog, DialogContent } from "@/components/ui/overlays";
import { FOLLOW_UP_TYPES, INTERACTION_TYPES, OUTCOMES } from "@/domain/crm/labels";
import { api } from "@/lib/api-client";
import { atHour, fromLocalInput, toLocalInput } from "@/lib/use-action";
import type { StatusOption } from "@/components/companies/use-crm-meta";

export type InteractionDefaults = {
  type?: (typeof INTERACTION_TYPES)[number]["id"];
  summary?: string;
  outcome?: (typeof OUTCOMES)[number]["id"];
  note?: string;
  aiMessageId?: string;
};

/** Journaliser un appel, un message, un rendez-vous ou une note (avec changement de statut et prochaine action facultatifs). */
export function InteractionDialog({
  open,
  onOpenChange,
  prospectId,
  statuses,
  defaults,
  doNotContact,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  prospectId: string | null;
  statuses: StatusOption[];
  defaults?: InteractionDefaults;
  doNotContact?: boolean;
  onDone: () => void;
}) {
  const [type, setType] = useState<string>("call");
  const [direction, setDirection] = useState<"outbound" | "inbound">("outbound");
  const [when, setWhen] = useState("");
  const [summary, setSummary] = useState("");
  const [outcome, setOutcome] = useState("");
  const [note, setNote] = useState("");
  const [statusId, setStatusId] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [nextAt, setNextAt] = useState("");
  const [createFollowUp, setCreateFollowUp] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(defaults?.type ?? "call");
    setDirection("outbound");
    setWhen(toLocalInput(new Date()));
    setSummary(defaults?.summary ?? "");
    setOutcome(defaults?.outcome ?? "");
    setNote(defaults?.note ?? "");
    setStatusId("");
    setNextAction("");
    setNextAt("");
    setCreateFollowUp(true);
  }, [open, defaults]);

  async function submit() {
    if (!prospectId) return;
    if (!summary.trim()) {
      toast.error("Indiquez un résumé de l'interaction.");
      return;
    }
    if (nextAction.trim() && !nextAt) {
      toast.error("Choisissez la date de la prochaine action.");
      return;
    }
    setBusy(true);
    try {
      const r = await api<{ followUp: unknown }>(`/api/prospects/${prospectId}/interactions`, {
        body: {
          type,
          direction: type === "note" ? null : direction,
          occurredAt: fromLocalInput(when) ?? undefined,
          summary: summary.trim(),
          outcome: outcome || null,
          note,
          nextAction: nextAction.trim() || null,
          nextActionAt: nextAction.trim() ? fromLocalInput(nextAt) : null,
          statusId: statusId || null,
          aiMessageId: defaults?.aiMessageId ?? null,
          createFollowUp: !doNotContact && createFollowUp && Boolean(nextAction.trim()),
        },
      });
      toast.success(r.followUp ? "Interaction journalisée et relance planifiée" : "Interaction journalisée");
      onOpenChange(false);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        wide
        title={defaults?.aiMessageId ? "Marquer le message comme envoyé" : "Journaliser une interaction"}
        description={defaults?.aiMessageId ? "Vous avez envoyé ce message vous-même : notez-le dans le journal. Rien n'est envoyé par l'outil." : "Appel, message, rendez-vous ou note : tout est historisé sur la fiche."}
        footer={
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button variant="primary" onClick={submit} disabled={busy || !prospectId}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              Enregistrer
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type">
            <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
              {INTERACTION_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Date et heure">
            <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </Field>
          {type !== "note" && (
            <Field label="Sens">
              <NativeSelect value={direction} onChange={(e) => setDirection(e.target.value as "outbound" | "inbound")}>
                <option value="outbound">Sortant (vous les avez contactés)</option>
                <option value="inbound">Entrant (ils vous ont contacté)</option>
              </NativeSelect>
            </Field>
          )}
          <Field label="Résultat">
            <NativeSelect value={outcome} onChange={(e) => setOutcome(e.target.value)}>
              <option value="">—</option>
              {OUTCOMES.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Résumé" className="sm:col-span-2">
            <Input value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={300} placeholder="ex. Appel au gérant, intéressé par une refonte" />
          </Field>
          <Field label="Note détaillée" className="sm:col-span-2">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={10000} rows={4} />
          </Field>
          <Field label="Changer le statut (facultatif)">
            <NativeSelect value={statusId} onChange={(e) => setStatusId(e.target.value)}>
              <option value="">Ne pas changer</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <div />
          <Field label="Prochaine action (facultatif)">
            <Input value={nextAction} onChange={(e) => setNextAction(e.target.value)} maxLength={300} placeholder="ex. Rappeler pour fixer un rendez-vous" />
          </Field>
          <Field label="Pour le">
            <Input type="datetime-local" value={nextAt} onChange={(e) => setNextAt(e.target.value)} disabled={!nextAction.trim()} />
          </Field>
          {nextAction.trim() && !doNotContact && (
            <label className="flex items-center gap-2 text-[13px] text-muted sm:col-span-2">
              <Checkbox checked={createFollowUp} onCheckedChange={(v) => setCreateFollowUp(v === true)} />
              Créer la relance correspondante dans « Relances »
            </label>
          )}
          {doNotContact && (
            <p className="rounded-md bg-danger-wash px-3 py-2 text-xs text-danger-soft sm:col-span-2">
              Contact marqué « Ne plus contacter » : aucune relance ne sera créée.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const PRESETS = [
  { label: "Demain 9 h", date: () => atHour(1) },
  { label: "Dans 3 jours", date: () => atHour(3) },
  { label: "Dans 1 semaine", date: () => atHour(7) },
  { label: "Dans 2 semaines", date: () => atHour(14) },
] as const;

/** Planifier une relance (refusée côté serveur pour un contact opposé ou au-delà de la limite fixée). */
export function FollowUpDialog({
  open,
  onOpenChange,
  target,
  defaults,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  target: { prospectId?: string | null; companyId?: string } | null;
  defaults?: { type?: string; title?: string };
  onDone: () => void;
}) {
  const [type, setType] = useState("follow_up");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(defaults?.type ?? "follow_up");
    setTitle(defaults?.title ?? "Relancer");
    setDue(toLocalInput(atHour(3)));
    setNotes("");
  }, [open, defaults]);

  async function submit() {
    const dueAt = fromLocalInput(due);
    if (!title.trim() || !dueAt || !target) {
      toast.error("Titre et date obligatoires.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/follow-ups", { body: { prospectId: target.prospectId ?? undefined, companyId: target.prospectId ? undefined : target.companyId, type, title: title.trim(), notes, dueAt } });
      toast.success("Relance planifiée");
      onOpenChange(false);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Planifier une relance"
        description="La relance apparaîtra dans « Relances », le calendrier et les notifications. Aucun envoi automatique."
        footer={
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button variant="primary" onClick={submit} disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              Planifier
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Field label="Type">
            <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
              {FOLLOW_UP_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Titre">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </Field>
          <Field label="Échéance">
            <Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
            <div className="flex flex-wrap gap-1">
              {PRESETS.map((p) => (
                <Button key={p.label} type="button" size="sm" variant="ghost" onClick={() => setDue(toLocalInput(p.date()))}>
                  {p.label}
                </Button>
              ))}
            </div>
          </Field>
          <Field label="Notes">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} rows={3} />
          </Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}
