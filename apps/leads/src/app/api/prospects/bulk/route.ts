import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { ensureProspects, logAudit } from "@/server/crm/prospects";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), companyIds: z.array(z.string().uuid()).min(1).max(2000), statusId: z.string().uuid() }),
  z.object({ action: z.literal("favorite"), companyIds: z.array(z.string().uuid()).min(1).max(2000), value: z.boolean() }),
  z.object({ action: z.literal("add_to_list"), companyIds: z.array(z.string().uuid()).min(1).max(2000), listId: z.string().uuid() }),
  z.object({ action: z.literal("priority"), companyIds: z.array(z.string().uuid()).min(1).max(2000), value: z.number().int().min(0).max(3) }),
  z.object({ action: z.literal("untrack"), companyIds: z.array(z.string().uuid()).min(1).max(2000) }),
  z.object({ action: z.literal("do_not_contact"), companyIds: z.array(z.string().uuid()).min(1).max(2000), value: z.boolean() }),
]);

/** Actions groupées sur une sélection d'entreprises (les prospects sont créés au besoin). */
export const POST = route(async (req, { supabase }) => {
  const body = await readJson(req, Body);
  if (body.action === "untrack") {
    const { error } = await supabase.from("prospects").delete().in("company_id", body.companyIds);
    if (error) dbError(error);
    await logAudit(supabase, "prospects.untracked", "prospect", null, { count: body.companyIds.length });
    return { ok: true, count: body.companyIds.length };
  }
  const map = await ensureProspects(supabase, body.companyIds);
  const prospectIds = [...map.values()];
  if (body.action === "status") {
    const { data: st } = await supabase.from("prospect_statuses").select("id").eq("id", body.statusId).maybeSingle();
    if (!st) throw new ApiError(404, "not_found", "Statut introuvable.");
    const { error } = await supabase.from("prospects").update({ status_id: body.statusId }).in("id", prospectIds);
    if (error) dbError(error);
  } else if (body.action === "favorite") {
    const { error } = await supabase.from("prospects").update({ is_favorite: body.value }).in("id", prospectIds);
    if (error) dbError(error);
  } else if (body.action === "do_not_contact") {
    // Les relances ouvertes sont annulées par la base (déclencheur) lorsque l'opposition est enregistrée.
    const { error } = await supabase.from("prospects").update({ do_not_contact: body.value }).in("id", prospectIds);
    if (error) dbError(error);
  } else if (body.action === "priority") {
    const { error } = await supabase.from("prospects").update({ priority: body.value }).in("id", prospectIds);
    if (error) dbError(error);
  } else if (body.action === "add_to_list") {
    const { data: list } = await supabase.from("prospect_lists").select("id").eq("id", body.listId).maybeSingle();
    if (!list) throw new ApiError(404, "not_found", "Liste introuvable.");
    const { error } = await supabase.from("prospect_list_items").upsert(prospectIds.map((prospect_id) => ({ list_id: body.listId, prospect_id })), { onConflict: "list_id,prospect_id", ignoreDuplicates: true });
    if (error) dbError(error);
  }
  await logAudit(supabase, `prospects.bulk_${body.action}`, "prospect", null, { count: prospectIds.length });
  return { ok: true, count: prospectIds.length };
});
