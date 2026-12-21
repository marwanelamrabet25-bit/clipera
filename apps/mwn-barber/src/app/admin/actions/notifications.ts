"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { fromDb, type ActionResult } from "@/lib/admin/result";

export async function markAllRead(): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Tout est marqué comme lu." };
}

/** Ouvre une notification : la marque comme lue puis va à la réservation concernée. */
export async function openNotification(id: string, href: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  redirect(href.startsWith("/admin") ? href : "/admin/notifications");
}
