"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Fenêtre modale native (<dialog>) : piège du focus, touche Échap, arrière-plan inerte.
 * Sur mobile, elle s'affiche en feuille depuis le bas de l'écran.
 */
export function Dialog({ open, onClose, title, description, children, footer, size = "md", className }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    d.addEventListener("cancel", onCancel);
    return () => d.removeEventListener("cancel", onCancel);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-lg border border-line-strong bg-surface p-0 shadow-pop",
        "sm:m-auto sm:max-h-[88vh] sm:rounded-lg",
        size === "sm" ? "sm:max-w-sm" : size === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg",
        "open:animate-sheet-in sm:open:animate-pop-in",
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col sm:max-h-[88vh]">
          <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-line-strong sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 sm:pt-5">
            <div className="min-w-0">
              <h2 id="dialog-title" className="text-base font-semibold text-fg">{title}</h2>
              {description && <div className="mt-1 text-[13px] leading-relaxed text-fg-3">{description}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="-mr-2 -mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-fg-3 hover:bg-raised hover:text-fg"
            >
              <X className="size-[18px]" />
            </button>
          </div>
          {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>}
          {footer && (
            <div className="safe-bottom flex flex-col-reverse gap-2 border-t border-line px-5 py-3 sm:flex-row sm:justify-end">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
