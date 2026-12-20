import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

export const badgeVariants = cva("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap [&_svg]:size-3", {
  variants: {
    tone: {
      neutral: "bg-neutral-wash text-muted",
      blue: "bg-primary-wash text-primary-soft",
      green: "bg-success-wash text-success-soft",
      orange: "bg-warning-wash text-warning-soft",
      red: "bg-danger-wash text-danger-soft",
      violet: "bg-violet-500/12 text-violet-300",
      outline: "border border-line-strong text-muted",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

/** Couleurs de statut CRM → ton de badge. */
export const STATUS_TONE: Record<string, VariantProps<typeof badgeVariants>["tone"]> = {
  slate: "neutral", zinc: "neutral", blue: "blue", sky: "blue", violet: "violet", amber: "orange", orange: "orange", green: "green", emerald: "green", red: "red", rose: "red",
};
export const STATUS_DOT: Record<string, string> = {
  slate: "bg-slate-400", zinc: "bg-zinc-500", blue: "bg-blue-500", sky: "bg-sky-400", violet: "bg-violet-400", amber: "bg-amber-400", orange: "bg-orange-500", green: "bg-green-500", emerald: "bg-emerald-400", red: "bg-red-500", rose: "bg-rose-400",
};

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-xl border border-line bg-surface", className)} {...props} />;
}
export function CardHeader({ title, description, actions, className }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 border-b border-line px-4 py-3", className)}>
      <div className="min-w-0">
        <h3 className="text-[13px] font-semibold text-fg">{title}</h3>
        {description ? <p className="mt-0.5 text-xs text-subtle">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-shimmer rounded-md bg-[linear-gradient(90deg,rgb(148_163_184/0.06),rgb(148_163_184/0.12),rgb(148_163_184/0.06))] bg-[length:200%_100%]", className)} />;
}

export function Separator({ className, vertical }: { className?: string; vertical?: boolean }) {
  return <div className={cn(vertical ? "w-px self-stretch" : "h-px w-full", "bg-line", className)} />;
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return <kbd className={cn("rounded border border-line-strong bg-overlay px-1 font-mono text-[10px] text-subtle", className)}>{children}</kbd>;
}

export function EmptyState({ icon, title, description, action, className }: { icon?: React.ReactNode; title: string; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon ? <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-line bg-elevated text-muted [&_svg]:size-5">{icon}</div> : null}
      <p className="text-sm font-medium text-fg">{title}</p>
      {description ? <p className="mt-1 max-w-md text-[13px] text-subtle">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Progress({ value, className, tone = "blue" }: { value: number; className?: string; tone?: "blue" | "green" | "orange" | "red" }) {
  const color = { blue: "bg-primary", green: "bg-success", orange: "bg-warning", red: "bg-danger" }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-overlay", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Stat({ label, value, hint, icon, className }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-line bg-surface px-4 py-3", className)}>
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{label}</span>
        {icon ? <span className="text-subtle [&_svg]:size-4">{icon}</span> : null}
      </div>
      <div className="tabular mt-1.5 text-[22px] font-semibold tracking-tight text-fg">{value}</div>
      {hint ? <div className="mt-0.5 text-xs text-subtle">{hint}</div> : null}
    </div>
  );
}
