"use client";
import { Check, ChevronRight, X } from "lucide-react";
import { Checkbox as RCheckbox, ContextMenu as RContext, Dialog as RDialog, DropdownMenu as RMenu, Popover as RPopover, Switch as RSwitch, Tabs as RTabs, Tooltip as RTooltip } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

// ─── Dialog ──────────────────────────────────────────────────────────────────
export const Dialog = RDialog.Root;
export const DialogTrigger = RDialog.Trigger;
export const DialogClose = RDialog.Close;

export function DialogContent({ title, description, children, className, footer, wide }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; className?: string; footer?: React.ReactNode; wide?: boolean }) {
  return (
    <RDialog.Portal>
      <RDialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
      <RDialog.Content
        className={cn(
          "fixed left-1/2 top-[12vh] z-50 flex max-h-[80vh] w-[calc(100vw-2rem)] -translate-x-1/2 flex-col rounded-xl border border-line-strong bg-elevated shadow-pop outline-none data-[state=open]:animate-fade-in",
          wide ? "max-w-2xl" : "max-w-md",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <RDialog.Title className="text-sm font-semibold text-fg">{title}</RDialog.Title>
            {description ? <RDialog.Description className="mt-1 text-[13px] text-muted">{description}</RDialog.Description> : <RDialog.Description className="sr-only">{typeof title === "string" ? title : "Fenêtre"}</RDialog.Description>}
          </div>
          <RDialog.Close className="rounded-md p-1 text-subtle hover:bg-hover hover:text-fg" aria-label="Fermer">
            <X className="size-4" />
          </RDialog.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</div> : null}
      </RDialog.Content>
    </RDialog.Portal>
  );
}

/** Panneau latéral (navigation mobile, détails). */
export function SheetContent({ children, side = "left", className, title }: { children: React.ReactNode; side?: "left" | "right"; className?: string; title: string }) {
  return (
    <RDialog.Portal>
      <RDialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-fade-in" />
      <RDialog.Content className={cn("fixed inset-y-0 z-50 flex w-[300px] max-w-[88vw] flex-col border-line-strong bg-surface shadow-pop outline-none", side === "left" ? "left-0 border-r" : "right-0 border-l", className)}>
        <RDialog.Title className="sr-only">{title}</RDialog.Title>
        <RDialog.Description className="sr-only">{title}</RDialog.Description>
        {children}
      </RDialog.Content>
    </RDialog.Portal>
  );
}

// ─── Menus ───────────────────────────────────────────────────────────────────
const menuContent = "z-50 min-w-44 overflow-hidden rounded-lg border border-line-strong bg-elevated p-1 shadow-pop data-[state=open]:animate-fade-in";
const menuItem =
  "relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-fg outline-none data-[highlighted]:bg-hover data-[disabled]:opacity-40 [&_svg]:size-4 [&_svg]:text-muted";

export const DropdownMenu = RMenu.Root;
export const DropdownMenuTrigger = RMenu.Trigger;
export function DropdownMenuContent({ className, align = "end", ...props }: React.ComponentProps<typeof RMenu.Content>) {
  return (
    <RMenu.Portal>
      <RMenu.Content align={align} sideOffset={4} className={cn(menuContent, className)} {...props} />
    </RMenu.Portal>
  );
}
export function DropdownMenuItem({ className, danger, ...props }: React.ComponentProps<typeof RMenu.Item> & { danger?: boolean }) {
  return <RMenu.Item className={cn(menuItem, danger && "text-danger-soft [&_svg]:text-danger-soft", className)} {...props} />;
}
export function DropdownMenuLabel({ className, ...props }: React.ComponentProps<typeof RMenu.Label>) {
  return <RMenu.Label className={cn("px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-subtle", className)} {...props} />;
}
export function DropdownMenuSeparator() {
  return <RMenu.Separator className="my-1 h-px bg-line" />;
}
export const DropdownMenuSub = RMenu.Sub;
export function DropdownMenuSubTrigger({ className, children, ...props }: React.ComponentProps<typeof RMenu.SubTrigger>) {
  return (
    <RMenu.SubTrigger className={cn(menuItem, "data-[state=open]:bg-hover", className)} {...props}>
      {children}
      <ChevronRight className="ml-auto" />
    </RMenu.SubTrigger>
  );
}
export function DropdownMenuSubContent({ className, ...props }: React.ComponentProps<typeof RMenu.SubContent>) {
  return (
    <RMenu.Portal>
      <RMenu.SubContent sideOffset={6} className={cn(menuContent, "max-h-80 overflow-y-auto", className)} {...props} />
    </RMenu.Portal>
  );
}

export const ContextMenu = RContext.Root;
export const ContextMenuTrigger = RContext.Trigger;
export function ContextMenuContent({ className, ...props }: React.ComponentProps<typeof RContext.Content>) {
  return (
    <RContext.Portal>
      <RContext.Content className={cn(menuContent, className)} {...props} />
    </RContext.Portal>
  );
}
export function ContextMenuItem({ className, danger, ...props }: React.ComponentProps<typeof RContext.Item> & { danger?: boolean }) {
  return <RContext.Item className={cn(menuItem, danger && "text-danger-soft [&_svg]:text-danger-soft", className)} {...props} />;
}
export function ContextMenuSeparator() {
  return <RContext.Separator className="my-1 h-px bg-line" />;
}
export const ContextMenuSub = RContext.Sub;
export function ContextMenuSubTrigger({ className, children, ...props }: React.ComponentProps<typeof RContext.SubTrigger>) {
  return (
    <RContext.SubTrigger className={cn(menuItem, "data-[state=open]:bg-hover", className)} {...props}>
      {children}
      <ChevronRight className="ml-auto" />
    </RContext.SubTrigger>
  );
}
export function ContextMenuSubContent({ className, ...props }: React.ComponentProps<typeof RContext.SubContent>) {
  return (
    <RContext.Portal>
      <RContext.SubContent className={cn(menuContent, "max-h-80 overflow-y-auto", className)} {...props} />
    </RContext.Portal>
  );
}

// ─── Popover / Tooltip ───────────────────────────────────────────────────────
export const Popover = RPopover.Root;
export const PopoverTrigger = RPopover.Trigger;
export function PopoverContent({ className, align = "start", ...props }: React.ComponentProps<typeof RPopover.Content>) {
  return (
    <RPopover.Portal>
      <RPopover.Content align={align} sideOffset={6} className={cn("z-50 rounded-lg border border-line-strong bg-elevated p-3 shadow-pop outline-none data-[state=open]:animate-fade-in", className)} {...props} />
    </RPopover.Portal>
  );
}

export function Tooltip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "right" | "bottom" | "left" }) {
  return (
    <RTooltip.Root delayDuration={250}>
      <RTooltip.Trigger asChild>{children}</RTooltip.Trigger>
      <RTooltip.Portal>
        <RTooltip.Content side={side} sideOffset={6} className="z-50 max-w-xs rounded-md border border-line-strong bg-overlay px-2 py-1 text-xs text-fg shadow-pop data-[state=delayed-open]:animate-fade-in">
          {content}
        </RTooltip.Content>
      </RTooltip.Portal>
    </RTooltip.Root>
  );
}
export const TooltipProvider = RTooltip.Provider;

// ─── Formulaire ──────────────────────────────────────────────────────────────
export function Checkbox({ className, ...props }: React.ComponentProps<typeof RCheckbox.Root>) {
  return (
    <RCheckbox.Root
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-line-strong bg-surface data-[state=checked]:border-primary data-[state=checked]:bg-primary-strong data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary-strong",
        className,
      )}
      {...props}
    >
      <RCheckbox.Indicator className="text-white">
        {props.checked === "indeterminate" ? <span className="block h-0.5 w-2 rounded bg-white" /> : <Check className="size-3" strokeWidth={3} />}
      </RCheckbox.Indicator>
    </RCheckbox.Root>
  );
}

export function Switch({ className, ...props }: React.ComponentProps<typeof RSwitch.Root>) {
  return (
    <RSwitch.Root className={cn("relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full border border-line-strong bg-overlay transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary-strong", className)} {...props}>
      <RSwitch.Thumb className="block size-3.5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[15px]" />
    </RSwitch.Root>
  );
}

// ─── Onglets ─────────────────────────────────────────────────────────────────
export const Tabs = RTabs.Root;
export function TabsList({ className, ...props }: React.ComponentProps<typeof RTabs.List>) {
  return <RTabs.List className={cn("flex items-center gap-1 overflow-x-auto border-b border-line", className)} {...props} />;
}
export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof RTabs.Trigger>) {
  return (
    <RTabs.Trigger
      className={cn(
        "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:text-fg data-[state=active]:border-primary data-[state=active]:text-fg [&_svg]:size-4",
        className,
      )}
      {...props}
    />
  );
}
export const TabsContent = RTabs.Content;
