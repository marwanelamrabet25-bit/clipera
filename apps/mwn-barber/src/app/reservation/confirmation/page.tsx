import type { Metadata } from "next";
import Link from "next/link";
import { PublicCard, PublicShell } from "@/components/public/public-shell";
import { ConfirmForm } from "@/components/public/public-forms";
import { buttonClass } from "@/components/ui/button";
import { bookingFromConfirmToken, salonAddress } from "@/lib/public-booking";
import { dateTimeLong, duration, euros } from "@/lib/format";

export const metadata: Metadata = { title: "Confirmer mon rendez-vous", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const b = await bookingFromConfirmToken(token);

  if (!b) {
    return (
      <PublicShell>
        <PublicCard>
          <h1 className="display text-xl text-fg">Lien non valide</h1>
          <p className="mt-2 text-sm leading-relaxed text-fg-2">Ce lien de confirmation est incomplet ou a été remplacé par un plus récent. Utilise le dernier e-mail reçu.</p>
          <Link href="/reserver" className={buttonClass("secondary", "lg", "mt-6 w-full")}>Réserver un créneau</Link>
        </PublicCard>
      </PublicShell>
    );
  }

  const expired = b.status === "expired" || (b.status === "accepted" && b.expires_at && new Date(b.expires_at) <= new Date());
  const confirmed = b.status === "confirmed" || b.status === "completed";
  const salon = confirmed ? await salonAddress() : null;
  const home = b.location_type === "home" ? [b.address_line, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") : null;

  return (
    <PublicShell>
      <PublicCard>
        <p className="eyebrow">Réf. {b.reference}</p>
        <h1 className="display mt-2 text-2xl text-fg">
          {confirmed ? "Rendez-vous confirmé" : expired ? "Délai dépassé" : b.status === "accepted" ? `Confirme ton rendez-vous${b.client?.first_name ? `, ${b.client.first_name}` : ""}` : "Réservation clôturée"}
        </h1>
        <dl className="mt-5 divide-y divide-line border-y border-line text-sm">
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Date</dt><dd className="text-right text-fg">{dateTimeLong(b.starts_at)}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Prestation</dt><dd className="text-right text-fg">{b.service_name} · {duration(b.duration_minutes)}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Lieu</dt><dd className="text-right text-fg">{home ? `À domicile · ${home}` : confirmed && salon ? salon : "Chez MWN BARBER"}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Prix</dt><dd className="text-right text-fg">{euros(b.price_cents + b.travel_fee_cents)}</dd></div>
        </dl>
        <div className="mt-6">
          {b.status === "accepted" && !expired ? (
            <>
              {b.expires_at && <p className="mb-4 text-[13px] text-fg-3">À confirmer avant le {dateTimeLong(b.expires_at).toLowerCase()}, sinon le créneau sera libéré.</p>}
              <ConfirmForm token={token!} />
            </>
          ) : confirmed ? (
            <p className="text-sm text-fg-2" role="status">C&apos;est confirmé, à bientôt ! Le récapitulatif et le fichier pour ton calendrier arrivent par e-mail.</p>
          ) : expired ? (
            <>
              <p className="text-sm text-fg-2">Le délai de confirmation est dépassé : le créneau a été libéré.</p>
              <Link href="/reserver" className={buttonClass("primary", "lg", "mt-5 w-full")}>Choisir un nouveau créneau</Link>
            </>
          ) : (
            <>
              <p className="text-sm text-fg-2">Cette réservation n&apos;est plus active.</p>
              <Link href="/reserver" className={buttonClass("secondary", "lg", "mt-5 w-full")}>Réserver un créneau</Link>
            </>
          )}
        </div>
      </PublicCard>
    </PublicShell>
  );
}
