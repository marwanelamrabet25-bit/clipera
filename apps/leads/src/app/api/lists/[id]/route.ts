import { dbError, readJson, route } from "@/server/api";
import { logAudit } from "@/server/crm/prospects";
import { ListBody } from "@/server/schemas";

export const PATCH = route<RouteContext<"/api/lists/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, ListBody.partial());
  const { error } = await supabase.from("prospect_lists").update(b).eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});

/** Supprimer une liste ne supprime ni les prospects ni les entreprises. */
export const DELETE = route<RouteContext<"/api/lists/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error } = await supabase.from("prospect_lists").delete().eq("id", id);
  if (error) dbError(error);
  await logAudit(supabase, "list.deleted", "list", id);
  return { ok: true };
});
