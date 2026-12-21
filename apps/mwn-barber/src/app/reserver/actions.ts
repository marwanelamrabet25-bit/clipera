"use server";
import { z } from "zod";
import { serviceClient } from "@/lib/supabase/service";
import { normalizePhone } from "@/lib/phone";
import { verifyFormToken, ipFingerprint } from "@/lib/tokens";
import { allow } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { checkTravel } from "@/lib/travel";
import { dbErrorCode, errorMessage } from "@/lib/errors";
import { trackingUrl } from "@/lib/email/outbox";
import { kick } from "@/lib/jobs";
import { SETTINGS_COLUMNS, type Settings } from "@/lib/types";

export type BookingFormState =
  | { status: "idle" }
  | { status: "error"; message: string; fields?: Record<string, string>; slotTaken?: boolean }
  | { status: "success"; reference: string; trackingUrl: string; startsAt: string; priceCents: number; travelFeeCents: number; location: "salon" | "home" };

const name = z.string().trim().min(1, "Requis").max(60, "Trop long");
const schema = z
  .object({
    service_id: z.uuid(),
    starts_at: z.iso.datetime({ offset: true }),
    location_type: z.enum(["salon", "home"]),
    first_name: name,
    last_name: name,
    email: z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide")).refine((v) => v.length <= 254, "Trop long"),
    phone: z.string().trim().min(6, "Numéro invalide").max(30, "Numéro invalide"),
    address_line: z.string().trim().max(200).optional().default(""),
    postal_code: z.string().trim().optional().default(""),
    city: z.string().trim().max(100).optional().default(""),
    comment: z.string().trim().max(1000, "1000 caractères maximum").optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.location_type === "home") {
      if (!v.address_line) ctx.addIssue({ code: "custom", path: ["address_line"], message: "Requis" });
      if (!/^\d{5}$/.test(v.postal_code)) ctx.addIssue({ code: "custom", path: ["postal_code"], message: "5 chiffres" });
      if (!v.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Requis" });
    }
  });

export async function submitBooking(_prev: BookingFormState, form: FormData): Promise<BookingFormState> {
  // Champ piège invisible : rempli uniquement par les robots. Réponse neutre, rien n'est enregistré.
  if (String(form.get("website") ?? "") !== "") {
    return { status: "error", message: "Ta demande n'a pas pu être envoyée. Réessaie." };
  }
  if (!verifyFormToken(String(form.get("form_token") ?? ""))) {
    return { status: "error", message: "La page a expiré ou a été envoyée trop vite. Recharge-la puis réessaie." };
  }

  const ip = ipFingerprint(await clientIp());
  if (!(await allow(`booking:ip:h:${ip}`, 6, 3600)) || !(await allow(`booking:ip:d:${ip}`, 15, 86400))) {
    return { status: "error", message: "Trop de demandes depuis cette connexion. Réessaie plus tard." };
  }

  const parsed = schema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "");
      if (k && !fields[k]) fields[k] = issue.message;
    }
    return { status: "error", message: "Vérifie les champs indiqués.", fields };
  }
  const v = parsed.data;
  const phone = normalizePhone(v.phone);
  if (!phone) return { status: "error", message: "Vérifie les champs indiqués.", fields: { phone: "Numéro de téléphone invalide" } };

  const db = serviceClient();
  let travel: { latitude: number | null; longitude: number | null; distanceKm: number | null } = { latitude: null, longitude: null, distanceKm: null };
  if (v.location_type === "home") {
    const { data: s } = await db.from("settings").select(SETTINGS_COLUMNS).eq("id", 1).single();
    const check = await checkTravel(s as unknown as Settings, { line: v.address_line, postalCode: v.postal_code, city: v.city });
    if (!check.ok) {
      const radius = (s as unknown as Settings).travel_radius_km;
      return {
        status: "error",
        message: radius
          ? `Cette adresse est en dehors de la zone de déplacement (${String(radius).replace(".", ",")} km autour de Pierrefontaine-les-Varans). Tu peux choisir un rendez-vous chez MWN BARBER.`
          : "Les déplacements ne sont pas proposés dans cette commune. Tu peux choisir un rendez-vous chez MWN BARBER.",
        fields: { address_line: "Hors zone de déplacement" },
      };
    }
    travel = check;
  }

  const { data, error } = await db.rpc("create_public_booking", {
    p: {
      service_id: v.service_id,
      starts_at: v.starts_at,
      location_type: v.location_type,
      first_name: v.first_name,
      last_name: v.last_name,
      email: v.email,
      phone,
      address_line: v.address_line,
      postal_code: v.postal_code,
      city: v.city,
      latitude: travel.latitude,
      longitude: travel.longitude,
      distance_km: travel.distanceKm,
      comment: v.comment,
    },
  });
  if (error) {
    const code = dbErrorCode(error);
    if (!["slot_unavailable", "slot_too_soon", "slot_too_far", "too_many_requests", "booking_disabled", "service_unavailable", "home_service_disabled", "address_required"].includes(code)) {
      console.error("[booking] create_public_booking", error.message);
    }
    return { status: "error", message: errorMessage(code), slotTaken: code === "slot_unavailable" || code === "slot_too_soon" };
  }

  const r = data as { id: string; reference: string; starts_at: string; price_cents: number; travel_fee_cents: number };
  kick({ emails: true, calendar: false });
  return {
    status: "success",
    reference: r.reference,
    trackingUrl: trackingUrl({ id: r.id, reference: r.reference }),
    startsAt: r.starts_at,
    priceCents: r.price_cents,
    travelFeeCents: r.travel_fee_cents,
    location: v.location_type,
  };
}
