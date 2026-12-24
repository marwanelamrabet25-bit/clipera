"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { contact } from "@/config/site";
import { primaryCta } from "@/config/navigation";

/** Pages dont le formulaire suit directement l'en-tête : la barre y serait redondante. */
const HIDDEN_ON = ["/contact", "/maquette-gratuite"];

/**
 * Barre d'action fixe sur mobile (appeler / maquette gratuite).
 * Apparaît après le premier écran, se retire dès qu'un formulaire ou le pied de page est visible.
 */
export function MobileActionBar() {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const hidden = HIDDEN_ON.includes(pathname);

  useEffect(() => {
    const bar = ref.current;
    if (!bar || hidden) return;
    let pastHero = false;
    const blocking = new Set<Element>();
    const apply = () => {
      if (pastHero && blocking.size === 0) bar.dataset.show = "";
      else delete bar.dataset.show;
    };
    const onScroll = () => {
      const past = window.scrollY > window.innerHeight * 0.85;
      if (past !== pastHero) {
        pastHero = past;
        apply();
      }
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) blocking.add(e.target);
        else blocking.delete(e.target);
      }
      apply();
    });
    document.querySelectorAll("main form, footer").forEach((el) => io.observe(el));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      delete bar.dataset.show;
    };
  }, [pathname, hidden]);

  if (hidden) return null;
  return (
    <div
      ref={ref}
      className="action-bar fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-ink px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <nav aria-label="Actions rapides" className="mx-auto flex max-w-xl gap-3">
        <a
          href={`tel:${contact.phoneE164}`}
          className="flex h-12 flex-1 items-center justify-center rounded-[3px] border border-line-strong px-3 text-[0.95rem] font-semibold text-paper"
        >
          Appeler
        </a>
        <Link
          href={primaryCta.href}
          className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-[3px] bg-electric px-3 text-[0.95rem] font-semibold text-ink"
        >
          {primaryCta.label}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </nav>
    </div>
  );
}
