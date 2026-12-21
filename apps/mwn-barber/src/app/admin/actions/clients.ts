"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { fail, fromDb, zodFieldErrors, type ActionResult } from "@/lib/admin/result";
import { kick } from "@/lib/jobs";
import { normalizePhone } from "@/lib/phone";

const schema = z
  .object({
    firstName: z.string().trim().min(1, "Prénom requis").max(60),
    lastName: z.string().trim().min(1, "Nom requis").max(60),
    phone: z.string().trim().max(30).optional().default(""),
    email: z.union([z.email("E-mail invalide"), z.literal("")]).optional().default(""),
    notes: z.string().trim().max(2000).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.phone && !normalizePhone(v.phone)) ctx.addIssue({ code: "custom", path: ["phone"], message: "Numéro invalide" });
  });

export type ClientInput = z.input<typeof schema>;

function row(v: z.output<typeof schema>) {
  return {
    first_name: v.firstName,
    last_name: v.lastName,
    phone: v.phone ? normalizePhone(v.phone) : null,
    email: v.email ? v.email.toLowerCase() : null,
    notes: v.notes || null,
  };
}

export async function updateClient(id: string, input: ClientInput): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const { error, count } = await supabase.from("clients").update(row(parsed.data), { count: "exact" }).eq("id", id);
  if (error) return fromDb(error);
  if (!count) return fail("Fiche introuvable.");
  kick({ emails: false, calendar: true }); // le nom apparaît dans les événements de l'agenda connecté
  refresh();
  return { ok: true, message: "Fiche mise à jour." };
}

export async function createClientRecord(input: ClientInput): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const { data, error } = await supabase.from("clients").insert({ ...row(parsed.data), source: "manual" }).select("id").single();
  if (error) return fromDb(error);
  return { ok: true, message: "Fiche créée.", data: { id: data.id as string } };
}

/** Fusion décidée par l'administrateur : les réservations de « remove » passent sur « keep ». */
export async function mergeClients(keep: string, remove: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_merge_clients", { p_keep: keep, p_remove: remove });
  if (error) return fromDb(error);
  kick({ emails: false, calendar: true });
  refresh();
  return { ok: true, message: "Fiches fusionnées." };
}

/** Droit à l'effacement : fiche supprimée, réservations passées anonymisées. */
export async function deleteClient(id: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_delete_client", { p_id: id });
  if (error) return fromDb(error);
  redirect("/admin/clients?supprime=1");
}
