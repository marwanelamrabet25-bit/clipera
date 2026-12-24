"use client";

import Link from "next/link";
import { forwardRef, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, LoaderCircle } from "lucide-react";
import { contact } from "@/config/site";
import { primaryButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { HONEYPOT_FIELD } from "@/lib/form-status";

export const inputCls =
  "block w-full rounded-[3px] border border-field bg-ink-2 px-4 py-3.5 text-[1rem] text-paper placeholder:text-slate transition-[border-color,box-shadow] duration-200 hover:border-paper focus:border-electric focus:shadow-[0_0_0_1px_var(--color-electric)] focus:outline-none aria-[invalid=true]:border-error aria-[invalid=true]:shadow-[0_0_0_1px_var(--color-error)]";

/** Compteur de caractères : visuel seulement, la limite est aussi vérifiée à l'envoi. */
export function CharCount({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className={cn("ml-auto text-[0.8rem] font-normal tabular-nums", value > max ? "text-error" : "text-slate")}>
      {value}/{max}
    </span>
  );
}

/** Liste déroulante native, avec le même chevron que les autres sélecteurs du site. */
export function SelectShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      {children}
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-mist" />
    </div>
  );
}

export function FieldShell({
  id,
  label,
  optional,
  error,
  children,
  className,
  hint,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
  className?: string;
  hint?: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-3 text-[0.9rem] font-medium text-paper">
        <span>
          {label}
          {!optional && (
            <span className="text-electric" aria-hidden>
              {" "}
              *
            </span>
          )}
        </span>
        {optional && <span className="text-[0.8rem] font-normal text-slate">Facultatif</span>}
        {hint}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Pièges à robots : champ invisible + horodatage posé au chargement. */
export const BotTraps = forwardRef<HTMLInputElement>(function BotTraps(_props, ref) {
  return (
    <>
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="hp-confirm">Laisser ce champ vide</label>
        <input
          id="hp-confirm"
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-lpignore="true"
          data-1p-ignore=""
        />
      </div>
      <input ref={ref} type="hidden" name="startedAt" defaultValue="" />
    </>
  );
});

export function ConsentField({ error, defaultChecked, text }: { error?: string; defaultChecked?: boolean; text: ReactNode }) {
  return (
    <div className="sm:col-span-2">
      <label className="flex cursor-pointer items-start gap-3.5 text-[0.95rem] leading-relaxed text-mist">
        <span className="relative mt-px grid size-6 shrink-0 place-items-center">
          <input
            type="checkbox"
            name="consent"
            aria-required
            defaultChecked={defaultChecked}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "consent-error" : undefined}
            className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-[3px] border border-field bg-ink-2 transition-colors checked:border-electric checked:bg-electric hover:border-paper aria-[invalid=true]:border-error"
          />
          <Check aria-hidden strokeWidth={3} className="pointer-events-none relative size-4 text-ink opacity-0 peer-checked:opacity-100" />
        </span>
        <span>
          {text} En savoir plus :{" "}
          <Link href="/politique-confidentialite" className="link-inline">
            politique de confidentialité
          </Link>
          .
          <span className="text-electric" aria-hidden>
            {" "}
            *
          </span>
        </span>
      </label>
      {error && (
        <p id="consent-error" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function SubmitRow({ pending, label }: { pending: boolean; label: string }) {
  return (
    <>
      <div className="mt-9 flex flex-wrap-reverse items-center justify-between gap-5 border-t border-line pt-8">
        <p id="form-note" className="text-sm text-mist">
          <span className="text-electric">*</span> Champs obligatoires.
        </p>
        <button
          type="submit"
          disabled={pending}
          className={cn(primaryButton, "w-full disabled:cursor-wait disabled:opacity-70 sm:w-auto")}
        >
          {pending ? "Envoi en cours…" : label}
          {pending ? (
            <LoaderCircle className="size-[1.1rem] animate-spin" aria-hidden />
          ) : (
            <ArrowRight className="size-[1.1rem] transition-transform duration-300 group-hover/btn:translate-x-1" aria-hidden />
          )}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {pending ? "Envoi du formulaire en cours." : ""}
      </p>
    </>
  );
}

type AlertStatus = "unconfigured" | "failed" | "limited" | "blocked" | "too-fast";

const ALERTS: Record<AlertStatus, { title: string; fallback: boolean }> = {
  unconfigured: {
    title: "L’envoi en ligne n’est pas encore activé sur ce site : votre demande n’a pas été transmise.",
    fallback: true,
  },
  failed: {
    title: "Votre demande n’a pas pu être envoyée pour le moment.",
    fallback: true,
  },
  blocked: { title: "Votre demande n’a pas pu être envoyée.", fallback: true },
  limited: {
    title: "Plusieurs demandes ont été envoyées depuis votre connexion en peu de temps. Réessayez dans quelques minutes.",
    fallback: true,
  },
  "too-fast": {
    title:
      "Le formulaire a été envoyé un peu trop vite. Vérifiez vos informations, puis cliquez de nouveau sur le bouton d’envoi.",
    fallback: false,
  },
};

export const isAlertStatus = (s: string): s is AlertStatus => s in ALERTS;

/** Message affiché quand la demande n'a PAS été transmise : jamais de faux succès, solution de repli proposée. */
export const DeliveryAlert = forwardRef<HTMLDivElement, { status: AlertStatus; mailto: string }>(function DeliveryAlert(
  { status, mailto },
  ref,
) {
  const a = ALERTS[status];
  return (
    <div ref={ref} tabIndex={-1} role="alert" className="mb-10 border border-error bg-ink-3 p-6 outline-none">
      <p className="font-semibold text-paper">{a.title}</p>
      {a.fallback && (
        <>
          <p className="mt-2 text-mist">
            Vos informations sont conservées dans le formulaire. Vous pouvez aussi nous écrire depuis votre messagerie, ou nous
            appeler au{" "}
            <a href={`tel:${contact.phoneE164}`} className="link-inline whitespace-nowrap">
              {contact.phoneDisplay}
            </a>
            .
          </p>
          <a
            href={mailto}
            className="mt-5 inline-flex h-11 items-center gap-3 rounded-[3px] bg-electric px-4 font-semibold text-ink transition-colors hover:bg-glow"
          >
            Écrire depuis ma messagerie <ArrowRight className="size-4" aria-hidden />
          </a>
        </>
      )}
    </div>
  );
});

export const SuccessPanel = forwardRef<HTMLDivElement, { title: string; children: ReactNode }>(function SuccessPanel(
  { title, children },
  ref,
) {
  return (
    <div ref={ref} tabIndex={-1} role="status" className="outline-none">
      <span className="grid size-12 place-items-center bg-electric text-ink">
        <Check className="size-6" aria-hidden />
      </span>
      <h2 className="mt-8 measure-20 text-[clamp(1.7rem,1.4rem+1.2vw,2.4rem)] leading-[1.08] font-bold tracking-[-0.04em] text-paper">
        {title}
      </h2>
      <div className="mt-4 measure-48 text-mist">{children}</div>
    </div>
  );
});

export function buildMailto(subject: string, lines: string[]) {
  return `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
