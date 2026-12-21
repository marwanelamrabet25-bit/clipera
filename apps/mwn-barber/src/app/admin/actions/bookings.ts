"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { fail, fromDb, zodFieldErrors, type ActionResult } from "@/lib/admin/result";
import { kick } from "@/lib/jobs";
import { normalizePhone } from "@/lib/phone";
import { localToInstant } from "@/lib/time";

const id = z.uuid();
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide");
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide");
const euroCents = z.coerce.number().min(0, "Prix invalide").max(1000).transform((v) => Math.round(v * 100));

function done(message: string, data?: unknown): ActionResult<unknown> {
  kick();
  refresh();
  return { ok: true, message, data };
}

export async function acceptBooking(bookingId: string, force = false): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  if (!id.safeParse(bookingId).success) return fail("Réservation introuvable.");
  const { error } = await supabase.rpc("admin_accept_booking", { p_id: bookingId, p_force: force });
  if (error) return fromDb(error);
  return done("Demande acceptée. Le client va recevoir le lien de confirmation.");
}

export async function refuseBooking(bookingId: string, reason: string, notify: boolean): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  if (!id.safeParse(bookingId).success) return fail("Réservation introuvable.");
  const { error } = await supabase.rpc("admin_refuse_booking", { p_id: bookingId, p_reason: reason.trim().slice(0, 500) || null, p_notify: notify });
  if (error) return fromDb(error);
  return done(notify ? "Demande refusée. Le client va être prévenu." : "Demande refusée, sans e-mail au client.");
}

export async function cancelBooking(bookingId: string, reason: string, notify: boolean): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  if (!id.safeParse(bookingId).success) return fail("Réservation introuvable.");
  const { error } = await supabase.rpc("admin_cancel_booking", { p_id: bookingId, p_reason: reason.trim().slice(0, 500) || null, p_notify: notify });
  if (error) return fromDb(error);
  return done(notify ? "Rendez-vous annulé. Le client va être prévenu." : "Rendez-vous annulé, sans e-mail au client.");
}

export async function completeBooking(bookingId: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_complete_booking", { p_id: bookingId });
  if (error) return fromDb(error);
  return done("Rendez-vous marqué comme terminé.");
}

export async function reopenBooking(bookingId: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_reopen_booking", { p_id: bookingId });
  if (error) return fromDb(error);
  return done("Rendez-vous repassé en « confirmé ».");
}

export async function resendConfirmation(bookingId: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_resend_confirmation", { p_id: bookingId });
  if (error) return fromDb(error);
  return done("Nouveau lien de confirmation mis en file d'envoi. L'ancien lien ne fonctionne plus.");
}

export async function retryEmail(outboxId: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_retry_email", { p_id: outboxId });
  if (error) return fromDb(error);
  return done("Nouvel essai d'envoi programmé.");
}

export async function saveInternalNote(bookingId: string, note: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_update_booking", { p_id: bookingId, p: { internal_note: note.slice(0, 2000) }, p_notify: false, p_force: false });
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Note enregistrée." };
}

export async function linkBookingClient(bookingId: string, clientId: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_link_booking_client", { p_booking: bookingId, p_client: clientId });
  if (error) return fromDb(error);
  return done("Réservation rattachée à la fiche client.");
}

// ── Modification / déplacement ───────────────────────────────────────────
const updateSchema = z
  .object({
    date: ymd,
    time: hm,
    duration: z.coerce.number().int().min(5, "Durée minimale : 5 min").max(480),
    serviceId: z.uuid(),
    price: euroCents,
    travelFee: euroCents.optional(),
    location: z.enum(["salon", "home"]),
    address: z.string().trim().max(200).optional().default(""),
    postalCode: z.string().trim().max(10).optional().default(""),
    city: z.string().trim().max(100).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.location === "home") {
      if (!v.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Adresse requise" });
      if (!/^\d{5}$/.test(v.postalCode)) ctx.addIssue({ code: "custom", path: ["postalCode"], message: "Code postal invalide" });
      if (!v.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Ville requise" });
    }
  });

export type UpdateBookingInput = z.input<typeof updateSchema>;

export async function updateBooking(bookingId: string, input: UpdateBookingInput, notify: boolean, force = false): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const v = parsed.data;
  const patch: Record<string, unknown> = {
    starts_at: localToInstant(v.date, v.time).toISOString(),
    duration_minutes: v.duration,
    service_id: v.serviceId,
    price_cents: v.price,
    location_type: v.location,
    address_line: v.location === "home" ? v.address : null,
    postal_code: v.location === "home" ? v.postalCode : null,
    city: v.location === "home" ? v.city : null,
  };
  if (v.location === "home" && v.travelFee != null) patch.travel_fee_cents = v.travelFee;
  const { data, error } = await supabase.rpc("admin_update_booking", { p_id: bookingId, p: patch, p_notify: notify, p_force: force });
  if (error) return fromDb(error);
  const changed = (data as { changed?: boolean } | null)?.changed;
  if (!changed) return { ok: true, message: "Aucune modification." };
  return done(notify ? "Rendez-vous modifié. Le client va être prévenu." : "Rendez-vous modifié, sans e-mail au client.");
}

/** Correction du prix (seule modification possible sur un rendez-vous terminé). */
export async function updateBookingPrice(bookingId: string, price: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const parsed = euroCents.safeParse(price.replace(",", "."));
  if (!parsed.success) return fail("Prix invalide.", { fieldErrors: { price: "Prix invalide" } });
  const { data, error } = await supabase.rpc("admin_update_booking", { p_id: bookingId, p: { price_cents: parsed.data }, p_notify: false, p_force: false });
  if (error) return fromDb(error);
  if (!(data as { changed?: boolean } | null)?.changed) return { ok: true, message: "Aucune modification." };
  refresh();
  return { ok: true, message: "Prix corrigé." };
}

/** Déplacement rapide depuis le calendrier (glisser-déposer) : heure seulement, durée conservée. */
export async function moveBooking(bookingId: string, startsAtIso: string, notify: boolean, force = false): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  if (!z.iso.datetime({ offset: true }).safeParse(startsAtIso).success) return fail("Horaire invalide.");
  const { error } = await supabase.rpc("admin_update_booking", { p_id: bookingId, p: { starts_at: startsAtIso }, p_notify: notify, p_force: force });
  if (error) return fromDb(error);
  return done(notify ? "Rendez-vous déplacé. Le client va être prévenu." : "Rendez-vous déplacé.");
}

// ── Rendez-vous ajouté manuellement ──────────────────────────────────────
const createSchema = z
  .object({
    clientId: z.union([z.uuid(), z.literal("")]).optional(),
    firstName: z.string().trim().min(1, "Prénom requis").max(60),
    lastName: z.string().trim().min(1, "Nom requis").max(60),
    phone: z.string().trim().max(30).optional().default(""),
    email: z.union([z.email("E-mail invalide"), z.literal("")]).optional().default(""),
    date: ymd,
    time: hm,
    duration: z.coerce.number().int().min(5, "Durée minimale : 5 min").max(480),
    serviceId: z.uuid("Choisis une prestation"),
    price: euroCents,
    location: z.enum(["salon", "home"]),
    address: z.string().trim().max(200).optional().default(""),
    postalCode: z.string().trim().max(10).optional().default(""),
    city: z.string().trim().max(100).optional().default(""),
    note: z.string().trim().max(2000).optional().default(""),
    status: z.enum(["confirmed", "accepted", "completed"]),
    sendEmail: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.location === "home") {
      if (!v.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Adresse requise" });
      if (!/^\d{5}$/.test(v.postalCode)) ctx.addIssue({ code: "custom", path: ["postalCode"], message: "Code postal invalide" });
      if (!v.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Ville requise" });
    }
    if (v.phone && !normalizePhone(v.phone)) ctx.addIssue({ code: "custom", path: ["phone"], message: "Numéro invalide" });
    if (!v.clientId && !v.phone && !v.email) ctx.addIssue({ code: "custom", path: ["phone"], message: "Téléphone ou e-mail requis" });
    if ((v.status === "accepted" || v.sendEmail) && !v.email && !v.clientId)
      ctx.addIssue({ code: "custom", path: ["email"], message: "E-mail requis pour prévenir le client" });
  });

export type CreateBookingInput = z.input<typeof createSchema>;

export async function createBooking(input: CreateBookingInput, force = false): Promise<ActionResult<{ id: string; reference: string }>> {
  const { supabase } = await requireAdmin();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const v = parsed.data;
  if (v.clientId) {
    // Fiche existante : on complète seulement les coordonnées manquantes, sans rien écraser.
    const { data: c } = await supabase.from("clients").select("email, phone").eq("id", v.clientId).maybeSingle();
    const patch: Record<string, string> = {};
    if (c && !c.email && v.email) patch.email = v.email.toLowerCase();
    if (c && !c.phone && v.phone) patch.phone = normalizePhone(v.phone)!;
    if (Object.keys(patch).length) await supabase.from("clients").update(patch).eq("id", v.clientId);
  }
  const payload = {
    client_id: v.clientId || null,
    first_name: v.firstName,
    last_name: v.lastName,
    phone: v.phone ? normalizePhone(v.phone) : null,
    email: v.email || null,
    starts_at: localToInstant(v.date, v.time).toISOString(),
    duration_minutes: v.duration,
    service_id: v.serviceId,
    price_cents: v.price,
    location_type: v.location,
    address_line: v.address,
    postal_code: v.postalCode,
    city: v.city,
    internal_note: v.note,
    status: v.status,
    send_email: v.sendEmail || v.status === "accepted",
    force,
  };
  const { data, error } = await supabase.rpc("admin_create_booking", { p: payload });
  if (error) return fromDb(error);
  kick();
  refresh();
  const r = data as { id: string; reference: string };
  return { ok: true, message: "Rendez-vous ajouté.", data: { id: r.id, reference: r.reference } };
}

/** Recherche de fiches clients (nom, téléphone, e-mail) pour le formulaire d'ajout. */
export async function searchClients(query: string) {
  const { supabase } = await requireAdmin();
  const q = query.trim().replace(/[%,()]/g, " ").slice(0, 60);
  if (q.length < 2) return [];
  const digits = q.replace(/\D/g, "");
  const filters = [`first_name.ilike.%${q}%`, `last_name.ilike.%${q}%`, `email.ilike.%${q}%`];
  if (digits.length >= 4) filters.push(`phone.ilike.%${digits.slice(-8)}%`);
  const parts = q.split(/\s+/);
  if (parts.length >= 2) filters.push(`and(first_name.ilike.%${parts[0]}%,last_name.ilike.%${parts.slice(1).join(" ")}%)`);
  const { data } = await supabase
    .from("clients")
    .select("id, first_name, last_name, email, phone")
    .or(filters.join(","))
    .order("last_name")
    .limit(8);
  return (data ?? []) as { id: string; first_name: string; last_name: string; email: string | null; phone: string | null }[];
}
