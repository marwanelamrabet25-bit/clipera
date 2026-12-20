import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";

const FollowUpBody = z.object({
  prospectId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  type: z.enum(["call", "email", "message", "follow_up", "meeting_prep", "meeting"]),
  title: z.string().trim().min(1).max(200),
  notes: z.string().max(5000).optional(),
  dueAt: z.string().datetime({ offset: true }),
});

/** Planifier une relance. Refusée si le contact est marqué « Ne plus contacter » ou si la limite de relances est atteinte. */
export const POST = route(async (req, { supabase }) => {
  const b = await readJson(req, FollowUpBody);
  let prospectId = b.prospectId;
  if (!prospectId && b.companyId) {
    const { ensureProspects } = await import("@/server/crm/prospects");
    prospectId = (await ensureProspects(supabase, [b.companyId])).get(b.companyId);
  }
  if (!prospectId) throw new ApiError(400, "invalid_input", "Prospect manquant.");
  const [{ data: prospect }, { data: settings }, { count }] = await Promise.all([
    supabase.from("prospects").select("id, do_not_contact, company_id, companies!inner(commercial_opposition)").eq("id", prospectId).maybeSingle(),
    supabase.from("user_settings").select("followup_max_count").maybeSingle(),
    supabase.from("follow_up_tasks").select("id", { count: "exact", head: true }).eq("prospect_id", prospectId).in("type", ["follow_up", "email", "message", "call"]).neq("status", "cancelled"),
  ]);
  if (!prospect) throw new ApiError(404, "not_found", "Prospect introuvable.");
  if (prospect.do_not_contact || prospect.companies.commercial_opposition) throw new ApiError(409, "do_not_contact", "Ce contact est opposé à la prospection : aucune relance possible.");
  const max = settings?.followup_max_count ?? 3;
  if (b.type === "follow_up" && (count ?? 0) >= max) {
    throw new ApiError(409, "followup_limit", `Limite de ${max} relances atteinte pour ce prospect (modifiable dans les paramètres).`);
  }
  const { data, error } = await supabase
    .from("follow_up_tasks")
    .insert({ prospect_id: prospectId, type: b.type, title: b.title, notes: b.notes ?? "", due_at: b.dueAt, sequence: (count ?? 0) + 1 })
    .select("*")
    .single();
  if (error) dbError(error);
  return { task: data };
});
