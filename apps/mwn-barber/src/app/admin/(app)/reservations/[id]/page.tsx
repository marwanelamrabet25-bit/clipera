import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarSync, Mail, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { clientName } from "@/components/admin/booking-item";
import { bookingEmail, bookingPhone } from "@/lib/contact";
import {
  AcceptButton, CancelButton, CompleteButton, EditBookingButton, RefuseButton, ReopenButton, ResendButton, RetryEmailButton,
} from "@/components/admin/booking-actions";
import { InternalNote, LinkClientButton } from "@/components/admin/booking-extras";
import { Card, CardHeader, DetailRow } from "@/components/ui/card";
import { StatusBadge, Tag } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { dateTimeLong, dateTimeShort, dayLongYear, duration, euros, hour } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { BOOKING_COLUMNS, type Booking, type Service } from "@/lib/types";
import { TEMPLATE_LABEL } from "@/lib/email/labels";

export const metadata = { title: "Réservation" };

const EVENT_LABEL: Record<string, string> = {
  requested: "Demande envoyée par le client",
  created: "Rendez-vous ajouté manuellement",
  accepted: "Demande acceptée",
  confirmation_link_resent: "Nouveau lien de confirmation envoyé",
  confirmed: "Rendez-vous confirmé",
  refused: "Demande refusée",
  cancelled: "Rendez-vous annulé",
  completed: "Marqué comme terminé",
  reopened: "Statut « terminé » annulé",
  expired: "Expiré sans réponse",
  updated: "Rendez-vous modifié",
  client_linked: "Rattaché à une fiche client",
  email_sent: "E-mail envoyé",
  email_failed: "Échec d'envoi d'un e-mail",
};



const FIELD_LABEL: Record<string, string> = { starts_at: "Horaire", duration_minutes: "Durée", service: "Prestation", location: "Lieu", price: "Prix", internal_note: "Note interne" };

type Event = { id: number; at: string; actor: string; action: string; details: Record<string, unknown> };
type Email = { id: string; template: string; to_email: string; status: string; attempts: number; max_attempts: number; next_attempt_at: string; last_error: string | null; sent_at: string | null; created_at: string };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const [bRes, events, emails, services, settings, links] = await Promise.all([
    supabase.from("bookings").select(`${BOOKING_COLUMNS}, calendar_sync_needed, client:clients(id, first_name, last_name, email, phone, notes)`).eq("id", id).maybeSingle(),
    supabase.from("booking_events").select("id, at, actor, action, details").eq("booking_id", id).order("at", { ascending: false }),
    supabase.from("email_outbox").select("id, template, to_email, status, attempts, max_attempts, next_attempt_at, last_error, sent_at, created_at").eq("booking_id", id).order("created_at", { ascending: false }),
    supabase.from("services").select("id, name, description, duration_minutes, price_cents, active, sort_order").eq("active", true).order("sort_order"),
    supabase.from("settings").select("home_service_enabled, client_cancel_cutoff_hours").eq("id", 1).single(),
    supabase.from("calendar_event_links").select("connection_id, synced_at").eq("booking_id", id),
  ]);
  if (!bRes.data) notFound();
  type Full = Booking & { calendar_sync_needed: boolean; client: { id: string; first_name: string; last_name: string; email: string | null; phone: string | null; notes: string | null } | null };
  const b = bRes.data as unknown as Full;
  const who = { name: clientName(b), email: bookingEmail(b) };
  const phone = bookingPhone(b);
  const svc = (services.data ?? []) as Service[];
  const homeEnabled = Boolean(settings.data?.home_service_enabled);
  const now = new Date();
  const started = new Date(b.starts_at).getTime() <= now.getTime() + 3600_000;
  const upcoming = new Date(b.ends_at) > now;
  const address = b.location_type === "home" ? [b.address_line, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") : null;
  const evs = (events.data ?? []) as Event[];
  const mails = (emails.data ?? []) as Email[];

  return (
    <>
      <PageHeader
        back={{ href: "/admin/reservations", label: "Réservations" }}
        eyebrow={<>Réf. {b.reference} · {b.source === "manual" ? "Ajouté manuellement" : "Demande en ligne"}</>}
        title={who.name}
        description={<span className="inline-flex flex-wrap items-center gap-2"><StatusBadge status={b.status} /> <span className="text-fg-2">{dateTimeLong(b.starts_at)}</span></span>}
      />

      {/* Actions disponibles selon le statut */}
      <div className="mb-6 flex flex-wrap gap-2">
        {b.status === "pending" && (
          <>
            <AcceptButton booking={b} who={who} />
            <RefuseButton booking={b} who={who} />
            <EditBookingButton booking={b} services={svc} who={who} homeEnabled={homeEnabled} label="Modifier ou déplacer" />
          </>
        )}
        {b.status === "accepted" && (
          <>
            {who.email && <ResendButton bookingId={b.id} />}
            <EditBookingButton booking={b} services={svc} who={who} homeEnabled={homeEnabled} label="Modifier ou déplacer" />
            <CancelButton booking={b} who={who} />
          </>
        )}
        {b.status === "confirmed" && (
          <>
            {started && <CompleteButton bookingId={b.id} />}
            <EditBookingButton booking={b} services={svc} who={who} homeEnabled={homeEnabled} label="Modifier ou déplacer" />
            <CancelButton booking={b} who={who} />
          </>
        )}
        {b.status === "completed" && (
          <>
            <EditBookingButton booking={b} services={svc} who={who} homeEnabled={homeEnabled} label="Corriger le prix" />
            <ReopenButton bookingId={b.id} />
          </>
        )}
        {(b.status === "refused" || b.status === "cancelled" || b.status === "expired") && (
          <p className="text-[13px] text-fg-3">Réservation close{upcoming ? " : le créneau est de nouveau libre." : "."}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Rendez-vous" />
            <dl className="divide-y divide-line px-4">
              <DetailRow label="Date">{dayLongYear(b.starts_at)}</DetailRow>
              <DetailRow label="Horaire">{hour(b.starts_at)} – {hour(b.ends_at)} <span className="text-fg-3">({duration(b.duration_minutes)})</span></DetailRow>
              <DetailRow label="Prestation">{b.service_name}</DetailRow>
              <DetailRow label="Lieu">
                {address ? (
                  <span className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-fg-3" aria-hidden="true" />À domicile</span>
                    <a href={`https://maps.apple.com/?q=${encodeURIComponent(address)}`} className="text-fg underline decoration-line-strong underline-offset-4" target="_blank" rel="noreferrer">{address}</a>
                    {b.distance_km != null ? (
                      <span className="text-[13px] text-fg-3">≈ {Number(b.distance_km).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km à vol d&apos;oiseau</span>
                    ) : b.source === "public" ? (
                      <span className="text-[13px] text-fg-3">Distance non vérifiée : l&apos;adresse n&apos;a pas pu être localisée</span>
                    ) : null}
                  </span>
                ) : "Chez MWN BARBER"}
              </DetailRow>
              <DetailRow label="Prix">
                <span className="figure text-base">{euros(b.price_cents + b.travel_fee_cents)}</span>
                <span className="ml-2 text-[13px] text-fg-3">
                  {b.price_kind === "promo" ? `${b.promotion_label ?? "Offre"} · tarif normal ${euros(b.regular_price_cents)}` : b.price_kind === "custom" ? "Prix personnalisé" : "Tarif normal"}
                  {b.travel_fee_cents > 0 ? ` · dont ${euros(b.travel_fee_cents)} de déplacement` : ""}
                </span>
              </DetailRow>
              {b.status === "pending" && b.expires_at && <DetailRow label="Sans réponse">Expire le {dateTimeShort(b.expires_at)}</DetailRow>}
              {b.status === "accepted" && b.expires_at && <DetailRow label="À confirmer">Avant le {dateTimeShort(b.expires_at)}, sinon le créneau est libéré</DetailRow>}
              {b.refusal_reason && <DetailRow label="Motif du refus">{b.refusal_reason}</DetailRow>}
              {b.cancel_reason && <DetailRow label="Motif d'annulation">{b.cancel_reason}</DetailRow>}
              {b.cancelled_by && <DetailRow label="Annulé par">{b.cancelled_by === "client" ? "Le client" : "Toi"}</DetailRow>}
            </dl>
          </Card>

          <Card>
            <CardHeader title="Client" action={b.client ? <Link href={`/admin/clients/${b.client.id}`} className="text-[13px] text-fg-3 hover:text-fg">Fiche client</Link> : null} />
            {b.client && !b.anonymized_at ? (
              <div className="space-y-3 px-4 py-4">
                <div className="flex flex-wrap gap-2">
                  {phone && (
                    <a href={`tel:${phone}`} className="inline-flex h-10 items-center gap-2 rounded-sm border border-line-strong px-3 text-sm text-fg hover:bg-raised">
                      <Phone className="size-4 text-fg-3" aria-hidden="true" /> {formatPhone(phone)}
                    </a>
                  )}
                  {who.email && (
                    <a href={`mailto:${who.email}`} className="inline-flex h-10 min-w-0 items-center gap-2 rounded-sm border border-line-strong px-3 text-sm text-fg hover:bg-raised">
                      <Mail className="size-4 shrink-0 text-fg-3" aria-hidden="true" /> <span className="truncate">{who.email}</span>
                    </a>
                  )}
                </div>
                {(b.contact_email || b.contact_phone) && (
                  <p className="text-[13px] text-fg-3">
                    Coordonnées saisies pour cette demande, différentes de la fiche
                    {" ("}{[b.contact_phone && b.client.phone ? formatPhone(b.client.phone) : null, b.contact_email ? b.client.email : null].filter(Boolean).join(" · ") || "fiche sans coordonnée"}{")"}.
                    Les e-mails de cette réservation partent à l&apos;adresse ci-dessus.
                  </p>
                )}
                {b.client.notes && <p className="text-[13px] text-fg-2"><span className="text-fg-3">Note fiche : </span>{b.client.notes}</p>}
                <LinkClientButton bookingId={b.id} />
              </div>
            ) : (
              <p className="px-4 py-4 text-[13px] text-fg-3">Données personnelles supprimées (durée de conservation dépassée ou fiche supprimée).</p>
            )}
          </Card>

          {b.client_comment && (
            <Card>
              <CardHeader title="Message du client" />
              <p className="whitespace-pre-line px-4 py-4 text-sm text-fg-2">{b.client_comment}</p>
            </Card>
          )}

          <Card>
            <CardHeader title="Note interne" />
            <div className="px-4 py-4"><InternalNote bookingId={b.id} initial={b.internal_note ?? ""} /></div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="E-mails" count={mails.length} />
            {mails.length === 0 ? (
              <p className="px-4 py-4 text-[13px] text-fg-3">Aucun e-mail pour cette réservation.</p>
            ) : (
              <ul className="divide-y divide-line">
                {mails.map((m) => (
                  <li key={m.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-fg">{TEMPLATE_LABEL[m.template] ?? m.template}</p>
                        <p className="truncate text-[13px] text-fg-3">{m.to_email === "@admin" ? "Ton adresse de notification" : m.to_email}</p>
                      </div>
                      <EmailStatus m={m} />
                    </div>
                    {m.status === "failed" && (
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="min-w-0 truncate text-[13px] text-red" title={m.last_error ?? undefined}>{m.last_error ?? "Échec"}</p>
                        <RetryEmailButton outboxId={m.id} />
                      </div>
                    )}
                    {m.status === "pending" && m.attempts > 0 && m.last_error && <p className="mt-1 truncate text-[13px] text-fg-3" title={m.last_error}>Dernière erreur : {m.last_error}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {(links.data?.length || b.status === "confirmed" || b.status === "completed") ? (
            <Card>
              <CardHeader title="Agenda connecté" />
              <p className="flex items-center gap-2 px-4 py-3 text-[13px] text-fg-2">
                <CalendarSync className="size-4 text-fg-3" aria-hidden="true" />
                {b.calendar_sync_needed ? "Mise à jour de l'agenda en attente." : links.data?.length ? `Dans ton agenda depuis le ${dateTimeShort(links.data[0]!.synced_at as string)}.` : "Aucun agenda connecté ne reçoit ce rendez-vous."}
              </p>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Historique" />
            <ol className="px-4 py-2">
              {evs.map((e) => (
                <li key={e.id} className="relative border-l border-line py-2.5 pl-4">
                  <span className="absolute top-[17px] -left-[3.5px] size-1.5 rounded-full bg-fg-3" aria-hidden="true" />
                  <p className="text-sm text-fg">{EVENT_LABEL[e.action] ?? e.action}</p>
                  <p className="text-[13px] text-fg-3">{dateTimeShort(e.at)} · {e.actor === "admin" ? "toi" : e.actor === "client" ? "client" : "automatique"}</p>
                  <EventDetails e={e} />
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

function EmailStatus({ m }: { m: Email }) {
  // « Envoyé » uniquement si le fournisseur a accepté le message (statut fixé après sa réponse).
  if (m.status === "sent") return <Tag className="shrink-0 border-blue-line text-fg">Envoyé {m.sent_at ? hour(m.sent_at) : ""}</Tag>;
  if (m.status === "failed") return <Tag className="shrink-0 border-red-line text-red">Échec</Tag>;
  if (m.status === "skipped") return <Tag className="shrink-0">Non envoyé</Tag>;
  if (m.status === "sending") return <Tag className="shrink-0">Envoi en cours</Tag>;
  return <Tag className="shrink-0">{m.attempts > 0 ? `Nouvel essai ${hour(m.next_attempt_at)}` : "En file d'envoi"}</Tag>;
}

function EventDetails({ e }: { e: Event }) {
  const d = e.details ?? {};
  const changes = Array.isArray(d.changes) ? (d.changes as { field: string; before?: unknown; after?: unknown }[]) : [];
  const parts: string[] = [];
  if (typeof d.reason === "string" && d.reason) parts.push(`Motif : ${d.reason}`);
  if (d.notified === false && ["refused", "cancelled", "updated"].includes(e.action)) parts.push("Client non prévenu par e-mail");
  if (d.forced) parts.push("Créé malgré un blocage ou un événement d'agenda");
  if (typeof d.template === "string") parts.push(TEMPLATE_LABEL[d.template] ?? d.template);
  for (const c of changes) {
    if (c.field === "starts_at" && typeof c.before === "string" && typeof c.after === "string") parts.push(`Horaire : ${dateTimeShort(c.before)} → ${dateTimeShort(c.after)}`);
    else if (c.field === "price" && typeof c.before === "number" && typeof c.after === "number") parts.push(`Prix : ${euros(c.before)} → ${euros(c.after)}`);
    else if (c.field === "duration_minutes" && typeof c.before === "number" && typeof c.after === "number") parts.push(`Durée : ${duration(c.before)} → ${duration(c.after)}`);
    else parts.push(`${FIELD_LABEL[c.field] ?? c.field} modifié`);
  }
  if (!parts.length) return null;
  return <ul className="mt-1 space-y-0.5 text-[13px] text-fg-2">{parts.map((p) => <li key={p}>{p}</li>)}</ul>;
}
