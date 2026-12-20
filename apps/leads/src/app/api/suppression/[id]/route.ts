import { ApiError, dbError, route } from "@/server/api";
import { logAudit } from "@/server/crm/prospects";

export const DELETE = route<RouteContext<"/api/suppression/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error, count } = await supabase.from("suppression_list").delete({ count: "exact" }).eq("id", id);
  if (error) dbError(error);
  if (!count) throw new ApiError(404, "not_found", "Entrée introuvable.");
  await logAudit(supabase, "suppression.removed", "suppression", id);
  return { ok: true };
});
