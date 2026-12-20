import { dbError, route } from "@/server/api";

export const DELETE = route<RouteContext<"/api/interactions/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error } = await supabase.from("prospect_interactions").delete().eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});
