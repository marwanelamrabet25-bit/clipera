import { dbError, route } from "@/server/api";

/** Écarter une proposition de fusion (ce ne sont pas les mêmes établissements). */
export const DELETE = route<RouteContext<"/api/merge-candidates/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error } = await supabase.from("merge_candidates").update({ status: "dismissed", resolved_at: new Date().toISOString() }).eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});
