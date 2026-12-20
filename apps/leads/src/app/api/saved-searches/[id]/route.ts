import { z } from "zod";
import { dbError, readJson, route } from "@/server/api";

const Patch = z.object({ name: z.string().trim().min(1).max(120) });

export const PATCH = route<RouteContext<"/api/saved-searches/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const body = await readJson(req, Patch);
  const { error } = await supabase.from("saved_searches").update({ name: body.name }).eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});

export const DELETE = route<RouteContext<"/api/saved-searches/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error } = await supabase.from("saved_searches").delete().eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});
