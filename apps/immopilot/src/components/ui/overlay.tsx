"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Dialog, DropdownMenu, Popover as P, Tooltip as T } from "radix-ui";
import { X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const overlay = "fixed inset-0 z-50 bg-navy/35 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:fade-out duration-200";

/** Panneau latéral sur ordinateur, feuille montante sur mobile. */
export function Sheet({ open, onOpenChange, title, description, children, footer, width = "md:w-[520px]", bare }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode; width?: string; bare?: boolean }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlay} />
        <Dialog.Content aria-describedby={undefined} className={cn("fixed z-50 flex flex-col bg-surface shadow-pop outline-none duration-300 ease-out data-[state=open]:animate-in data-[state=closed]:animate-out",
          "max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[94dvh] max-md:rounded-t-xl max-md:data-[state=open]:slide-in-from-bottom max-md:data-[state=closed]:slide-out-to-bottom",
          "md:inset-y-2 md:right-2 md:rounded-lg md:data-[state=open]:slide-in-from-right-8 md:data-[state=open]:fade-in md:data-[state=closed]:slide-out-to-right-8 md:data-[state=closed]:fade-out", bare && "max-md:h-[94dvh]", width)}>
          <header className="flex items-start justify-between gap-4 border-b px-5 py-3.5">
            <div className="min-w-0"><Dialog.Title className="text-lg font-semibold text-navy">{title}</Dialog.Title>{description && <p className="text-sm text-muted">{description}</p>}</div>
            <Dialog.Close asChild><Button variant="ghost" size="iconSm" aria-label="Fermer" className="-mr-2"><X /></Button></Dialog.Close>
          </header>
          {bare ? children : <div className="scroll-soft min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>}
          {footer && <footer className="safe-b border-t bg-canvas/60"><div className="flex items-center justify-end gap-2 px-5 py-3">{footer}</div></footer>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Modal({ open, onOpenChange, title, children, footer, className }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children?: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlay} />
        <Dialog.Content aria-describedby={undefined} className={cn("fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-surface p-5 shadow-pop outline-none duration-200 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-[0.97] data-[state=closed]:animate-out data-[state=closed]:fade-out", className)}>
          <Dialog.Title className="text-lg font-semibold text-navy">{title}</Dialog.Title>
          <div className="mt-2 text-ink-2">{children}</div>
          {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type Ask = { title: string; body?: React.ReactNode; confirm?: string; /** Le bouton qui ne fait rien. « Annuler » par défaut. */ cancel?: string; danger?: boolean };
const ConfirmCtx = createContext<(a: Ask) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null); const [open, setOpen] = useState(false);
  const done = useRef<(v: boolean) => void>(() => {});
  const fn = useCallback((a: Ask) => new Promise<boolean>((r) => { done.current = r; setAsk(a); setOpen(true); }), []);
  const close = (v: boolean) => { done.current(v); setOpen(false); };
  return (
    <ConfirmCtx.Provider value={fn}>{children}
      <Modal open={open} onOpenChange={(o) => !o && close(false)} title={ask?.title ?? ""} footer={<><Button onClick={() => close(false)}>{ask?.cancel ?? "Annuler"}</Button><Button variant={ask?.danger ? "danger" : "primary"} onClick={() => close(true)}>{ask?.confirm ?? "Confirmer"}</Button></>}>{ask?.body}</Modal>
    </ConfirmCtx.Provider>
  );
}

const pop = "z-50 rounded-lg bg-surface shadow-pop outline-none duration-150 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-[0.97] data-[state=closed]:animate-out data-[state=closed]:fade-out";
export function Popover({ trigger, children, align = "start", className, open, onOpenChange }: { trigger: React.ReactNode; children: React.ReactNode; align?: "start" | "end" | "center"; className?: string; open?: boolean; onOpenChange?: (o: boolean) => void }) {
  return <P.Root open={open} onOpenChange={onOpenChange}><P.Trigger asChild>{trigger}</P.Trigger><P.Portal><P.Content align={align} sideOffset={6} collisionPadding={8} className={cn(pop, "p-3", className)}>{children}</P.Content></P.Portal></P.Root>;
}

export type MenuItem = { label: string; icon?: LucideIcon; onSelect?: () => void; href?: string; danger?: boolean; hint?: string; disabled?: boolean } | "sep" | { heading: string };
export function Menu({ trigger, items, align = "end", className }: { trigger: React.ReactNode; items: (MenuItem | false | null | undefined | "")[]; align?: "start" | "end"; className?: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={6} collisionPadding={8} className={cn(pop, "scroll-soft max-h-[70dvh] min-w-52 overflow-y-auto p-1", className)}>
          {items.map((it, i) => !it ? null : it === "sep" ? <DropdownMenu.Separator key={i} className="mx-1 my-1 h-px bg-line" />
            : "heading" in it ? <DropdownMenu.Label key={i} className="px-2 pb-1 pt-2 text-xs font-medium text-muted">{it.heading}</DropdownMenu.Label>
            : <DropdownMenu.Item key={i} disabled={it.disabled} onSelect={it.onSelect} asChild={!!it.href}
                className={cn("flex cursor-pointer select-none items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-base outline-none data-[highlighted]:bg-sunken data-[disabled]:opacity-45 max-md:py-2.5", it.danger ? "text-bad data-[highlighted]:bg-bad-wash" : "text-ink")}>
                {it.href ? <Link href={it.href}>{it.icon && <it.icon className="size-4 text-muted" aria-hidden />}{it.label}</Link>
                  : <>{it.icon && <it.icon className={cn("size-4", it.danger ? "text-bad" : "text-muted")} aria-hidden /> }<span className="flex-1">{it.label}</span>{it.hint && <span className="text-xs text-muted">{it.hint}</span>}</>}
              </DropdownMenu.Item>)}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function Tip({ label, children, side = "bottom" }: { label: React.ReactNode; children: React.ReactNode; side?: "bottom" | "right" | "top" | "left" }) {
  return <T.Root><T.Trigger asChild>{children}</T.Trigger><T.Portal><T.Content side={side} sideOffset={6} collisionPadding={8} className="z-[60] max-w-64 rounded-md bg-navy px-2 py-1 text-xs text-white shadow-pop duration-150 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in">{label}</T.Content></T.Portal></T.Root>;
}
export const TipProvider = ({ children }: { children: React.ReactNode }) => <T.Provider delayDuration={350}>{children}</T.Provider>;
