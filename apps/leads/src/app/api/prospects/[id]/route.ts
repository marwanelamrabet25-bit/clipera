import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { logAudit } from "@/server/crm/prospects";
import type { TablesUpdate } from "@/server/supabase/database.types";

const Patch = z
  .object({
    statusId: z.string().uuid().nullable(),
    isFavorite: z.boolean(),
    priority: z.number().int().min(0).max(3),
    notes: z.string().max(20000),
    targetService: z.string().max(80).nullable(),
    doNotContact: z.boolean(),
  })
  .partial();

export const PATCH = route<RouteContext<"/api/prospects/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, Patch);
  const update: TablesUpdate<"prospects"> = {};
  if (b.statusId !== undefined) update.status_id = b.statusId;
  if (b.isFavorite !== undefined) update.is_favorite = b.isFavorite;
  if (b.priority !== undefined) update.priority = b.priority;
  if (b.notes !== undefined) update.notes = b.notes;
  if (b.targetService !== undefined) update.target_service = b.targetService;
  if (b.doNotContact !== undefined) update.do_not_contact = b.doNotContact;
  if (!Object.keys(update).length) throw new ApiError(400, "empty", "Aucune modification.");
  const { data, error } = await supabase.from("prospects").update(update).eq("id", id).select("id, status_id, do_not_contact").maybeSingle();
  if (error) dbError(error);
  if (!data) throw new ApiError(404, "not_found", "Prospect introuvable.");
  if (b.doNotContact !== undefined) await logAudit(supabase, b.doNotContact ? "prospect.do_not_contact" : "prospect.contact_allowed", "prospect", id);
  return { prospect: data };
});

/** Ne plus suivre : supprime le suivi commercial (l'entreprise reste dans le catalogue). */
export const DELETE = route<RouteContext<"/api/prospects/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error } = await supabase.from("prospects").delete().eq("id", id);
  if (error) dbError(error);
  await logAudit(supabase, "prospect.untracked", "prospect", id);
  return { ok: true };
});
