"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { reopenConsent, saveConsent, useConsent } from "@/lib/consent";
import { startGoogleTag, stopGoogleTag, trackEvent } from "@/lib/google-tag";

/** Les deux réponses ont exactement la même forme : refuser est aussi simple qu'accepter (règle de la CNIL). */
const choiceButton =
  "min-h-12 flex-1 rounded-[3px] border border-paper/60 px-4 text-[0.95rem] font-semibold text-paper transition-colors hover:border-paper hover:bg-paper/[0.08]";

/**
 * Bandeau cookies et chargement de la balise Google.
 * `load` est faux sur les prévisualisations et en local : le bandeau s'affiche, mais aucune visite de test n'est comptée.
 */
export function CookieConsent({ tagId, load }: { tagId: string; load: boolean }) {
  const { choice, open } = useConsent();
  const panel = useRef<HTMLElement>(null);
  const answered = useRef(false);

  useEffect(() => {
    if (!load) return;
    if (choice === "accepted") startGoogleTag(tagId);
    else if (choice === "refused") stopGoogleTag(tagId);
  }, [choice, load, tagId]);

  // Clic sur un numéro de téléphone, où qu'il soit dans la page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a[href^="tel:"]')) trackEvent("clic_telephone", { page: window.location.pathname });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Rouvert depuis le pied de page : le clavier et les lecteurs d'écran arrivent directement sur le bandeau.
  useEffect(() => {
    if (open && (choice !== null || answered.current)) panel.current?.focus();
  }, [open, choice]);

  if (!open) return null;

  const answer = (value: "accepted" | "refused") => {
    answered.current = true;
    saveConsent(value);
  };

  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-labelledby="cookies-title"
      className="cookie-panel fixed inset-x-0 bottom-0 z-40 border-t border-line-strong bg-night px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] outline-none sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[25rem] sm:rounded-[3px] sm:border sm:p-5 print:hidden"
    >
      <h2 id="cookies-title" className="text-base leading-tight font-bold tracking-[-0.02em] text-paper">
        Cookies de mesure
      </h2>
      <p className="mt-1.5 text-[0.9rem] leading-snug text-mist">
        Avec votre accord, Google Analytics nous dit quelles pages et quelles publicités sont utiles.{" "}
        <Link href="/politique-confidentialite#pc-cookies" className="link-inline">
          En savoir plus
        </Link>
      </p>
      <div className="mt-3.5 flex gap-3">
        <button type="button" onClick={() => answer("refused")} className={choiceButton}>
          Tout refuser
        </button>
        <button type="button" onClick={() => answer("accepted")} className={choiceButton}>
          Tout accepter
        </button>
      </div>
    </section>
  );
}

/** Lien du pied de page pour revoir son choix à tout moment. */
export function ManageCookies() {
  return (
    <button type="button" onClick={reopenConsent} className="link-underline inline-block cursor-pointer py-1.5 transition-colors hover:text-paper">
      Gérer les cookies
    </button>
  );
}
