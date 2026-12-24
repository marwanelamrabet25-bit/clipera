import type { CSSProperties } from "react";
import { ArrowLink } from "@/components/ui/button";
import { methodSteps } from "@/content/method";

/**
 * Méthode en version courte (accueil) : une frise horizontale sur grand écran, verticale sur mobile.
 * Aucun JavaScript ; le détail complet reste sur la page Création de sites.
 */
export function MethodCompact({ headingId = "method-title" }: { headingId?: string }) {
  return (
    <section aria-labelledby={headingId} className="border-t border-line py-20 md:py-28">
      <div className="shell">
        <div className="gap-10 lg:flex lg:items-end lg:justify-between">
          <h2 id={headingId} className="t-h2 measure-21 text-paper">
            Une méthode claire, du premier échange à la mise en ligne.
          </h2>
          <ArrowLink href="/creation-site-web#methode" className="mt-6 shrink-0 lg:mt-0 lg:mb-2">
            Le détail des étapes
          </ArrowLink>
        </div>

        <ol className="mt-12 grid md:mt-16 lg:grid-cols-5">
          {methodSteps.map((s, i) => (
            <li
              key={s.t}
              data-reveal
              style={{ "--d": i * 60 } as CSSProperties}
              className="relative border-l border-line-strong pb-9 pl-7 last:pb-0 lg:border-t lg:border-l-0 lg:pt-7 lg:pr-8 lg:pb-0 lg:pl-0"
            >
              <span aria-hidden className="absolute top-2 -left-1 size-[7px] bg-electric lg:-top-1 lg:left-0" />
              <h3 className="text-[1.15rem] leading-snug font-semibold tracking-[-0.02em] text-paper">
                <span className="mr-2 text-mist tabular-nums">{i + 1}.</span>
                {s.t}
              </h3>
              <p className="mt-2 measure-34 text-[0.95rem] leading-relaxed text-mist">{s.short}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
