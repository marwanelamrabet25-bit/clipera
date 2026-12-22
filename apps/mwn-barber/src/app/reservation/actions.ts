"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { serviceClient } from "@/lib/supabase/service";
import { bookingEmail } from "@/lib/contact";
import { allow } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { ipFingerprint, trackingToken } from "@/lib/tokens";
import { dbErrorCode, errorMessage } from "@/lib/errors";
import { bookingFromConfirmToken, bookingFromTracking, salonAddress } from "@/lib/public-booking";
import { kick } from "@/lib/jobs";

export type PublicActionState = { status: "idle" } | { status: "error"; message: string } | { status: "done"; address?: string | null };

export async function confirmAppointment(_prev: PublicActionState, form: FormData): Promise<PublicActionState> {
  const token = String(form.get("token") ?? "");
  if (!(await allow(`confirm:${ipFingerprint(await clientIp())}`, 20, 3600))) {
    return { status: "error", message: "Trop de tentatives. Réessaie plus tard." };
  }
  const { error } = await serviceClient().rpc("confirm_booking", { p_token: token });
  if (error) return { status: "error", message: errorMessage(dbErrorCode(error)) };
  kick();
  // La page se met à jour (titre, lieu) : elle affiche désormais le rendez-vous confirmé.
  refresh();
  // L'adresse du lieu n'est communiquée qu'une fois la confirmation enregistrée.
  const b = await bookingFromConfirmToken(token);
  const address = b?.location_type === "home"
    ? `À domicile : ${[b.address_line, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")}`
    : await salonAddress().then((a) => (a ? `Adresse : ${a}` : null));
  return { status: "done", address };
}

export async function cancelAppointment(_prev: PublicActionState, form: FormData): Promise<PublicActionState> {
  const ref = String(form.get("ref") ?? "");
  const t = String(form.get("t") ?? "");
  if (!(await allow(`cancel:${ipFingerprint(await clientIp())}`, 10, 3600))) {
    return { status: "error", message: "Trop de tentatives. Réessaie plus tard." };
  }
  const booking = await bookingFromTracking(ref, t);
  if (!booking) return { status: "error", message: "Lien de suivi invalide." };
  const { error } = await serviceClient().rpc("client_cancel_booking", { p_id: booking.id });
  if (error) return { status: "error", message: errorMessage(dbErrorCode(error)) };
  kick();
  refresh();
  return { status: "done" };
}

export async function findBooking(_prev: PublicActionState, form: FormData): Promise<PublicActionState> {
  const ref = String(form.get("ref") ?? "").trim().toUpperCase();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!(await allow(`lookup:${ipFingerprint(await clientIp())}`, 10, 3600))) {
    return { status: "error", message: "Trop de tentatives. Réessaie plus tard." };
  }
  const notFound = { status: "error" as const, message: "Aucune demande ne correspond à cette référence et cet e-mail." };
  if (!/^MWN-[A-Z2-9]{6}$/.test(ref) || !email.includes("@")) return notFound;
  const { data } = await serviceClient().from("bookings").select("id, reference, contact_email, client:clients(email)").eq("reference", ref).maybeSingle();
  const known = data
    ? bookingEmail({ contact_email: data.contact_email as string | null, client: data.client as unknown as { email: string | null } | null })
    : null;
  if (!data || !known || known.toLowerCase() !== email) return notFound;
  redirect(`/reservation/suivi?ref=${encodeURIComponent(ref)}&t=${trackingToken(data.id)}`);
}
