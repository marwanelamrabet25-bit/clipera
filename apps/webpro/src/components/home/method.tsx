"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { methodSteps } from "@/content/method";

/**
 * Méthode détaillée en 5 étapes (page Création de sites). Le fil de progression suit le défilement
 * (aucun détournement du défilement). Mise à jour directe du DOM, sans nouveau rendu React à chaque image :
 * le fil est animé en transform, l'étape active est signalée par un attribut data-state.
 */
export function Method({ headingId = "method-title" }: { headingId?: string }) {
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
        if (countRef.current) countRef.current.textContent = String(a + 1);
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
        <div className="col-span-4 md:col-span-12 lg:col-span-6">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+3rem)]">
            <h2 id={headingId} className="t-h2 measure-15 text-paper">
              Une méthode claire, du premier échange à la mise en ligne.
            </h2>
            <p className="mt-7 measure-40 text-mist">
              Cinq étapes, toujours dans le même ordre. Vous savez ce qui a été fait, ce qui vient ensuite et ce que nous
              attendons de vous.
            </p>
            <p
              className="mt-12 hidden text-[4rem] leading-none font-bold tracking-[-0.05em] text-paper tabular-nums lg:block"
              aria-hidden
            >
              <span ref={countRef}>1</span>
              <span className="text-slate"> / {methodSteps.length}</span>
            </p>
          </div>
        </div>

        <div className="relative col-span-4 md:col-span-12 lg:col-span-6 lg:col-start-7">
          <div aria-hidden className="absolute top-2 bottom-2 left-[0.7rem] w-px bg-line-strong">
            <div ref={barRef} className="h-full w-px origin-top bg-electric" style={{ transform: "scaleY(0)" }} />
          </div>
          <ol ref={listRef} className="space-y-11 md:space-y-16">
            {methodSteps.map((s, i) => (
              <li
                key={s.t}
                data-state={i === 0 ? "active" : "next"}
                className="group relative pl-12 md:pl-14"
                style={{ "--i": i } as CSSProperties}
              >
                <span
                  aria-hidden
                  className="absolute top-0.5 left-0 grid size-[1.45rem] place-items-center border border-line-strong bg-ink text-[0.8rem] leading-none font-bold text-mist tabular-nums transition-colors duration-300 group-data-[state=active]:border-electric group-data-[state=active]:bg-electric group-data-[state=active]:text-ink group-data-[state=done]:border-electric group-data-[state=done]:bg-electric group-data-[state=done]:text-ink"
                >
                  {i + 1}
                </span>
                <h3 className="text-[clamp(1.45rem,1.15rem+1.2vw,2.15rem)] leading-[1.1] font-bold tracking-[-0.04em] text-paper">
                  {s.t}
                </h3>
                <p className="mt-3 measure-48 text-mist">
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
