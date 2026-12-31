import Image from "next/image";
import Link from "next/link";
import { ManageCookies } from "@/components/consent/cookie-consent";
import { KeepWords, ServiceTitle } from "@/components/ui/typo";
import { activeSocials, brand, contact, COPYRIGHT_YEAR, location, serviceArea } from "@/config/site";
import { services } from "@/config/services";
import { legalNav } from "@/config/navigation";
import { GOOGLE_TAG_ID } from "@/config/tracking";

const navCols = [
  { label: "Accueil", href: "/" },
  { label: "Tarifs", href: "/tarifs" },
  { label: "Démonstrations", href: "/creation-site-web#demonstrations" },
  { label: "Maquette gratuite", href: "/maquette-gratuite" },
  { label: "À propos", href: "/a-propos" },
  { label: "Contact", href: "/contact" },
  { label: "Conseils", href: "/blog" },
];

export function Footer() {
  return (
    <footer className="relative border-t border-line bg-ink" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">
        Informations sur {brand.name}
      </h2>
      <div className="shell pt-16 pb-10 md:pt-24">
        <div className="grid-12 gap-y-12">
          <div className="col-span-4 md:col-span-12 md:grid md:grid-cols-2 md:items-end md:gap-6 lg:col-span-5 lg:block">
            <div>
              <Image
                src={brand.logo.stacked.src}
                width={brand.logo.stacked.width}
                height={brand.logo.stacked.height}
                alt={brand.name}
                sizes="240px"
                quality={90}
                className="h-auto w-[13.5rem]"
              />
              <p className="mt-8 measure-23 text-[1.65rem] leading-[1.15] font-semibold tracking-[-0.03em] text-paper">
                {brand.tagline}
              </p>
            </div>
            <p className="mt-5 measure-42 text-[0.95rem] text-mist">
              <KeepWords text={serviceArea.sentence} />
            </p>
          </div>

          <nav aria-label="Plan du site" className="col-span-2 md:col-span-4 lg:col-span-2">
            <p className="mb-4 font-semibold text-paper">Le site</p>
            <ul className="space-y-0.5 text-[0.95rem]">
              {navCols.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="link-underline inline-block py-1.5 text-mist transition-colors hover:text-paper">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Prestations" className="col-span-2 md:col-span-4 lg:col-span-2">
            <p className="mb-4 font-semibold text-paper">Prestations</p>
            <ul className="space-y-0.5 text-[0.95rem] text-balance">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={s.href} className="link-underline inline-block py-1.5 text-mist transition-colors hover:text-paper">
                    <ServiceTitle text={s.title} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-4 md:col-span-4 lg:col-span-3">
            <p className="mb-4 font-semibold text-paper">Contact</p>
            <address className="space-y-0.5 text-[0.95rem] not-italic">
              <a href={`tel:${contact.phoneE164}`} className="block py-1.5 text-paper transition-colors hover:text-glow">
                {contact.phoneDisplay}
              </a>
              <a href={`mailto:${contact.email}`} className="block py-1.5 [overflow-wrap:anywhere] text-paper transition-colors hover:text-glow">
                {contact.email}
              </a>
              <p className="pt-2 text-mist">
                {location.locality}
                <br />
                {location.department} ({location.departmentCode}), <span className="whitespace-nowrap">{location.region}</span>
                <br />
                {location.country}
              </p>
            </address>
            {activeSocials.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-5 text-[0.95rem]">
                {activeSocials.map((s) => (
                  <li key={s.name}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-underline inline-block py-1.5 text-mist hover:text-paper"
                    >
                      {s.name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-line pt-6 text-sm text-slate md:mt-20 lg:flex-row lg:items-center lg:justify-between">
          <p>
            © {COPYRIGHT_YEAR} {brand.name}, agence digitale à{" "}
            <span className="whitespace-nowrap">{location.locality}</span> ({location.department})
          </p>
          <ul className="flex flex-wrap gap-x-6">
            {legalNav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="link-underline inline-block py-1.5 transition-colors hover:text-paper">
                  {l.label}
                </Link>
              </li>
            ))}
            {GOOGLE_TAG_ID && (
              <li>
                <ManageCookies />
              </li>
            )}
          </ul>
        </div>
      </div>
    </footer>
  );
}
