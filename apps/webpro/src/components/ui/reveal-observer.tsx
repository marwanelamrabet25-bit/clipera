"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const SELECTOR = "[data-reveal]:not([data-in]),[data-observe]:not([data-in])";

/**
 * Observe les éléments marqués [data-reveal] ou [data-observe]
 * et leur ajoute [data-in] lorsqu'ils entrent dans la fenêtre.
 * Un seul observateur pour tout le site, aucune bibliothèque.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    // Le code du site a démarré : le filet de sécurité de src/app/layout.tsx n'a pas à intervenir.
    document.documentElement.setAttribute("data-ready", "");
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => el.setAttribute("data-in", ""));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    const scan = () => document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
