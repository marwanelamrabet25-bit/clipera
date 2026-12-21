"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { fail, fromDb, zodFieldErrors, type ActionResult } from "@/lib/admin/result";
import { frenchHolidays } from "@/lib/holidays";
import { addDaysYmd, localToInstant } from "@/lib/time";

const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide");
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide");

const rangesSchema = z
  .array(z.object({ weekday: z.number().int().min(1).max(7), start: hm, end: hm }))
  .max(70)
  .superRefine((rs, ctx) => {
    rs.forEach((r, i) => {
      if (r.end <= r.start) ctx.addIssue({ code: "custom", path: [i], message: "L'heure de fin doit suivre l'heure de début." });
    });
    for (let i = 0; i < rs.length; i++)
      for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i]!, b = rs[j]!;
        if (a.weekday === b.weekday && a.start < b.end && b.start < a.end) ctx.addIssue({ code: "custom", path: [j], message: "Deux plages se chevauchent le même jour." });
      }
  });

export async function saveOpeningHours(ranges: { weekday: number; start: string; end: string }[]): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const parsed = rangesSchema.safeParse(ranges);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Horaires invalides.");
  const { error } = await supabase.rpc("admin_set_opening_hours", { p: parsed.data });
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: parsed.data.length ? "Horaires enregistrés." : "Horaires enregistrés : aucun créneau ne sera proposé." };
}

const rulesSchema = z.object({
  slot_interval_minutes: z.coerce.number().int().refine((v) => [5, 10, 15, 20, 30, 60].includes(v), "Intervalle invalide"),
  buffer_minutes: z.coerce.number().int().min(0, "Minimum 0").max(120, "Maximum 120 min"),
  min_notice_minutes: z.coerce.number().int().min(0).max(60 * 24 * 14),
  max_advance_days: z.coerce.number().int().min(1, "Minimum 1 jour").max(365, "Maximum 365 jours"),
});

export async function saveBookingRules(input: z.input<typeof rulesSchema>): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const parsed = rulesSchema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const { error } = await supabase.from("settings").update(parsed.data).eq("id", 1);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Règles de réservation enregistrées." };
}

const blockSchema = z
  .object({
    kind: z.enum(["block", "closure", "vacation"]),
    allDay: z.boolean(),
    fromDate: ymd,
    toDate: ymd,
    fromTime: hm.optional(),
    toTime: hm.optional(),
    label: z.string().trim().max(200).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.allDay ? v.toDate < v.fromDate : `${v.toDate} ${v.toTime}` <= `${v.fromDate} ${v.fromTime}`)
      ctx.addIssue({ code: "custom", path: ["toDate"], message: "La fin doit être après le début." });
    if (!v.allDay && (!v.fromTime || !v.toTime)) ctx.addIssue({ code: "custom", path: ["fromTime"], message: "Heures requises" });
  });

export type BlockInput = z.input<typeof blockSchema>;

function blockRange(v: z.output<typeof blockSchema>) {
  // Journées entières : de minuit (heure de Paris) au lendemain minuit du dernier jour — correct au changement d'heure.
  const start = v.allDay ? localToInstant(v.fromDate, "00:00") : localToInstant(v.fromDate, v.fromTime!);
  const end = v.allDay ? localToInstant(addDaysYmd(v.toDate, 1), "00:00") : localToInstant(v.toDate, v.toTime!);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** Nombre de rendez-vous actifs dans la période (pour prévenir avant de bloquer). */
export async function countBookingsInBlock(input: BlockInput): Promise<number> {
  const { supabase } = await requireAdmin();
  const parsed = blockSchema.safeParse(input);
  if (!parsed.success) return 0;
  const r = blockRange(parsed.data);
  const { data } = await supabase.rpc("admin_bookings_in_range", { p_from: r.start, p_to: r.end });
  return (data as number | null) ?? 0;
}

export async function createBlock(input: BlockInput): Promise<ActionResult<unknown>> {
  const { supabase, userId } = await requireAdmin();
  const parsed = blockSchema.safeParse(input);
  if (!parsed.success) return fail("Vérifie les champs indiqués.", { fieldErrors: zodFieldErrors(parsed.error.issues) });
  const r = blockRange(parsed.data);
  const { error } = await supabase.from("time_blocks").insert({
    starts_at: r.start, ends_at: r.end, kind: parsed.data.kind, all_day: parsed.data.allDay, label: parsed.data.label || null, created_by: userId,
  });
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: "Période bloquée : plus aucun créneau n'y est proposé." };
}

export async function deleteBlock(id: string): Promise<ActionResult<unknown>> {
  const { supabase } = await requireAdmin();
  const { error, count } = await supabase.from("time_blocks").delete({ count: "exact" }).eq("id", id);
  if (error) return fromDb(error);
  if (!count) return fail("Période introuvable.");
  refresh();
  return { ok: true, message: "Période débloquée." };
}

/** Bloque les jours fériés de l'année (sans doublon avec une fermeture déjà saisie). */
export async function blockHolidays(year: number): Promise<ActionResult<unknown>> {
  const { supabase, userId } = await requireAdmin();
  if (!Number.isInteger(year) || year < 2026 || year > 2100) return fail("Année invalide.");
  const days = frenchHolidays(year).filter((h) => h.date >= new Date().toISOString().slice(0, 10));
  if (!days.length) return { ok: true, message: "Aucun jour férié à venir pour cette année." };
  const { data: existing } = await supabase.from("time_blocks").select("starts_at").eq("all_day", true).gte("starts_at", localToInstant(`${year}-01-01`, "00:00").toISOString()).lt("starts_at", localToInstant(`${year + 1}-01-01`, "00:00").toISOString());
  const taken = new Set((existing ?? []).map((b) => new Date(b.starts_at as string).toISOString()));
  const rows = days
    .map((h) => ({ starts_at: localToInstant(h.date, "00:00").toISOString(), ends_at: localToInstant(addDaysYmd(h.date, 1), "00:00").toISOString(), kind: "closure" as const, all_day: true, label: h.label, created_by: userId }))
    .filter((r) => !taken.has(r.starts_at));
  if (!rows.length) return { ok: true, message: "Les jours fériés sont déjà bloqués." };
  const { error } = await supabase.from("time_blocks").insert(rows);
  if (error) return fromDb(error);
  refresh();
  return { ok: true, message: `${rows.length} jour${rows.length > 1 ? "s" : ""} férié${rows.length > 1 ? "s" : ""} bloqué${rows.length > 1 ? "s" : ""}.` };
}
