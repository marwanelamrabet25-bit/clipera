import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import {
  BookingFlowForm, BusinessForm, EmailSettingsForm, LocationForm, PasswordForm, RetentionForm, TravelForm,
} from "@/components/admin/settings-forms";
import { SettingsSection } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import type { Settings } from "@/lib/types";

export const metadata = { title: "Paramètres" };

const SECTIONS = [
  { id: "activite", label: "Activité" },
  { id: "reservation", label: "Réservation" },
  { id: "salon", label: "Salon" },
  { id: "deplacements", label: "Déplacements" },
  { id: "emails", label: "E-mails" },
  { id: "donnees", label: "Données" },
  { id: "compte", label: "Compte" },
];

export default async function ParametresPage() {
  const { supabase, email } = await requireAdmin();
  const { data } = await supabase
    .from("settings")
    .select(
      "admin_notification_email, public_location_label, salon_address, booking_enabled, pending_hold_hours, confirmation_window_hours, client_cancel_cutoff_hours, max_active_requests_per_contact, home_service_enabled, travel_radius_km, travel_accepted_cities, travel_fee_cents, travel_minutes, request_receipt_enabled, reminders_enabled, reminder_hours_before, retention_months",
    )
    .eq("id", 1)
    .single();
  const s = data as unknown as Settings;

  // État réel de la configuration serveur (aucune valeur secrète n'est affichée).
  const resendKey = Boolean(env.resendApiKey());
  const from = env.emailFrom();
  const cron = Boolean(env.cronSecret());
  const canSend = resendKey && Boolean(from) && Boolean(s.admin_notification_email || env.adminNotificationEmail());

  return (
    <>
      <PageHeader title="Paramètres" description="Chaque section s'enregistre séparément. Les changements s'appliquent aux nouvelles demandes ; les rendez-vous existants gardent leur prix." />

      <nav aria-label="Sections" className="scrollbar-none -mx-4 mb-2 flex gap-1 overflow-x-auto px-4 lg:hidden">
        {SECTIONS.map((x) => (
          <a key={x.id} href={`#${x.id}`} className="whitespace-nowrap rounded-sm border border-line px-3 py-1.5 text-[13px] text-fg-2 hover:text-fg">{x.label}</a>
        ))}
      </nav>

      <div id="activite" className="scroll-mt-20">
        <SettingsSection title="Activité" description="Où arrivent les notifications, et ce que voient les clients avant confirmation.">
          <BusinessForm initial={{ admin_notification_email: s.admin_notification_email ?? "", public_location_label: s.public_location_label }} />
        </SettingsSection>
      </div>

      <div id="reservation" className="scroll-mt-20">
        <SettingsSection
          title="Réservation en ligne"
          description={<>Délais de réponse et de confirmation. Les horaires et la durée des créneaux se règlent dans <Link href="/admin/disponibilites" className="text-fg-2 underline underline-offset-4 hover:text-fg">Disponibilités</Link>.</>}
        >
          <BookingFlowForm
            initial={{
              booking_enabled: s.booking_enabled,
              pending_hold_hours: String(s.pending_hold_hours),
              confirmation_window_hours: String(s.confirmation_window_hours),
              client_cancel_cutoff_hours: String(s.client_cancel_cutoff_hours),
              max_active_requests_per_contact: String(s.max_active_requests_per_contact),
            }}
          />
        </SettingsSection>
      </div>

      <div id="salon" className="scroll-mt-20">
        <SettingsSection title="Adresse du salon" description="Donnée privée. Elle n'apparaît ni sur la page de réservation ni dans le suivi tant que le rendez-vous n'est pas confirmé.">
          <LocationForm initial={{ salon_address: s.salon_address ?? "" }} />
        </SettingsSection>
      </div>

      <div id="deplacements" className="scroll-mt-20">
        <SettingsSection title="Déplacements à domicile" description="Une adresse hors zone est refusée avant l'envoi de la demande. Le temps de trajet est bloqué dans le planning.">
          <TravelForm
            initial={{
              home_service_enabled: s.home_service_enabled,
              travel_radius_km: s.travel_radius_km != null ? String(s.travel_radius_km).replace(".", ",") : "",
              travel_accepted_cities: (s.travel_accepted_cities ?? []).join("\n"),
              travel_fee: s.travel_fee_cents ? String(s.travel_fee_cents / 100).replace(".", ",") : "0",
              travel_minutes: String(s.travel_minutes),
            }}
          />
        </SettingsSection>
      </div>

      <div id="emails" className="scroll-mt-20">
        <SettingsSection
          title="E-mails"
          description="Les e-mails partent par Resend. Un e-mail n'est marqué « envoyé » que si Resend l'a accepté."
        >
          <dl className="mb-5 grid grid-cols-1 gap-x-6 gap-y-2 rounded-md border border-line bg-surface p-4 text-[13px] sm:grid-cols-2">
            <ConfigRow label="Clé Resend" ok={resendKey} okText="Configurée" koText="Manquante (RESEND_API_KEY)" />
            <ConfigRow label="Expéditeur" ok={Boolean(from)} okText={from ?? ""} koText="Manquant (EMAIL_FROM)" />
            <ConfigRow
              label="Destinataire des alertes"
              ok={Boolean(s.admin_notification_email || env.adminNotificationEmail())}
              okText={s.admin_notification_email || env.adminNotificationEmail() || ""}
              koText="Aucun"
            />
            <ConfigRow label="Envoi automatique" ok={cron} okText="CRON_SECRET configuré" koText="CRON_SECRET manquant" />
          </dl>
          <EmailSettingsForm
            canSend={canSend}
            initial={{
              request_receipt_enabled: s.request_receipt_enabled,
              reminders_enabled: s.reminders_enabled,
              reminder_hours_before: String(s.reminder_hours_before),
            }}
          />
        </SettingsSection>
      </div>

      <div id="donnees" className="scroll-mt-20">
        <SettingsSection
          title="Données personnelles"
          description={<>Durée de conservation (RGPD). Un client peut aussi être effacé à tout moment depuis sa fiche. Texte public : <Link href="/confidentialite" className="text-fg-2 underline underline-offset-4 hover:text-fg">confidentialité</Link>.</>}
        >
          <RetentionForm initial={{ retention_months: String(s.retention_months) }} />
        </SettingsSection>
      </div>

      <div id="compte" className="scroll-mt-20">
        <SettingsSection title="Compte" description={<>Connecté en tant que <span className="text-fg-2">{email}</span>.</>}>
          <PasswordForm />
        </SettingsSection>
      </div>
    </>
  );
}

function ConfigRow({ label, ok, okText, koText }: { label: string; ok: boolean; okText: string; koText: string }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3">
      <dt className="shrink-0 text-fg-3">{label}</dt>
      <dd className="min-w-0 flex-1 truncate text-right">
        {ok ? (
          <span className="text-fg-2" title={okText}>{okText}</span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-red">
            <span className="size-1.5 rounded-full bg-red" aria-hidden="true" />
            {koText}
          </span>
        )}
      </dd>
    </div>
  );
}
