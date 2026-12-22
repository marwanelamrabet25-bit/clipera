import Link from "next/link";
import { House } from "lucide-react";
import { StatusBadge, StatusDot, Tag } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { dayShort, duration, euros, hour } from "@/lib/format";
import { bookingPhone } from "@/lib/contact";
import { formatPhone } from "@/lib/phone";
import type { BookingWithClient } from "@/lib/types";

export function clientName(b: Pick<BookingWithClient, "client" | "anonymized_at">): string {
  if (b.anonymized_at) return "Client anonymisé";
  return b.client ? `${b.client.first_name} ${b.client.last_name}`.trim() : "Client";
}

/** Ligne de réservation (listes du tableau de bord, des réservations, de la fiche client). */
export function BookingItem({ booking: b, showDay = true, trailing, className }: { booking: BookingWithClient; showDay?: boolean; trailing?: React.ReactNode; className?: string }) {
  const closed = b.status === "refused" || b.status === "cancelled" || b.status === "expired";
  return (
    <div className={cn("flex items-center gap-3 px-4 py-3 sm:gap-4", className)}>
      <Link href={`/admin/reservations/${b.id}`} className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <div className="w-[52px] shrink-0">
          <div className={cn("figure text-[19px] leading-none", closed ? "text-fg-3 line-through decoration-fg-3/50" : "text-fg")}>{hour(b.starts_at)}</div>
          {showDay && <div className="mt-1 text-2xs text-fg-3">{dayShort(b.starts_at)}</div>}
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn("flex items-center gap-2 truncate text-sm font-medium", closed ? "text-fg-2" : "text-fg")}>
            <StatusDot status={b.status} className="sm:hidden" />
            <span className="truncate">{clientName(b)}</span>
            {b.location_type === "home" && <House className="size-3.5 shrink-0 text-fg-3" aria-label="À domicile" />}
            {b.source === "manual" && <Tag className="hidden sm:inline-flex">Manuel</Tag>}
          </p>
          <p className="mt-0.5 truncate text-[13px] text-fg-3">
            {b.service_name} · {duration(b.duration_minutes)} · {euros(b.price_cents + b.travel_fee_cents)}
            {b.location_type === "home" && b.city ? ` · ${b.city}` : ""}
            {bookingPhone(b) ? <span className="hidden md:inline"> · {formatPhone(bookingPhone(b))}</span> : null}
          </p>
        </div>
        <StatusBadge status={b.status} short className="hidden shrink-0 sm:inline-flex" />
      </Link>
      {trailing}
    </div>
  );
}
