import { ApiError, dbError, readJson, route } from "@/server/api";
import { InteractionBody } from "@/server/schemas";


/** Journal : appel, e-mail, message, rendez-vous… avec résultat, note et prochaine action. */
export const POST = route<RouteContext<"/api/prospects/[id]/interactions">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, InteractionBody);
  const { data: prospect } = await supabase.from("prospects").select("id, do_not_contact").eq("id", id).maybeSingle();
  if (!prospect) throw new ApiError(404, "not_found", "Prospect introuvable.");
  const { data, error } = await supabase
    .from("prospect_interactions")
    .insert({
      prospect_id: id,
      type: b.type,
      direction: b.direction ?? (b.type === "note" ? null : "outbound"),
      occurred_at: b.occurredAt ?? new Date().toISOString(),
      summary: b.summary,
      outcome: b.outcome ?? null,
      note: b.note ?? "",
      next_action: b.nextAction ?? null,
      next_action_at: b.nextActionAt ?? null,
      ai_message_id: b.aiMessageId ?? null,
    })
    .select("*")
    .single();
  if (error) dbError(error);
  if (b.statusId !== undefined && b.statusId !== null) {
    const { error: e } = await supabase.from("prospects").update({ status_id: b.statusId }).eq("id", id);
    if (e) dbError(e);
  }
  if (b.aiMessageId) await supabase.from("ai_messages").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", b.aiMessageId);
  let followUp = null;
  if (b.createFollowUp && b.nextAction && b.nextActionAt) {
    const { data: f, error: fe } = await supabase.from("follow_up_tasks").insert({ prospect_id: id, type: "follow_up", title: b.nextAction, due_at: b.nextActionAt }).select("*").single();
    if (fe) dbError(fe);
    followUp = f;
  }
  return { interaction: data, followUp };
});
