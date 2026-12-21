"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AlertTriangle, ArrowRight, House, MoveRight, Phone } from "lucide-react";
import { moveBooking } from "@/app/admin/actions/bookings";
import { AcceptButton, RefuseButton } from "@/components/admin/booking-actions";
import { deleteBlock } from "@/app/admin/actions/availability";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, FormError, Input } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { dateTimeLong, dateTimeShort, duration, euros, hour } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { localHm, localToInstant, localYmd } from "@/lib/time";
import type { CalBlock, CalBooking } from "./types";

export type MoveRequest = { booking: CalBooking; date: string; time: string };

const BLOCK_KIND: Record<CalBlock["kind"], string> = { block: "Indisponible", closure: "Fermeture", vacation: "Congés" };

/** Fiche rapide d'un rendez-vous, sans quitter le calendrier. */
export function BookingSheet({ booking, onClose, onMove }: { booking: CalBooking | null; onClose: () => void; onMove: (r: MoveRequest) => void }) {
  // Saisie « déplacer » propre à la fiche ouverte : une autre fiche repart de zéro.
  const [movingState, setMovingState] = useState<{ id: string; date: string; time: string } | null>(null);
  const moving = movingState && movingState.id === booking?.id ? movingState : null;
  const setMoving = (m: { date: string; time: string } | null) => setMovingState(m && booking ? { id: booking.id, ...m } : null);
  if (!booking) return <Dialog open={false} onClose={onClose} title="" />;
  const b = booking;
  const who = { name: b.name, email: b.email };
  const canMove = b.status === "pending" || b.status === "accepted" || b.status === "confirmed";
  return (
    <Dialog
      open
      onClose={onClose}
      title={b.name}
      description={<span className="tnum">{dateTimeLong(b.startsAt)} · {duration(b.durationMinutes)}</span>}
      footer={
        <Link href={`/admin/reservations/${b.id}`} className={buttonClass("secondary", "md")}>
          Ouvrir la fiche <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={b.status} />
          {b.source === "manual" && <span className="text-[12px] text-fg-3">Ajouté à la main</span>}
          <span className="tnum text-[12px] text-fg-3">{b.reference}</span>
        </div>
        <dl className="divide-y divide-line rounded-md border border-line text-sm">
          <Row label="Prestation">{b.serviceName} · {euros(b.priceCents + b.travelFeeCents)}</Row>
          <Row label="Lieu">
            {b.location === "home" ? (
              <span className="inline-flex items-center gap-1.5"><House className="size-3.5 text-fg-3" aria-hidden="true" /> À domicile{b.city ? ` · ${b.city}` : ""}</span>
            ) : "Au salon"}
          </Row>
          {b.phone && (
            <Row label="Téléphone">
              <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1.5 text-fg underline-offset-4 hover:underline">
                <Phone className="size-3.5 text-fg-3" aria-hidden="true" /> {formatPhone(b.phone)}
              </a>
            </Row>
          )}
        </dl>

        {b.status === "pending" && (
          <div className="flex flex-wrap gap-2">
            <AcceptButton booking={{ id: b.id, starts_at: b.startsAt }} who={who} size="sm" />
            <RefuseButton booking={{ id: b.id, starts_at: b.startsAt }} who={who} size="sm" />
          </div>
        )}

        {canMove && (
          moving ? (
            <form
              className="space-y-3 rounded-md border border-line p-3"
              onSubmit={(e) => { e.preventDefault(); onMove({ booking: b, ...moving }); }}
            >
              <div className="grid grid-cols-2 gap-3">
                <Field label="Nouvelle date" htmlFor="mv-date">
                  <Input id="mv-date" type="date" required value={moving.date} onChange={(e) => setMoving({ ...moving, date: e.target.value })} />
                </Field>
                <Field label="Heure" htmlFor="mv-time">
                  <Input id="mv-time" type="time" step={300} required value={moving.time} onChange={(e) => setMoving({ ...moving, time: e.target.value })} />
                </Field>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setMoving(null)}>Annuler</Button>
                <Button type="submit" variant="primary" size="sm">Continuer</Button>
              </div>
            </form>
          ) : (
            <Button size="sm" icon={<MoveRight className="size-3.5" />} onClick={() => setMoving({ date: localYmd(b.startsAt), time: localHm(b.startsAt) })}>
              Déplacer
            </Button>
          )
        )}
      </div>
    </Dialog>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-3 px-3 py-2.5">
      <dt className="text-fg-3">{label}</dt>
      <dd className="min-w-0 text-fg">{children}</dd>
    </div>
  );
}

/**
 * Confirmation obligatoire avant tout déplacement : rien n'est modifié sans validation explicite,
 * et le client n'est prévenu que si la case est cochée.
 */
export function MoveDialog({ request, onClose }: { request: MoveRequest | null; onClose: () => void }) {
  const [notify, setNotify] = useState(Boolean(request?.booking.email));
  const [error, setError] = useState<{ msg: string; force: boolean } | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  // Nouveau déplacement demandé : choix et message d'erreur repartent de zéro (ajustement pendant le rendu, sans effet).
  const [shown, setShown] = useState(request);
  if (shown !== request) {
    setShown(request);
    setError(null);
    setNotify(Boolean(request?.booking.email));
  }
  if (!request) return <Dialog open={false} onClose={onClose} title="" />;
  const { booking: b, date, time } = request;
  let target: Date | null = null;
  try {
    target = localToInstant(date, time);
    if (Number.isNaN(target.getTime())) target = null;
  } catch {
    target = null;
  }
  const unchanged = target?.getTime() === new Date(b.startsAt).getTime();
  const go = (force: boolean) => {
    if (!target) return;
    start(async () => {
      const r = await moveBooking(b.id, target!.toISOString(), notify && Boolean(b.email), force);
      if (r.ok) {
        toast.success(r.message ?? "Rendez-vous déplacé.");
        onClose();
      } else setError({ msg: r.error, force: Boolean(r.canForce) });
    });
  };
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Déplacer le rendez-vous ?"
      description={b.name}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" loading={pending} disabled={!target || unchanged} onClick={() => go(false)}>Déplacer</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md border border-line p-3 text-sm">
          <div>
            <p className="text-[12px] text-fg-3">Actuellement</p>
            <p className="tnum text-fg-2 line-through decoration-fg-3">{dateTimeShort(b.startsAt)}</p>
          </div>
          <ArrowRight className="size-4 text-fg-3" aria-hidden="true" />
          <div>
            <p className="text-[12px] text-fg-3">Nouveau</p>
            <p className="tnum font-semibold text-fg">{target ? dateTimeShort(target) : "Horaire invalide"}</p>
          </div>
        </div>
        {target && <p className="text-[13px] text-fg-3">Fin prévue à {hour(new Date(target.getTime() + b.durationMinutes * 60_000))}.</p>}
        {b.email ? (
          <Checkbox label={<>Prévenir le client par e-mail <span className="text-fg-3">({b.email})</span></>} checked={notify} onChange={(e) => setNotify(e.target.checked)} />
        ) : (
          <p className="flex items-start gap-2 text-[13px] text-fg-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red" aria-hidden="true" />
            Pas d&apos;adresse e-mail : préviens le client par téléphone{b.phone ? ` (${formatPhone(b.phone)})` : ""}.
          </p>
        )}
        {error && (
          error.force ? (
            <div className="flex items-start gap-3 rounded-sm border border-line-strong p-3 text-[13px] text-fg-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red" aria-hidden="true" />
              <div className="flex-1">
                {error.msg}
                <div className="mt-2">
                  <Button size="sm" loading={pending} onClick={() => go(true)}>Déplacer quand même</Button>
                </div>
              </div>
            </div>
          ) : <FormError message={error.msg} />
        )}
      </div>
    </Dialog>
  );
}

export function BlockSheet({ block, onClose }: { block: CalBlock | null; onClose: () => void }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  if (!block) return <Dialog open={false} onClose={onClose} title="" />;
  const end = new Date(block.endsAt);
  const lastDay = new Date(end.getTime() - 1);
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={`${BLOCK_KIND[block.kind]}${block.label ? ` · ${block.label}` : ""}`}
      description={
        block.allDay
          ? localYmd(block.startsAt) === localYmd(lastDay)
            ? `Toute la journée du ${dateTimeLong(block.startsAt).replace(/ à .*$/, "")}`
            : `Du ${dateTimeLong(block.startsAt).replace(/ à .*$/, "")} au ${dateTimeLong(lastDay).replace(/ à .*$/, "")} inclus`
          : `${dateTimeShort(block.startsAt)} → ${dateTimeShort(block.endsAt)}`
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Fermer</Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() => start(async () => {
              const r = await deleteBlock(block.id);
              if (r.ok) { toast.success(r.message ?? "Période débloquée"); onClose(); }
              else toast.error(r.error);
            })}
          >
            Débloquer
          </Button>
        </>
      }
    >
      <p className="text-sm text-fg-2">Aucun client ne peut réserver sur cette période. La supprimer rouvre les créneaux correspondants.</p>
    </Dialog>
  );
}
