import type { CSSProperties } from "react";
import { SectionLabel } from "@/components/ui/section-label";
import { ArrowLink } from "@/components/ui/button";
import { methodSteps } from "@/content/method";

/**
 * Méthode en version courte (accueil) : une frise horizontale sur grand écran, verticale sur mobile.
 * Aucun JavaScript ; le détail complet reste sur la page Création de sites.
 */
export function MethodCompact({ index, headingId = "method-title" }: { index?: string; headingId?: string }) {
  return (
    <section aria-labelledby={headingId} className="relative border-t border-line py-20 md:py-28">
      <div className="shell">
        <div className="grid-12 gap-y-8">
          <div className="col-span-4 md:col-span-3">
            <SectionLabel index={index}>Méthode</SectionLabel>
          </div>
          <div className="col-span-4 md:col-span-9 lg:flex lg:items-end lg:justify-between lg:gap-10">
            <h2 id={headingId} className="t-h2 max-w-[17ch] text-paper">
              Une méthode claire, <span className="text-slate">du premier échange à la mise en ligne.</span>
            </h2>
            <ArrowLink href="/creation-site-web#methode" className="mt-6 shrink-0 lg:mt-0 lg:mb-2">
              Le détail des étapes
            </ArrowLink>
          </div>
        </div>

        <ol className="mt-14 grid md:mt-20 lg:grid-cols-5">
          {methodSteps.map((s, i) => (
            <li
              key={s.t}
              data-reveal
              style={{ "--d": i * 70 } as CSSProperties}
              className="relative border-l border-line-strong pb-10 pl-8 last:pb-0 lg:border-t lg:border-l-0 lg:pt-8 lg:pr-6 lg:pb-0 lg:pl-0"
            >
              <span
                aria-hidden
                className="absolute top-1 -left-[5px] size-[9px] rounded-full bg-electric ring-4 ring-ink lg:-top-[5px] lg:left-0"
              />
              <p className="t-label text-electric">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-3 text-[1.2rem] leading-snug font-semibold tracking-[-0.02em] text-paper">{s.t}</h3>
              <p className="mt-2 max-w-[34ch] text-[0.95rem] text-mist">{s.short}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
