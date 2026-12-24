import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { contact } from "@/config/site";

/**
 * Fin de page, commune à tout le site : la seule grande surface bleue, parce que le bleu est la couleur de l'action.
 * Le numéro est composé en très grand : c'est le moyen de contact le plus direct. Il tient sur une ligne ; il passe à la
 * ligne, au lieu d'être coupé, quand un visiteur agrandit l'espacement du texte.
 */
export function ClosingCta({
  title = "Votre prochain projet commence ici.",
  text = "Vous avez une idée, un besoin ou un projet à développer ? Échangeons ensemble sur la meilleure manière de le concrétiser.",
  cta = "Parlons de votre projet",
}: {
  title?: ReactNode;
  text?: string;
  cta?: string;
}) {
  return (
    <section aria-labelledby="closing-title" className="tone-blue overflow-clip bg-electric py-16 text-ink md:py-24">
      <div className="shell">
        <div className="grid-12 items-end gap-y-6">
          <h2 id="closing-title" className="t-h2 col-span-4 md:col-span-7 lg:col-span-6">
            {title}
          </h2>
          <p className="t-lead col-span-4 measure-45 font-medium md:col-span-5 lg:col-start-8">{text}</p>
        </div>

        <div className="@container mt-10 border-t-2 border-ink md:mt-16">
          <a
            href={`tel:${contact.phoneE164}`}
            aria-label={`Appeler le ${contact.phoneDisplay}`}
            className="-ml-[0.035em] block pt-[0.14em] text-[16.2cqw] leading-[1] font-bold tracking-[-0.065em] tabular-nums transition-colors hover:text-paper"
          >
            {contact.phoneDisplay}
          </a>
        </div>

        <div className="mt-7 flex flex-col gap-x-10 gap-y-6 md:mt-10 md:flex-row md:items-center">
          <Link
            href="/contact"
            className="group/btn inline-flex h-14 items-center justify-between gap-5 rounded-[3px] bg-ink pr-4 pl-6 font-semibold text-paper transition-colors hover:bg-night"
          >
            {cta}
            <ArrowRight aria-hidden className="size-[1.1rem] transition-transform duration-300 group-hover/btn:translate-x-1" />
          </Link>
          <p className="font-medium">
            ou écrivez à{" "}
            <a
              href={`mailto:${contact.email}`}
              className="inline-block py-1 font-bold underline decoration-ink/50 decoration-1 underline-offset-4 transition-colors hover:decoration-ink"
            >
              {contact.email}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
