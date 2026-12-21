"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { fail, fromDb, zodFieldErrors, type ActionResult } from "@/lib/admin/result";
import { addDaysYmd, localToInstant } from "@/lib/time";

const euros = z.string().trim().regex(/^\d{1,4}([.,]\d{1,2})?$/, "Prix invalide").transform((v) => Math.round(Number(v.replace(",", ".")) * 100));
const ymd = z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"), z.literal("")]);

const serviceSchema = z.object({
  name: z.string().trim().min(1, "Nom requis").max(80),
  description: z.string().trim().max(300).optional().default(""),
  duration: z.coerce.number().int().min(5, "5 min minimum").max(480, "8 h maximum"),
  price: euros,
  active: z.boolean(),
});
export type ServiceInput = { name: string; description: string; duration: string; price: string; active: boolean };

export async function saveService(id: string | null, input: ServiceInput): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const v = parsed.data;
  const row = { name: v.name, description: v.description || null, duration_minutes: v.duration, price_cents: v.price, active: v.active };
  if (!v.active && id) {
    const { count } = await supabase.from("services").select("id", { count: "exact", head: true }).eq("active", true).neq("id", id);
    if (!count) return fail("Garde au moins une prestation active, sinon plus aucune réservation n'est possible.");
  }
  const { error } = id ? await supabase.from("services").update(row).eq("id", id) : await supabase.from("services").insert({ ...row, sort_order: 100 });
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: id ? "Prestation enregistrée. Les rendez-vous déjà pris gardent leur prix." : "Prestation ajoutée." };
}

const promoSchema = z
  .object({
    serviceId: z.uuid(),
    label: z.string().trim().min(1, "Nom requis").max(80),
    price: euros,
    from: ymd,
    until: ymd,
    appliesOn: z.enum(["appointment", "request"]),
    active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.from && v.until && v.until < v.from) ctx.addIssue({ code: "custom", path: ["until"], message: "La fin doit suivre le début." });
  });
export type PromotionInput = z.input<typeof promoSchema>;

export async function savePromotion(id: string | null, input: PromotionInput): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const parsed = promoSchema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const v = parsed.data;
  const row = {
    service_id: v.serviceId,
    label: v.label,
    price_cents: v.price,
    // Dates en heure de Paris ; « jusqu'au » est inclusif (fin = minuit du lendemain).
    starts_at: v.from ? localToInstant(v.from, "00:00").toISOString() : null,
    ends_at: v.until ? localToInstant(addDaysYmd(v.until, 1), "00:00").toISOString() : null,
    applies_on: v.appliesOn,
    active: v.active,
  };
  const { error } = id ? await supabase.from("promotions").update(row).eq("id", id) : await supabase.from("promotions").insert(row);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Offre enregistrée. Le prix affiché bascule automatiquement selon ses dates." };
}

export async function deletePromotion(id: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("promotions").delete().eq("id", id);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Offre supprimée. Les rendez-vous déjà pris gardent leur prix." };
}
