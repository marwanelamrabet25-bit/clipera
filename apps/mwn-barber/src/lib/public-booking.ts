import "server-only";
import { serviceClient } from "@/lib/supabase/service";
import { sha256Hex, verifyTrackingToken } from "@/lib/tokens";
import { BOOKING_COLUMNS, type Booking } from "@/lib/types";

export type PublicBooking = Booking & { client: { first_name: string } | null };

const COLUMNS = `${BOOKING_COLUMNS}, client:clients(first_name)`;

/** Réservation retrouvée par son lien de suivi signé (référence + jeton). */
export async function bookingFromTracking(ref: string | undefined, token: string | undefined): Promise<PublicBooking | null> {
  if (!ref || !token || !/^MWN-[A-Z2-9]{6}$/.test(ref) || token.length > 64) return null;
  const { data } = await serviceClient().from("bookings").select(COLUMNS).eq("reference", ref).maybeSingle();
  if (!data) return null;
  const b = data as unknown as PublicBooking;
  return verifyTrackingToken(b.id, token) ? b : null;
}

/** Réservation retrouvée par le jeton de confirmation reçu par e-mail. */
export async function bookingFromConfirmToken(token: string | undefined): Promise<PublicBooking | null> {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const { data } = await serviceClient().from("bookings").select(COLUMNS).eq("confirm_token_hash", sha256Hex(token)).maybeSingle();
  return (data as unknown as PublicBooking) ?? null;
}

export async function salonAddress(): Promise<string | null> {
  const { data } = await serviceClient().from("settings").select("salon_address").eq("id", 1).single();
  return (data?.salon_address as string | null) ?? null;
}
