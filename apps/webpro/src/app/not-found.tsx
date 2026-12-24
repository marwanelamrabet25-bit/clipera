import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ButtonLink } from "@/components/ui/button";
import { services } from "@/config/services";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false } };

const links = [
  ...services.map((s) => ({ label: s.title, href: s.href as string })),
  { label: "Tarifs", href: "/tarifs" },
  { label: "Maquette gratuite", href: "/maquette-gratuite" },
];

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="contenu">
        <section className="shell grid-12 min-h-[78svh] content-center gap-y-14 pt-[calc(var(--header-h)+3rem)] pb-20">
          <div className="col-span-4 md:col-span-12 lg:col-span-7">
            <p className="text-[0.95rem] font-semibold text-mist">Erreur 404</p>
            <h1 className="t-h1 mt-5 measure-12 text-paper">Cette page s’est égarée.</h1>
            <p className="t-lead mt-7 measure-30 text-mist sm:measure-44">
              L’adresse a peut-être changé, ou la page n’existe plus. Voici de quoi reprendre le fil.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/">Retour à l’accueil</ButtonLink>
              <ButtonLink href="/contact" variant="outline">
                Nous contacter
              </ButtonLink>
            </div>
          </div>
          <ul className="col-span-4 self-end border-t border-line-strong md:col-span-12 lg:col-span-4 lg:col-start-9">
            {links.map((l) => (
              <li key={l.href} className="border-b border-line-strong">
                <Link
                  href={l.href}
                  className="group flex items-center justify-between gap-4 py-4 font-semibold text-paper transition-colors hover:text-glow"
                >
                  {l.label}
                  <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
