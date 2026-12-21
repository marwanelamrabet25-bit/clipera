import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { BookingFlow } from "@/components/booking/booking-flow";
import { publicConfig } from "@/lib/availability";
import { priceFor } from "@/lib/offer";
import { formToken } from "@/lib/tokens";
import { dayLong, euros } from "@/lib/format";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Réserver une coupe",
  description: "Réserve ta coupe homme chez MWN BARBER, à Pierrefontaine-les-Varans ou à domicile.",
};

export const dynamic = "force-dynamic";

export default async function ReserverPage() {
  const cfg = await publicConfig();
  const now = new Date();
  const main = cfg.services[0];
  const offer = main ? priceFor(main, cfg.promotions, now, now) : null;
  const promoEnd = offer?.promotion?.ends_at ? new Date(new Date(offer.promotion.ends_at).getTime() - 1) : null;
  const open = cfg.settings.booking_enabled && cfg.services.length > 0 && cfg.hasOpeningHours;

  return (
    <main className="min-h-dvh">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 lg:grid-cols-[minmax(0,1fr)_480px] lg:gap-16 lg:px-8 lg:pt-16">
        <header className="flex items-center gap-4 lg:sticky lg:top-16 lg:flex-col lg:items-start lg:gap-0 lg:self-start">
          <Logo size={76} priority className="lg:size-[148px]" />
          <div className="min-w-0 lg:mt-9">
          <p className="eyebrow">{main?.name ?? "Coupe homme"}</p>
          {offer && (
            <div className="mt-1 flex items-baseline gap-3 lg:mt-2">
              <span className="figure text-4xl text-fg lg:text-5xl">{euros(offer.priceCents)}</span>
              {offer.promotion && (
                <span className="text-sm text-fg-3 line-through decoration-fg-3/60">{euros(offer.regularPriceCents)}</span>
              )}
            </div>
          )}
          {offer?.promotion && (
            <p className="mt-1 text-[13px] text-fg-2 lg:mt-2 lg:text-sm">
              {offer.promotion.label}
              {promoEnd && <> · jusqu&apos;au {dayLong(promoEnd).replace(/^\w+ /, "")}</>}
              {offer.promotion.applies_on === "appointment" && promoEnd && <span className="text-fg-3"> (date du rendez-vous)</span>}
            </p>
          )}
          <p className="mt-1 text-[13px] text-fg-3 lg:mt-4 lg:text-sm">{cfg.settings.public_location_label}</p>
          </div>
          <ol className="mt-10 hidden max-w-xs space-y-3 text-[13px] text-fg-3 lg:block">
            <li className="flex gap-3"><span className="figure w-4 text-fg-2">1</span>Tu choisis le lieu et l&apos;horaire.</li>
            <li className="flex gap-3"><span className="figure w-4 text-fg-2">2</span>MWN BARBER valide ta demande.</li>
            <li className="flex gap-3"><span className="figure w-4 text-fg-2">3</span>Tu confirmes depuis l&apos;e-mail reçu.</li>
          </ol>
        </header>

        <section aria-label="Réservation" className="min-w-0">
          {open ? (
            <BookingFlow
              services={cfg.services}
              promotions={cfg.promotions}
              homeEnabled={cfg.settings.home_service_enabled}
              travel={{
                radiusKm: cfg.settings.travel_radius_km != null ? Number(cfg.settings.travel_radius_km) : null,
                feeCents: cfg.settings.travel_fee_cents,
                cities: cfg.settings.travel_accepted_cities,
              }}
              locationLabel={cfg.settings.public_location_label}
              formToken={formToken()}
            />
          ) : (
            <div className="rounded-md border border-line bg-surface px-6 py-12 text-center">
              <p className="text-sm font-medium text-fg">Les réservations en ligne ne sont pas ouvertes pour le moment.</p>
              <p className="mt-1 text-[13px] text-fg-3">Reviens un peu plus tard.</p>
            </div>
          )}
          <p className="mt-6 text-center text-xs text-fg-3 lg:text-left">
            <Link href="/confidentialite" className="underline decoration-line-strong underline-offset-4 hover:text-fg-2">Données personnelles</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
