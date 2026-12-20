import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";
import type { TablesUpdate } from "@/server/supabase/database.types";

const Patch = z.object({
  status: z.enum(["open", "done", "cancelled"]).optional(),
  dueAt: z.string().datetime({ offset: true }).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  notes: z.string().max(5000).optional(),
});

export const PATCH = route<RouteContext<"/api/follow-ups/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, Patch);
  const update: TablesUpdate<"follow_up_tasks"> = {};
  if (b.status) {
    update.status = b.status;
    update.completed_at = b.status === "done" ? new Date().toISOString() : null;
  }
  if (b.dueAt) update.due_at = b.dueAt;
  if (b.title) update.title = b.title;
  if (b.notes !== undefined) update.notes = b.notes;
  const { data, error } = await supabase.from("follow_up_tasks").update(update).eq("id", id).select("*").maybeSingle();
  if (error) dbError(error);
  if (!data) throw new ApiError(404, "not_found", "Relance introuvable.");
  return { task: data };
});

export const DELETE = route<RouteContext<"/api/follow-ups/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error } = await supabase.from("follow_up_tasks").delete().eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});
