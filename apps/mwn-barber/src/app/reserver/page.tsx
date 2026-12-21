import type { Metadata } from "next";
import { Logo, BrandStripe } from "@/components/brand/logo";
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
      <div className="mx-auto grid max-w-5xl gap-8 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 lg:grid-cols-[minmax(0,1fr)_480px] lg:gap-16 lg:px-8 lg:pt-16">
        <header className="flex flex-col items-center text-center lg:sticky lg:top-16 lg:items-start lg:self-start lg:text-left">
          <Logo height={34} />
          <BrandStripe className="mt-3" />
          <p className="eyebrow mt-6">{main?.name ?? "Coupe homme"}</p>
          {offer && (
            <div className="mt-2 flex items-baseline gap-3">
              <span className="figure text-5xl text-fg">{euros(offer.priceCents)}</span>
              {offer.promotion && (
                <span className="text-sm text-fg-3 line-through decoration-fg-3/60">{euros(offer.regularPriceCents)}</span>
              )}
            </div>
          )}
          {offer?.promotion && (
            <p className="mt-2 text-sm text-fg-2">
              {offer.promotion.label}
              {promoEnd && <> · jusqu&apos;au {dayLong(promoEnd).replace(/^\w+ /, "")}</>}
              {offer.promotion.applies_on === "appointment" && promoEnd && <span className="text-fg-3"> (date du rendez-vous)</span>}
            </p>
          )}
          <p className="mt-4 text-sm text-fg-3">{cfg.settings.public_location_label}</p>
          <ol className="mt-10 hidden max-w-xs space-y-3 text-[13px] text-fg-3 lg:block">
            <li className="flex gap-3"><span className="figure w-4 text-fg-2">1</span>Tu choisis le lieu et l&apos;horaire.</li>
            <li className="flex gap-3"><span className="figure w-4 text-fg-2">2</span>MWN BARBER valide ta demande.</li>
            <li className="flex gap-3"><span className="figure w-4 text-fg-2">3</span>Tu confirmes depuis l&apos;e-mail reçu.</li>
          </ol>
        </header>

        <section aria-label="Réservation">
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
