import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Libellé accessible d'une illustration (les dessins filaires eux-mêmes sont masqués aux lecteurs d'écran). */
const a11y = (label?: string) => (label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true as const });

/** Fenêtre de navigateur minimale (sans marque de navigateur) pour présenter un site schématique. */
export function BrowserFrame({
  children,
  label,
  ariaLabel,
  className,
  scroll,
}: {
  children: ReactNode;
  /** Texte de la barre d'adresse. */
  label?: string;
  /** Description de l'illustration pour les lecteurs d'écran. */
  ariaLabel?: string;
  className?: string;
  /** La page longue défile au survol (animée en transform). */
  scroll?: boolean;
}) {
  return (
    <div
      {...a11y(ariaLabel)}
      className={cn(
        "overflow-hidden rounded-[10px] border border-line-strong bg-ink-2 shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)]",
        className,
      )}
    >
      <div className="flex h-7 items-center gap-1.5 border-b border-line px-3 sm:h-8">
        <span className="size-2 rounded-full bg-paper/15" />
        <span className="size-2 rounded-full bg-paper/15" />
        <span className="size-2 rounded-full bg-paper/15" />
        {label && (
          <span className="mx-auto block h-[1.15rem] max-w-[70%] min-w-0 truncate rounded-[3px] bg-paper/[0.05] px-3 text-center font-mono text-[0.75rem] leading-[1.15rem] text-mist sm:h-5 sm:leading-5">
            {label}
          </span>
        )}
        {label && <span className="w-[2.625rem]" aria-hidden />}
      </div>
      <div className={cn("relative aspect-[16/10] overflow-hidden", scroll && "scrollshot")}>{children}</div>
    </div>
  );
}

/** Téléphone stylisé (cadre neutre). */
export function PhoneFrame({ children, ariaLabel, className }: { children: ReactNode; ariaLabel?: string; className?: string }) {
  return (
    <div
      {...a11y(ariaLabel)}
      className={cn(
        "relative overflow-hidden rounded-[2.1rem] border-[5px] border-[#1b2230] bg-black shadow-[0_50px_100px_-30px_rgba(0,0,0,0.95)] ring-1 ring-paper/10",
        className,
      )}
    >
      <div className="relative aspect-[390/844] overflow-hidden rounded-[1.75rem]">
        {children}
        <span aria-hidden className="absolute top-2 left-1/2 h-[0.9rem] w-[30%] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}
