"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea, Toggle } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/admin/result";
import {
  changePassword, saveBookingFlow, saveBusiness, saveEmailSettings, saveLocation, saveRetention, saveTravel, sendTestEmail,
} from "@/app/admin/actions/settings";

/** État commun d'un formulaire de réglages : valeurs, erreurs par champ, envoi. */
function useSettingsForm<T extends Record<string, string | boolean>>(
  initial: T,
  submit: (v: T, form: { reset: (next: T) => void }) => Promise<ActionResult<unknown>>,
) {
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = <K extends keyof T>(k: K, value: T[K]) => {
    setV((s) => ({ ...s, [k]: value }));
    setErrors((e) => (e[k as string] ? { ...e, [k as string]: "" } : e));
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await submit(v, { reset: setV });
      if (r.ok) {
        setErrors({});
        toast.success(r.message ?? "Enregistré");
      } else {
        setErrors(r.fieldErrors ?? {});
        toast.error(r.error);
      }
    });
  };
  return { v, set, errors, pending, onSubmit, setV };
}

function Actions({ pending, label = "Enregistrer", extra }: { pending: boolean; label?: string; extra?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
      {extra}
      <Button type="submit" variant="primary" loading={pending}>{label}</Button>
    </div>
  );
}

// ── Activité ────────────────────────────────────────────────────────────
export function BusinessForm({ initial }: { initial: { admin_notification_email: string; public_location_label: string } }) {
  const f = useSettingsForm(initial, saveBusiness);
  return (
    <form className="space-y-4" onSubmit={f.onSubmit} noValidate>
      <Field label="E-mail de notification" htmlFor="s-notif" hint="Reçoit chaque nouvelle demande et les alertes." error={f.errors.admin_notification_email}>
        <Input id="s-notif" type="email" inputMode="email" value={f.v.admin_notification_email} onChange={(e) => f.set("admin_notification_email", e.target.value)} autoComplete="email" />
      </Field>
      <Field label="Lieu affiché publiquement" htmlFor="s-public" hint="Seule indication de lieu visible avant confirmation. Pas d'adresse ici." error={f.errors.public_location_label}>
        <Input id="s-public" value={f.v.public_location_label} onChange={(e) => f.set("public_location_label", e.target.value)} maxLength={80} />
      </Field>
      <Actions pending={f.pending} />
    </form>
  );
}

// ── Réservation en ligne ────────────────────────────────────────────────
export function BookingFlowForm({ initial }: {
  initial: { booking_enabled: boolean; pending_hold_hours: string; confirmation_window_hours: string; client_cancel_cutoff_hours: string; max_active_requests_per_contact: string };
}) {
  const f = useSettingsForm(initial, saveBookingFlow);
  return (
    <form className="space-y-4" onSubmit={f.onSubmit} noValidate>
      <Toggle
        label="Réservation en ligne ouverte"
        description={f.v.booking_enabled ? "Les clients peuvent envoyer une demande." : "En pause : la page de réservation l'indique, sans proposer de créneau."}
        checked={f.v.booking_enabled}
        onChange={(e) => f.set("booking_enabled", e.target.checked)}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Délai pour répondre à une demande" htmlFor="s-hold" hint="heures — passé ce délai, la demande expire et le créneau se libère" error={f.errors.pending_hold_hours}>
          <Input id="s-hold" type="number" inputMode="numeric" min={1} max={336} value={f.v.pending_hold_hours} onChange={(e) => f.set("pending_hold_hours", e.target.value)} />
        </Field>
        <Field label="Délai de confirmation du client" htmlFor="s-confirm" hint="heures après ton acceptation" error={f.errors.confirmation_window_hours}>
          <Input id="s-confirm" type="number" inputMode="numeric" min={1} max={336} value={f.v.confirmation_window_hours} onChange={(e) => f.set("confirmation_window_hours", e.target.value)} />
        </Field>
        <Field label="Annulation par le client" htmlFor="s-cutoff" hint="heures avant le rendez-vous, au plus tard" error={f.errors.client_cancel_cutoff_hours}>
          <Input id="s-cutoff" type="number" inputMode="numeric" min={0} max={336} value={f.v.client_cancel_cutoff_hours} onChange={(e) => f.set("client_cancel_cutoff_hours", e.target.value)} />
        </Field>
        <Field label="Demandes en cours par personne" htmlFor="s-max" hint="même e-mail ou même téléphone" error={f.errors.max_active_requests_per_contact}>
          <Input id="s-max" type="number" inputMode="numeric" min={1} max={10} value={f.v.max_active_requests_per_contact} onChange={(e) => f.set("max_active_requests_per_contact", e.target.value)} />
        </Field>
      </div>
      <Actions pending={f.pending} />
    </form>
  );
}

// ── Adresse du salon ────────────────────────────────────────────────────
export function LocationForm({ initial }: { initial: { salon_address: string } }) {
  const f = useSettingsForm<{ salon_address: string; useAsTravelBase: boolean }>({ ...initial, useAsTravelBase: true }, saveLocation);
  return (
    <form className="space-y-4" onSubmit={f.onSubmit} noValidate>
      <Field
        label="Adresse du salon"
        htmlFor="s-address"
        hint="Jamais affichée publiquement : communiquée au client uniquement après sa confirmation."
        error={f.errors.salon_address}
      >
        <Textarea
          id="s-address"
          rows={2}
          className="min-h-0"
          value={f.v.salon_address}
          onChange={(e) => f.set("salon_address", e.target.value)}
          placeholder="Numéro et rue, code postal, commune"
          autoComplete="street-address"
          maxLength={200}
        />
      </Field>
      <Checkbox
        label="Calculer les distances des déplacements depuis cette adresse"
        checked={f.v.useAsTravelBase}
        onChange={(e) => f.set("useAsTravelBase", e.target.checked)}
      />
      <Actions pending={f.pending} />
    </form>
  );
}

// ── Déplacements ────────────────────────────────────────────────────────
export function TravelForm({ initial }: {
  initial: { home_service_enabled: boolean; travel_radius_km: string; travel_accepted_cities: string; travel_fee: string; travel_minutes: string };
}) {
  const f = useSettingsForm(initial, saveTravel);
  return (
    <form className="space-y-4" onSubmit={f.onSubmit} noValidate>
      <Toggle
        label="Proposer les rendez-vous à domicile"
        description={f.v.home_service_enabled ? "Le choix « À domicile » apparaît sur la page de réservation." : "Seul le rendez-vous au salon est proposé."}
        checked={f.v.home_service_enabled}
        onChange={(e) => f.set("home_service_enabled", e.target.checked)}
      />
      <fieldset disabled={!f.v.home_service_enabled} className="space-y-4 disabled:opacity-60">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Rayon maximum" htmlFor="s-radius" hint="km à vol d'oiseau ; vide = pas de limite" error={f.errors.travel_radius_km}>
            <Input id="s-radius" inputMode="decimal" value={f.v.travel_radius_km} onChange={(e) => f.set("travel_radius_km", e.target.value)} />
          </Field>
          <Field label="Frais de déplacement" htmlFor="s-fee" hint="€ ajoutés au prix ; 0 = offerts" error={f.errors.travel_fee}>
            <Input id="s-fee" inputMode="decimal" value={f.v.travel_fee} onChange={(e) => f.set("travel_fee", e.target.value)} />
          </Field>
          <Field label="Temps de trajet réservé" htmlFor="s-tmin" hint="minutes bloquées avant et après" error={f.errors.travel_minutes}>
            <Input id="s-tmin" type="number" inputMode="numeric" min={0} max={240} value={f.v.travel_minutes} onChange={(e) => f.set("travel_minutes", e.target.value)} />
          </Field>
        </div>
        <Field
          label="Communes toujours acceptées"
          htmlFor="s-cities"
          optional
          hint="Une par ligne. Acceptées même au-delà du rayon, ou si l'adresse ne peut pas être localisée."
          error={f.errors.travel_accepted_cities}
        >
          <Textarea id="s-cities" rows={4} value={f.v.travel_accepted_cities} onChange={(e) => f.set("travel_accepted_cities", e.target.value)} />
        </Field>
      </fieldset>
      <Actions pending={f.pending} />
    </form>
  );
}

// ── E-mails ─────────────────────────────────────────────────────────────
export function EmailSettingsForm({ initial, canSend }: {
  initial: { request_receipt_enabled: boolean; reminders_enabled: boolean; reminder_hours_before: string };
  canSend: boolean;
}) {
  const f = useSettingsForm(initial, saveEmailSettings);
  const [testing, startTest] = useTransition();
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="space-y-4" onSubmit={f.onSubmit} noValidate>
      <Toggle
        label="Accusé de réception au client"
        description="Envoyé dès la demande : « demande reçue, en attente de validation »."
        checked={f.v.request_receipt_enabled}
        onChange={(e) => f.set("request_receipt_enabled", e.target.checked)}
      />
      <Toggle
        label="Rappel avant le rendez-vous"
        description="Désactivé par défaut. Envoyé seulement pour les rendez-vous confirmés."
        checked={f.v.reminders_enabled}
        onChange={(e) => f.set("reminders_enabled", e.target.checked)}
      />
      {f.v.reminders_enabled && (
        <Field label="Envoyer le rappel" htmlFor="s-remind" hint="heures avant le rendez-vous" error={f.errors.reminder_hours_before} className="max-w-[220px]">
          <Input id="s-remind" type="number" inputMode="numeric" min={1} max={168} value={f.v.reminder_hours_before} onChange={(e) => f.set("reminder_hours_before", e.target.value)} />
        </Field>
      )}
      {testResult && (
        <p role="status" className={testResult.ok ? "text-[13px] text-fg-2" : "text-[13px] text-red"}>{testResult.text}</p>
      )}
      <Actions
        pending={f.pending}
        extra={
          <Button
            type="button"
            variant="secondary"
            icon={<Mail className="size-4" />}
            loading={testing}
            disabled={!canSend}
            title={canSend ? undefined : "Configure RESEND_API_KEY et EMAIL_FROM sur le serveur"}
            onClick={() => startTest(async () => {
              const r = await sendTestEmail();
              setTestResult(r.ok ? { ok: true, text: r.message ?? "" } : { ok: false, text: r.error });
            })}
          >
            Envoyer un e-mail de test
          </Button>
        }
      />
    </form>
  );
}

// ── Conservation des données ────────────────────────────────────────────
export function RetentionForm({ initial }: { initial: { retention_months: string } }) {
  const f = useSettingsForm(initial, saveRetention);
  return (
    <form className="space-y-4" onSubmit={f.onSubmit} noValidate>
      <Field
        label="Conserver les données clients"
        htmlFor="s-ret"
        hint="mois après le dernier rendez-vous. Ensuite, la fiche est effacée et les rendez-vous sont anonymisés (montants conservés pour les comptes)."
        error={f.errors.retention_months}
        className="max-w-md"
      >
        <Input id="s-ret" type="number" inputMode="numeric" min={6} max={120} value={f.v.retention_months} onChange={(e) => f.set("retention_months", e.target.value)} className="max-w-[160px]" />
      </Field>
      <Actions pending={f.pending} />
    </form>
  );
}

// ── Mot de passe ────────────────────────────────────────────────────────
export function PasswordForm() {
  const f = useSettingsForm({ current: "", next: "", confirm: "" }, async (v, form) => {
    const r = await changePassword(v);
    if (r.ok) form.reset({ current: "", next: "", confirm: "" });
    return r;
  });
  return (
    <form className="space-y-4" onSubmit={f.onSubmit} noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Mot de passe actuel" htmlFor="p-cur" error={f.errors.current}>
          <Input id="p-cur" type="password" autoComplete="current-password" value={f.v.current} onChange={(e) => f.set("current", e.target.value)} />
        </Field>
        <Field label="Nouveau" htmlFor="p-new" hint="12 caractères au minimum" error={f.errors.next}>
          <Input id="p-new" type="password" autoComplete="new-password" value={f.v.next} onChange={(e) => f.set("next", e.target.value)} />
        </Field>
        <Field label="Confirmer" htmlFor="p-conf" error={f.errors.confirm}>
          <Input id="p-conf" type="password" autoComplete="new-password" value={f.v.confirm} onChange={(e) => f.set("confirm", e.target.value)} />
        </Field>
      </div>
      <Actions pending={f.pending} label="Changer le mot de passe" />
    </form>
  );
}
