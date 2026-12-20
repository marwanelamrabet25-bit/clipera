import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { ensureProspects } from "@/server/crm/prospects";

const Add = z.object({ companyIds: z.array(z.string().uuid()).min(1).max(2000) });
const Remove = z
  .object({ prospectIds: z.array(z.string().uuid()).max(2000).optional(), companyIds: z.array(z.string().uuid()).max(2000).optional(), moveTo: z.string().uuid().optional() })
  .refine((b) => (b.prospectIds?.length ?? 0) + (b.companyIds?.length ?? 0) > 0, "Aucune entreprise sélectionnée.");

async function assertList(supabase: Parameters<typeof ensureProspects>[0], id: string) {
  const { data } = await supabase.from("prospect_lists").select("id").eq("id", id).maybeSingle();
  if (!data) throw new ApiError(404, "not_found", "Liste introuvable.");
}

export const POST = route<RouteContext<"/api/lists/[id]/items">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { companyIds } = await readJson(req, Add);
  await assertList(supabase, id);
  const map = await ensureProspects(supabase, companyIds);
  const { error } = await supabase.from("prospect_list_items").upsert([...map.values()].map((prospect_id) => ({ list_id: id, prospect_id })), { onConflict: "list_id,prospect_id", ignoreDuplicates: true });
  if (error) dbError(error);
  await supabase.from("prospect_lists").update({ updated_at: new Date().toISOString() }).eq("id", id);
  return { added: map.size };
});

/** Retirer de la liste (ou déplacer vers une autre) : l'entreprise et son suivi sont conservés. */
export const DELETE = route<RouteContext<"/api/lists/[id]/items">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, Remove);
  const { moveTo } = b;
  let prospectIds = b.prospectIds ?? [];
  if (b.companyIds?.length) {
    const { data, error } = await supabase.from("prospects").select("id").in("company_id", b.companyIds);
    if (error) dbError(error);
    prospectIds = [...new Set([...prospectIds, ...(data ?? []).map((p) => p.id)])];
  }
  if (!prospectIds.length) return { removed: 0 };
  if (moveTo) {
    await assertList(supabase, moveTo);
    const { error: e } = await supabase.from("prospect_list_items").upsert(prospectIds.map((prospect_id) => ({ list_id: moveTo, prospect_id })), { onConflict: "list_id,prospect_id", ignoreDuplicates: true });
    if (e) dbError(e);
  }
  const { error } = await supabase.from("prospect_list_items").delete().eq("list_id", id).in("prospect_id", prospectIds);
  if (error) dbError(error);
  return { removed: prospectIds.length };
});
