import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-sm border border-line-strong bg-raised text-fg placeholder:text-fg-3 transition-colors duration-150 " +
  "hover:border-[rgb(255_255_255/0.2)] focus:border-fg-2 focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-[rgb(243_243_240/0.12)] " +
  "disabled:opacity-50 aria-[invalid=true]:border-red-line";

export function Field({
  label, htmlFor, hint, error, optional, children, className,
}: {
  label: string; htmlFor?: string; hint?: ReactNode; error?: string | null; optional?: boolean; children: ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-baseline justify-between text-[13px] font-medium text-fg-2">
        <span>{label}</span>
        {optional && <span className="text-2xs font-normal text-fg-3">facultatif</span>}
      </label>
      {children}
      {error ? (
        <p className="text-[13px] text-red" role="alert">{error}</p>
      ) : hint ? (
        <p className="text-[13px] text-fg-3">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return <input className={cn(control, "h-11 px-3", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-24 px-3 py-2.5 leading-relaxed", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(control, "h-11 appearance-none pl-3 pr-9", className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
    </div>
  );
}

/** Interrupteur accessible basé sur une case à cocher native. */
export function Toggle({ label, description, className, ...rest }: ComponentProps<"input"> & { label: string; description?: ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start justify-between gap-4 py-1", className)}>
      <span className="flex flex-col">
        <span className="text-sm text-fg">{label}</span>
        {description && <span className="text-[13px] text-fg-3">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer sr-only" {...rest} />
        <span className="h-6 w-10 rounded-full border border-line-strong bg-raised transition-colors peer-checked:border-fg peer-checked:bg-fg peer-focus-visible:ring-2 peer-focus-visible:ring-fg-2" />
        <span className="absolute left-1 top-1 size-4 rounded-full bg-fg-3 transition-transform peer-checked:translate-x-4 peer-checked:bg-canvas" />
      </span>
    </label>
  );
}

export function Checkbox({ label, className, ...rest }: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 text-sm text-fg-2", className)}>
      <input
        type="checkbox"
        className="mt-0.5 size-4.5 shrink-0 appearance-none rounded-[4px] border border-line-strong bg-raised checked:border-fg checked:bg-fg checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><path d=%22M4 8.5l2.5 2.5L12 5.5%22 fill=%22none%22 stroke=%22%230a0a0b%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/></svg>')] bg-center bg-no-repeat"
        {...rest}
      />
      <span>{label}</span>
    </label>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-sm border border-red-line bg-red-wash px-3 py-2.5 text-sm text-fg">
      {message}
    </div>
  );
}
