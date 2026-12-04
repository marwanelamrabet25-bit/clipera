"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { SectionLabel } from "@/components/ui/section-label";
import { methodSteps } from "@/content/method";

/**
 * Méthode détaillée en 5 étapes (page Création de sites). Le fil de progression suit le défilement
 * (aucun détournement du défilement). Mise à jour directe du DOM, sans nouveau rendu React à chaque image :
 * le fil est animé en transform, l'étape active est signalée par un attribut data-state.
 */
export function Method({ index = "04", headingId = "method-title" }: { index?: string; headingId?: string }) {
  const listRef = useRef<HTMLOListElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const bar = barRef.current;
    if (!list || !bar) return;
    const items = Array.from(list.children) as HTMLElement[];
    let raf = 0;
    let last = 0;
    const update = () => {
      raf = 0;
      // Lectures d'abord, écritures ensuite : aucune mise en page forcée.
      const mid = window.innerHeight * 0.55;
      const r = list.getBoundingClientRect();
      const tops = items.map((el) => el.getBoundingClientRect().top);
      const p = Math.min(1, Math.max(0, (mid - r.top) / r.height));
      let a = 0;
      tops.forEach((t, i) => {
        if (t < mid) a = i;
      });
      bar.style.transform = `scaleY(${p.toFixed(4)})`;
      if (a !== last) {
        last = a;
        items.forEach((el, i) => (el.dataset.state = i < a ? "done" : i === a ? "active" : "next"));
        if (countRef.current) countRef.current.textContent = String(a + 1).padStart(2, "0");
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="methode" aria-labelledby={headingId} className="relative border-t border-line py-20 md:py-32">
      <div className="shell grid-12 gap-y-14">
        <div className="col-span-4 md:col-span-12 lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+3rem)]">
            <SectionLabel index={index}>Méthode</SectionLabel>
            <h2 id={headingId} className="t-h2 mt-8 max-w-[15ch] text-paper">
              Une méthode claire, <span className="text-slate">du premier échange à la mise en ligne.</span>
            </h2>
            <p className="mt-8 max-w-[38ch] text-mist">
              Cinq étapes, toujours dans le même ordre. Vous savez ce qui a été fait, ce qui vient ensuite et ce que nous
              attendons de vous.
            </p>
            <p
              className="mt-12 hidden font-mono text-[4.5rem] leading-none font-light tracking-[-0.06em] text-paper lg:block"
              aria-hidden
            >
              <span ref={countRef} className="text-electric tabular-nums">
                01
              </span>
              <span className="text-slate">/05</span>
            </p>
          </div>
        </div>

        <div className="relative col-span-4 md:col-span-12 lg:col-span-6 lg:col-start-7">
          <div aria-hidden className="absolute top-2 bottom-2 left-[0.6875rem] w-px bg-line-strong">
            <div ref={barRef} className="h-full w-px origin-top bg-electric" style={{ transform: "scaleY(0)" }} />
          </div>
          <ol ref={listRef} className="space-y-14 md:space-y-20">
            {methodSteps.map((s, i) => (
              <li
                key={s.t}
                data-state={i === 0 ? "active" : "next"}
                className="group relative pl-14"
                style={{ "--i": i } as CSSProperties}
              >
                <span
                  aria-hidden
                  className="absolute top-1.5 left-0 grid size-[1.4rem] place-items-center rounded-full border border-line-strong bg-ink transition-colors duration-300 group-data-[state=active]:border-electric group-data-[state=active]:bg-electric group-data-[state=done]:border-electric group-data-[state=done]:bg-electric"
                >
                  <span className="size-1.5 rounded-full bg-slate group-data-[state=active]:bg-ink group-data-[state=done]:bg-ink" />
                </span>
                <p className="t-label text-slate">Étape {String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-[clamp(1.6rem,1.2rem+1.4vw,2.5rem)] leading-[1.05] font-bold tracking-[-0.035em] text-paper/55 transition-colors duration-300 group-data-[state=active]:text-paper">
                  {s.t}
                </h3>
                <p className="mt-4 max-w-[46ch] text-mist/70 transition-colors duration-300 group-data-[state=active]:text-mist">
                  {s.d}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
