import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { STATUS_LABEL, STATUS_SHORT } from "@/lib/status";
import type { BookingStatus } from "@/lib/types";

/** Pastille de statut : rouge = action requise, bleu = confirmé, gris = clos. */
export function StatusDot({ status, className }: { status: BookingStatus; className?: string }) {
  if (status === "completed") return <Check className={cn("size-3.5 text-fg-2", className)} strokeWidth={2.25} aria-hidden="true" />;
  const styles: Record<Exclude<BookingStatus, "completed">, string> = {
    pending: "bg-red",
    accepted: "border-[1.5px] border-blue bg-transparent",
    confirmed: "bg-blue",
    refused: "border-[1.5px] border-fg-3 bg-transparent",
    cancelled: "border-[1.5px] border-fg-3 bg-transparent",
    expired: "border-[1.5px] border-fg-3 bg-transparent",
  };
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", styles[status], className)} aria-hidden="true" />;
}

export function StatusBadge({ status, short, className }: { status: BookingStatus; short?: boolean; className?: string }) {
  const closed = status === "refused" || status === "cancelled" || status === "expired";
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-sm px-2 text-xs font-medium whitespace-nowrap",
        status === "pending" ? "bg-red-wash text-fg" : status === "confirmed" || status === "accepted" ? "bg-blue-wash text-fg" : "bg-raised",
        closed ? "text-fg-3" : "text-fg",
        className,
      )}
    >
      <StatusDot status={status} />
      {short ? STATUS_SHORT[status] : STATUS_LABEL[status]}
    </span>
  );
}

/** Compteur (navigation, onglets). */
export function CountBadge({ count, tone = "neutral", className }: { count: number; tone?: "neutral" | "attention"; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tnum",
        tone === "attention" ? "bg-red-strong text-white" : "bg-overlay text-fg-2",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded-[4px] border border-line-strong px-1.5 text-2xs font-medium uppercase tracking-wider text-fg-2", className)}>
      {children}
    </span>
  );
}
