import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/auth";
import type { Promotion, Service } from "@/lib/types";

export const metadata: Metadata = { title: { default: "Administration", template: "%s · MWN BARBER" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { supabase, email } = await requireAdmin();
  const [pending, unread, latest, services, promotions, settings] = await Promise.all([
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("notifications").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("services").select("id, name, description, duration_minutes, price_cents, active, sort_order").eq("active", true).order("sort_order"),
    supabase.from("promotions").select("id, service_id, label, price_cents, starts_at, ends_at, active, applies_on").eq("active", true),
    supabase.from("settings").select("home_service_enabled, travel_fee_cents").eq("id", 1).single(),
  ]);

  return (
    <AdminShell
      email={email}
      counts={{ pending: pending.count ?? 0, unread: unread.count ?? 0, latestNotification: (latest.data?.created_at as string | undefined) ?? null }}
      bookingConfig={{
        services: (services.data ?? []) as Service[],
        promotions: (promotions.data ?? []) as Promotion[],
        homeEnabled: Boolean(settings.data?.home_service_enabled),
        travelFeeCents: (settings.data?.travel_fee_cents as number | undefined) ?? 0,
      }}
    >
      {children}
    </AdminShell>
  );
}
