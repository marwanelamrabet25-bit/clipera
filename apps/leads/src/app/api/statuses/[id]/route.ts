import { ApiError, dbError, readJson, route } from "@/server/api";
import { StatusBody } from "@/server/schemas";

export const PATCH = route<RouteContext<"/api/statuses/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, StatusBody.partial());
  const { error } = await supabase.from("prospect_statuses").update(b).eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});

/** Supprimer un statut : les prospects concernés passent au statut par défaut. */
export const DELETE = route<RouteContext<"/api/statuses/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { data: st } = await supabase.from("prospect_statuses").select("id, is_default").eq("id", id).maybeSingle();
  if (!st) throw new ApiError(404, "not_found", "Statut introuvable.");
  if (st.is_default) throw new ApiError(409, "default_status", "Le statut par défaut ne peut pas être supprimé.");
  const { data: def } = await supabase.from("prospect_statuses").select("id").eq("is_default", true).maybeSingle();
  await supabase.from("prospects").update({ status_id: def?.id ?? null }).eq("status_id", id);
  const { error } = await supabase.from("prospect_statuses").delete().eq("id", id);
  if (error) dbError(error);
  return { ok: true };
});
