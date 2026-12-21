import type { Metadata } from "next";
import Link from "next/link";
import { PublicCard, PublicShell } from "@/components/public/public-shell";
import { CancelForm, LookupForm } from "@/components/public/public-forms";
import { buttonClass } from "@/components/ui/button";
import { bookingFromTracking, salonAddress } from "@/lib/public-booking";
import { serviceClient } from "@/lib/supabase/service";
import { dateTimeLong, duration, euros } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { BookingStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Suivi de ma demande", robots: { index: false } };
export const dynamic = "force-dynamic";

const HEADLINE: Record<BookingStatus, { title: string; text: string }> = {
  pending: { title: "Demande en attente", text: "MWN BARBER n'a pas encore répondu. Tu recevras un e-mail dès que ta demande sera acceptée." },
  accepted: { title: "Demande acceptée", text: "Il te reste à confirmer ton rendez-vous avec le lien reçu par e-mail." },
  confirmed: { title: "Rendez-vous confirmé", text: "Tout est en ordre. À bientôt !" },
  completed: { title: "Rendez-vous passé", text: "Merci de ta visite." },
  refused: { title: "Demande non retenue", text: "MWN BARBER ne peut pas te recevoir sur ce créneau. Tu peux en choisir un autre." },
  cancelled: { title: "Réservation annulée", text: "Cette réservation a été annulée." },
  expired: { title: "Demande expirée", text: "Le délai est dépassé et le créneau a été libéré." },
};

export default async function SuiviPage({ searchParams }: { searchParams: Promise<{ ref?: string; t?: string }> }) {
  const { ref, t } = await searchParams;
  const b = await bookingFromTracking(ref, t);

  if (!b) {
    return (
      <PublicShell>
        <PublicCard>
          <h1 className="display text-xl text-fg">Suivre ma demande</h1>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-fg-2">
            {ref ? "Ce lien de suivi n'est pas valide. " : ""}Le lien de suivi se trouve dans l&apos;e-mail reçu après ta demande. Tu peux aussi la retrouver ici :
          </p>
          <LookupForm />
        </PublicCard>
      </PublicShell>
    );
  }

  const { data: cfg } = await serviceClient().from("settings").select("client_cancel_cutoff_hours").eq("id", 1).single();
  const cutoff = (cfg?.client_cancel_cutoff_hours as number | undefined) ?? 12;
  const confirmed = b.status === "confirmed" || b.status === "completed";
  const salon = confirmed && b.location_type === "salon" ? await salonAddress() : null;
  const home = b.location_type === "home" ? [b.address_line, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") : null;
  const head = HEADLINE[b.status];
  // Page rendue à chaque visite (lien signé lu dans la requête) : l'heure courante est voulue.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const cancellable =
    b.status === "pending" ||
    ((b.status === "accepted" || b.status === "confirmed") && new Date(b.starts_at).getTime() - cutoff * 3600_000 > now);
  const steps = [
    { label: "Demande envoyée", done: true },
    { label: "Acceptée", done: ["accepted", "confirmed", "completed"].includes(b.status) },
    { label: "Confirmée", done: confirmed },
  ];
  const closed = ["refused", "cancelled", "expired"].includes(b.status);

  return (
    <PublicShell>
      <PublicCard>
        <p className="eyebrow">Réf. {b.reference}</p>
        <h1 className="display mt-2 text-2xl text-fg">{head.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-2">{head.text}</p>
        {b.status === "refused" && b.refusal_reason && <p className="mt-3 rounded-sm border border-line bg-raised px-3 py-2.5 text-sm text-fg-2">« {b.refusal_reason} »</p>}

        {!closed && (
          <ol className="mt-6 grid grid-cols-3 gap-2">
            {steps.map((s) => (
              <li key={s.label}>
                <span className={cn("block h-1 rounded-full", s.done ? "bg-fg" : "bg-line-strong")} />
                <span className={cn("mt-2 block text-xs", s.done ? "text-fg" : "text-fg-3")}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}

        <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Date</dt><dd className="text-right text-fg">{dateTimeLong(b.starts_at)}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Prestation</dt><dd className="text-right text-fg">{b.service_name} · {duration(b.duration_minutes)}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Lieu</dt><dd className="text-right text-fg">{home ? `À domicile · ${home}` : salon ?? "Chez MWN BARBER (adresse communiquée après confirmation)"}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Prix</dt><dd className="text-right text-fg">{euros(b.price_cents + b.travel_fee_cents)}</dd></div>
        </dl>

        <div className="mt-6 space-y-2">
          {closed && <Link href="/reserver" className={buttonClass("primary", "lg", "w-full")}>Choisir un autre créneau</Link>}
          {cancellable && <CancelForm refCode={b.reference} token={t!} label={b.status === "pending" ? "Annuler ma demande" : "Annuler mon rendez-vous"} />}
          {(b.status === "accepted" || b.status === "confirmed") && !cancellable && (
            <p className="text-[13px] text-fg-3">Annulation en ligne possible jusqu&apos;à {cutoff} h avant le rendez-vous. Passé ce délai, contacte directement MWN BARBER.</p>
          )}
        </div>
      </PublicCard>
    </PublicShell>
  );
}
