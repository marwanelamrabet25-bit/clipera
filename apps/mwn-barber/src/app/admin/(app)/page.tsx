import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarCheck, Inbox } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { BookingItem, clientName } from "@/components/admin/booking-item";
import { bookingEmail } from "@/lib/contact";
import { AcceptButton, RefuseButton } from "@/components/admin/booking-actions";
import { NewBookingButton } from "@/components/admin/new-booking-button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Stat } from "@/components/ui/stat";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { dateTimeShort, dayLong, hour, relative } from "@/lib/format";
import { addDaysYmd, localToInstant, localYmd, startOfWeekYmd } from "@/lib/time";
import { BOOKING_WITH_CLIENT, type BookingWithClient } from "@/lib/types";

export const metadata = { title: "Tableau de bord" };

export default async function DashboardPage() {
  const { supabase } = await requireAdmin();
  const now = new Date();
  const today = localYmd(now);
  const dayStart = localToInstant(today, "00:00").toISOString();
  const dayEnd = localToInstant(addDaysYmd(today, 1), "00:00").toISOString();
  const weekEnd = localToInstant(addDaysYmd(startOfWeekYmd(today), 7), "00:00").toISOString();
  const soonEnd = localToInstant(addDaysYmd(today, 8), "00:00").toISOString();

  const [pending, todayRes, upcoming, accepted, weekCount, failedEmails, calErrors, hours, settings] = await Promise.all([
    supabase.from("bookings").select(BOOKING_WITH_CLIENT).eq("status", "pending").order("starts_at").limit(30),
    supabase.from("bookings").select(BOOKING_WITH_CLIENT).in("status", ["pending", "accepted", "confirmed", "completed"]).gte("starts_at", dayStart).lt("starts_at", dayEnd).order("starts_at"),
    supabase.from("bookings").select(BOOKING_WITH_CLIENT).in("status", ["accepted", "confirmed"]).gte("starts_at", dayEnd).lt("starts_at", soonEnd).order("starts_at").limit(12),
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "accepted").gte("starts_at", now.toISOString()),
    supabase.from("bookings").select("id", { count: "exact", head: true }).in("status", ["confirmed", "completed"]).gte("starts_at", now.toISOString()).lt("starts_at", weekEnd),
    supabase.from("email_outbox").select("id", { count: "exact", head: true }).eq("status", "failed"),
    supabase.from("calendar_connections").select("id, label, last_error").eq("status", "error"),
    supabase.from("opening_hours").select("id", { count: "exact", head: true }),
    supabase.from("settings").select("booking_enabled, admin_notification_email, salon_address").eq("id", 1).single(),
  ]);

  const pendingList = (pending.data ?? []) as unknown as BookingWithClient[];
  const todayList = (todayRes.data ?? []) as unknown as BookingWithClient[];
  const upcomingList = (upcoming.data ?? []) as unknown as BookingWithClient[];
  const todayConfirmed = todayList.filter((b) => b.status === "confirmed" || b.status === "completed");
  const next = todayList.find((b) => (b.status === "confirmed" || b.status === "accepted") && new Date(b.ends_at) > now);

  // Points de configuration réellement manquants (aucune donnée fictive).
  const setup: { label: string; href: string }[] = [];
  if (!hours.count) setup.push({ label: "Définir tes horaires d'ouverture : sans eux, aucun créneau n'est proposé.", href: "/admin/disponibilites" });
  if (settings.data && !settings.data.booking_enabled) setup.push({ label: "Les réservations en ligne sont fermées.", href: "/admin/parametres" });
  if (!env.resendApiKey() || !env.emailFrom()) setup.push({ label: "Envoi des e-mails non configuré (RESEND_API_KEY et EMAIL_FROM) : aucun e-mail ne part.", href: "/admin/parametres" });
  if (settings.data && !settings.data.admin_notification_email && !env.adminNotificationEmail()) setup.push({ label: "Ajoute l'e-mail où recevoir les nouvelles demandes.", href: "/admin/parametres" });
  if (settings.data && !settings.data.salon_address) setup.push({ label: "Renseigne l'adresse communiquée aux clients après confirmation.", href: "/admin/parametres" });
  if (!env.cronSecret()) setup.push({ label: "Tâche planifiée non configurée (CRON_SECRET) : expirations et nouvelles tentatives d'envoi ne tournent pas.", href: "/admin/parametres" });

  return (
    <>
      <PageHeader eyebrow={dayLong(now)} title="Aujourd'hui" actions={<NewBookingButton className="hidden lg:inline-flex" />} />

      {(setup.length > 0 || (failedEmails.count ?? 0) > 0 || (calErrors.data?.length ?? 0) > 0) && (
        <Card className="mb-6 border-red-line">
          <ul className="divide-y divide-line">
            {(failedEmails.count ?? 0) > 0 && (
              <Alert href="/admin/notifications" label={`${failedEmails.count} e-mail${(failedEmails.count ?? 0) > 1 ? "s" : ""} n'${(failedEmails.count ?? 0) > 1 ? "ont" : "a"} pas pu être envoyé${(failedEmails.count ?? 0) > 1 ? "s" : ""}.`} />
            )}
            {(calErrors.data ?? []).map((c) => <Alert key={c.id} href="/admin/connexions" label={`Agenda « ${c.label} » : ${c.last_error ?? "synchronisation en erreur"}`} />)}
            {setup.map((s) => <Alert key={s.label} href={s.href} label={s.label} muted />)}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="À traiter" value={pendingList.length} tone={pendingList.length ? "attention" : "neutral"} href="/admin/reservations?statut=en-attente" hint={pendingList[0] ? `Reçue ${relative(pendingList.reduce((a, b) => (a.created_at > b.created_at ? a : b)).created_at, now)}` : "Rien en attente"} />
        <Stat label="Aujourd'hui" value={todayConfirmed.length} tone={todayConfirmed.length ? "info" : "neutral"} href="/admin/calendrier?vue=jour" hint={next ? `Prochain à ${hour(next.starts_at)}` : "Plus rien aujourd'hui"} />
        <Stat label="Attente client" value={accepted.count ?? 0} href="/admin/reservations?statut=attente-client" hint="Non confirmés" />
        <Stat label="Cette semaine" value={weekCount.count ?? 0} href="/admin/calendrier?vue=semaine" hint="Confirmés à venir" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Demandes à traiter" count={pendingList.length} action={pendingList.length > 0 ? <Link href="/admin/reservations?statut=en-attente" className="text-[13px] text-fg-3 hover:text-fg">Tout voir</Link> : null} />
          {pendingList.length === 0 ? (
            <EmptyState icon={Inbox} title="Aucune demande en attente" description="Les nouvelles demandes apparaîtront ici dès leur envoi." />
          ) : (
            <ul className="divide-y divide-line">
              {pendingList.slice(0, 8).map((b) => {
                const who = { name: clientName(b), email: bookingEmail(b) };
                return (
                  <li key={b.id}>
                    <BookingItem booking={b} />
                    <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:pl-[88px]">
                      <AcceptButton booking={b} who={who} size="sm" />
                      <RefuseButton booking={b} who={who} size="sm" />
                      {b.expires_at && <span className="basis-full text-2xs text-fg-3 sm:ml-auto sm:basis-auto">Sans réponse, expire le {dateTimeShort(b.expires_at)}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Planning du jour" count={todayList.length} action={<Link href="/admin/calendrier?vue=jour" className="text-[13px] text-fg-3 hover:text-fg">Calendrier</Link>} />
            {todayList.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="Aucun rendez-vous aujourd'hui" />
            ) : (
              <ul className="divide-y divide-line">
                {todayList.map((b) => (
                  <li key={b.id} className={next?.id === b.id ? "bg-raised/60" : undefined}>
                    <BookingItem booking={b} showDay={false} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader title="Prochains jours" />
            {upcomingList.length === 0 ? (
              <p className="px-4 py-6 text-[13px] text-fg-3">Aucun rendez-vous prévu dans les 7 prochains jours.</p>
            ) : (
              <ul className="divide-y divide-line">
                {upcomingList.map((b) => <li key={b.id}><BookingItem booking={b} /></li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function Alert({ href, label, muted }: { href: string; label: string; muted?: boolean }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-raised">
        <AlertTriangle className={muted ? "size-4 shrink-0 text-fg-3" : "size-4 shrink-0 text-red"} aria-hidden="true" />
        <span className="flex-1 text-fg-2">{label}</span>
        <ArrowRight className="size-4 shrink-0 text-fg-3" aria-hidden="true" />
      </Link>
    </li>
  );
}
