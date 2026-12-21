"use client";
import { useState, useTransition, type ReactNode } from "react";
import { AlertTriangle, Ban, Check, CheckCheck, Pencil, RotateCcw, Send, X } from "lucide-react";
import {
  acceptBooking, cancelBooking, completeBooking, refuseBooking, reopenBooking, resendConfirmation, retryEmail, updateBooking, updateBookingPrice,
  type UpdateBookingInput,
} from "@/app/admin/actions/bookings";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/admin/result";
import { dateTimeLong, euros } from "@/lib/format";
import { localHm, localYmd } from "@/lib/time";
import type { Booking, Service } from "@/lib/types";

type Size = "sm" | "md";
type Who = { name: string; email: string | null };

/** Exécute une action serveur et affiche son résultat (toast de succès, ou erreur renvoyée). */
function useRun() {
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult<unknown>>, onOk?: () => void, onErr?: (r: Extract<ActionResult<unknown>, { ok: false }>) => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(r.message ?? "C'est fait.");
        onOk?.();
      } else if (onErr) onErr(r);
      else toast.error(r.error);
    });
  return { pending, run };
}

function ForceNotice({ pending, onForce, children }: { pending: boolean; onForce: () => void; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-sm border border-line-strong p-3 text-[13px] text-fg-2">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red" aria-hidden="true" />
      <div className="flex-1">
        {children}
        <div className="mt-2">
          <Button type="button" size="sm" loading={pending} onClick={onForce}>Continuer quand même</Button>
        </div>
      </div>
    </div>
  );
}

// ── Accepter ─────────────────────────────────────────────────────────────
export function AcceptButton({ booking, who, size = "md", className }: { booking: Pick<Booking, "id" | "starts_at">; who: Who; size?: Size; className?: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<{ msg: string; force: boolean } | null>(null);
  const { pending, run } = useRun();
  const go = (force: boolean) => run(() => acceptBooking(booking.id, force), () => setOpen(false), (r) => setError({ msg: r.error, force: Boolean(r.canForce) }));
  return (
    <>
      <Button variant="primary" size={size} icon={<Check className="size-4" />} onClick={() => { setError(null); setOpen(true); }} className={className}>Accepter</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Accepter la demande ?"
        description={<>{who.name} · {dateTimeLong(booking.starts_at)}</>}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Retour</Button>
            <Button variant="primary" loading={pending} onClick={() => go(false)}>Accepter la demande</Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-fg-2">
          <p>Le créneau est réservé. {who.email ? <>Un e-mail est envoyé à <span className="text-fg">{who.email}</span> avec le bouton « Confirmer mon rendez-vous ».</> : "Ce client n'a pas d'e-mail : le lien ne pourra pas lui être envoyé."}</p>
          <p className="text-[13px] text-fg-3">Le rendez-vous devient définitif quand le client confirme.</p>
          {error && (error.force ? <ForceNotice pending={pending} onForce={() => go(true)}>{error.msg}</ForceNotice> : <FormError message={error.msg} />)}
        </div>
      </Dialog>
    </>
  );
}

// ── Refuser ──────────────────────────────────────────────────────────────
export function RefuseButton({ booking, who, size = "md", className }: { booking: Pick<Booking, "id" | "starts_at">; who: Who; size?: Size; className?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(Boolean(who.email));
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useRun();
  return (
    <>
      <Button variant="danger" size={size} icon={<X className="size-4" />} onClick={() => { setError(null); setOpen(true); }} className={className}>Refuser</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Refuser la demande ?"
        description={<>{who.name} · {dateTimeLong(booking.starts_at)}</>}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Retour</Button>
            <Button variant="accent" loading={pending} onClick={() => run(() => refuseBooking(booking.id, reason, notify), () => setOpen(false), (r) => setError(r.error))}>Refuser la demande</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Motif" htmlFor={`refuse-${booking.id}`} optional hint={notify ? "Il sera indiqué au client dans l'e-mail." : "Gardé dans l'historique."}>
            <Textarea id={`refuse-${booking.id}`} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="Ex. : je ne suis pas disponible ce jour-là." />
          </Field>
          <Checkbox label="Prévenir le client par e-mail" checked={notify} disabled={!who.email} onChange={(e) => setNotify(e.target.checked)} />
          <p className="text-[13px] text-fg-3">Le créneau redevient libre immédiatement.</p>
          <FormError message={error} />
        </div>
      </Dialog>
    </>
  );
}

// ── Annuler ──────────────────────────────────────────────────────────────
export function CancelButton({ booking, who, size = "md", className }: { booking: Pick<Booking, "id" | "starts_at">; who: Who; size?: Size; className?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(Boolean(who.email));
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useRun();
  return (
    <>
      <Button variant="danger" size={size} icon={<Ban className="size-4" />} onClick={() => { setError(null); setOpen(true); }} className={className}>Annuler le rendez-vous</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Annuler ce rendez-vous ?"
        description={<>{who.name} · {dateTimeLong(booking.starts_at)}</>}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Retour</Button>
            <Button variant="accent" loading={pending} onClick={() => run(() => cancelBooking(booking.id, reason, notify), () => setOpen(false), (r) => setError(r.error))}>Annuler le rendez-vous</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Motif" htmlFor={`cancel-${booking.id}`} optional>
            <Textarea id={`cancel-${booking.id}`} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          </Field>
          <Checkbox label="Prévenir le client par e-mail" checked={notify} disabled={!who.email} onChange={(e) => setNotify(e.target.checked)} />
          <p className="text-[13px] text-fg-3">Le créneau est libéré et l&apos;événement retiré de ton agenda connecté.</p>
          <FormError message={error} />
        </div>
      </Dialog>
    </>
  );
}

// ── Actions simples ──────────────────────────────────────────────────────
export function CompleteButton({ bookingId, size = "md" }: { bookingId: string; size?: Size }) {
  const { pending, run } = useRun();
  return <Button size={size} loading={pending} icon={<CheckCheck className="size-4" />} onClick={() => run(() => completeBooking(bookingId))}>Marquer terminé</Button>;
}

export function ReopenButton({ bookingId, size = "md" }: { bookingId: string; size?: Size }) {
  const { pending, run } = useRun();
  return <Button size={size} variant="ghost" loading={pending} icon={<RotateCcw className="size-4" />} onClick={() => run(() => reopenBooking(bookingId))}>Annuler « terminé »</Button>;
}

export function ResendButton({ bookingId, size = "md" }: { bookingId: string; size?: Size }) {
  const { pending, run } = useRun();
  return (
    <Button
      size={size}
      loading={pending}
      icon={<Send className="size-4" />}
      onClick={() => {
        if (window.confirm("Envoyer un nouveau lien de confirmation ? L'ancien lien ne fonctionnera plus.")) run(() => resendConfirmation(bookingId));
      }}
    >
      Renvoyer le lien
    </Button>
  );
}

export function RetryEmailButton({ outboxId }: { outboxId: string }) {
  const { pending, run } = useRun();
  return <Button size="sm" loading={pending} onClick={() => run(() => retryEmail(outboxId))}>Réessayer</Button>;
}

// ── Modifier / déplacer ──────────────────────────────────────────────────
export function EditBookingButton({ booking, services, who, homeEnabled, size = "md", label = "Modifier" }: {
  booking: Booking; services: Service[]; who: Who; homeEnabled: boolean; size?: Size; label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size={size} icon={<Pencil className="size-4" />} onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Modifier le rendez-vous" description={<>Réf. {booking.reference} · {who.name}</>} size="lg">
        {open && <EditForm booking={booking} services={services} who={who} homeEnabled={homeEnabled} onDone={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

function EditForm({ booking, services, who, homeEnabled, onDone }: { booking: Booking; services: Service[]; who: Who; homeEnabled: boolean; onDone: () => void }) {
  const [v, setV] = useState({
    date: localYmd(booking.starts_at),
    time: localHm(booking.starts_at),
    duration: String(booking.duration_minutes),
    serviceId: booking.service_id ?? services[0]?.id ?? "",
    price: String(booking.price_cents / 100),
    travelFee: String(booking.travel_fee_cents / 100),
    location: booking.location_type,
    address: booking.address_line ?? "",
    postalCode: booking.postal_code ?? "",
    city: booking.city ?? "",
  });
  const closedStatus = booking.status === "completed";
  const [notify, setNotify] = useState(Boolean(who.email) && !closedStatus);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<{ msg: string; force: boolean } | null>(null);
  const { pending, run } = useRun();
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => {
    setV((s) => ({ ...s, [k]: value }));
    setError(null);
  };
  const allServices = services.some((s) => s.id === v.serviceId) || !booking.service_id
    ? services
    : [{ id: booking.service_id, name: booking.service_name, duration_minutes: booking.duration_minutes } as Service, ...services];

  const submit = (force: boolean) => {
    const input: UpdateBookingInput = {
      ...v,
      price: v.price.replace(",", "."),
      travelFee: v.location === "home" ? v.travelFee.replace(",", ".") : undefined,
    };
    run(
      () => (closedStatus ? updateBookingPrice(booking.id, v.price) : updateBooking(booking.id, input, notify, force)),
      onDone,
      (r) => {
        setErrors(r.fieldErrors ?? {});
        setError({ msg: r.error, force: Boolean(r.canForce) });
      },
    );
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(false); }} className="space-y-5 pt-1" noValidate>
      {closedStatus && <p className="rounded-sm border border-line bg-raised px-3 py-2.5 text-[13px] text-fg-2">Rendez-vous terminé : seul le prix peut encore être corrigé.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Date" htmlFor="ed-date" error={errors.date}>
          <Input id="ed-date" type="date" value={v.date} disabled={closedStatus} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Heure" htmlFor="ed-time" error={errors.time}>
          <Input id="ed-time" type="time" step={300} value={v.time} disabled={closedStatus} onChange={(e) => set("time", e.target.value)} />
        </Field>
        <Field label="Durée (min)" htmlFor="ed-duration" error={errors.duration} className="col-span-2 sm:col-span-1">
          <Input id="ed-duration" type="number" inputMode="numeric" min={5} max={480} step={5} value={v.duration} disabled={closedStatus} onChange={(e) => set("duration", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prestation" htmlFor="ed-service">
          <Select id="ed-service" value={v.serviceId} disabled={closedStatus} onChange={(e) => {
            const s = services.find((x) => x.id === e.target.value);
            setV((st) => ({ ...st, serviceId: e.target.value, duration: s ? String(s.duration_minutes) : st.duration }));
          }}>
            {allServices.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label="Prix (€)" htmlFor="ed-price" error={errors.price} hint={booking.price_kind === "promo" ? `${booking.promotion_label ?? "Offre"} (tarif normal ${euros(booking.regular_price_cents)})` : undefined}>
          <Input id="ed-price" inputMode="decimal" value={v.price} onChange={(e) => set("price", e.target.value)} />
        </Field>
      </div>
      <div className="space-y-3">
        <p className="text-[13px] font-medium text-fg-2">Lieu</p>
        {!closedStatus && (homeEnabled || booking.location_type === "home") ? (
          <Segmented items={[{ key: "salon", label: "Chez MWN BARBER" }, { key: "home", label: "À domicile" }]} active={v.location} onSelect={(k) => set("location", k as "salon" | "home")} />
        ) : (
          <p className="text-sm text-fg">{v.location === "home" ? "À domicile" : "Chez MWN BARBER"}</p>
        )}
        {v.location === "home" && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[2fr_1fr_1.4fr_1fr]">
            <Field label="Adresse" htmlFor="ed-address" error={errors.address} className="col-span-2 sm:col-span-1">
              <Input id="ed-address" value={v.address} disabled={closedStatus} onChange={(e) => set("address", e.target.value)} />
            </Field>
            <Field label="Code postal" htmlFor="ed-postal" error={errors.postalCode}>
              <Input id="ed-postal" inputMode="numeric" maxLength={5} value={v.postalCode} disabled={closedStatus} onChange={(e) => set("postalCode", e.target.value)} />
            </Field>
            <Field label="Ville" htmlFor="ed-city" error={errors.city}>
              <Input id="ed-city" value={v.city} disabled={closedStatus} onChange={(e) => set("city", e.target.value)} />
            </Field>
            <Field label="Déplacement (€)" htmlFor="ed-fee" className="col-span-2 sm:col-span-1">
              <Input id="ed-fee" inputMode="decimal" value={v.travelFee} onChange={(e) => set("travelFee", e.target.value)} />
            </Field>
          </div>
        )}
      </div>
      {!closedStatus && (
        <div className="rounded-md border border-line bg-raised/50 p-4">
          <Checkbox
            label={who.email ? "Prévenir le client par e-mail (date, heure, lieu ou prix modifiés)" : "Ce client n'a pas d'e-mail : pense à le prévenir directement."}
            checked={notify}
            disabled={!who.email}
            onChange={(e) => setNotify(e.target.checked)}
          />
          {booking.status === "confirmed" && <p className="mt-2 text-[13px] text-fg-3">Le rendez-vous reste confirmé ; l&apos;agenda connecté est mis à jour.</p>}
        </div>
      )}
      {error && (error.force ? <ForceNotice pending={pending} onForce={() => submit(true)}>{error.msg} La période bloquée ou l&apos;événement de ton agenda ne sera pas modifié.</ForceNotice> : <FormError message={error.msg} />)}
      <div className="safe-bottom sticky bottom-0 -mx-5 flex flex-col-reverse gap-2 border-t border-line bg-surface px-5 pt-3 pb-1 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Annuler</Button>
        <Button type="submit" variant="primary" loading={pending}>Enregistrer</Button>
      </div>
    </form>
  );
}
