import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { logAudit } from "@/server/crm/prospects";

const Patch = z
  .object({
    subject: z.string().trim().max(300).nullable().optional(),
    body: z.string().trim().min(1, "Le message est vide.").max(8000).optional(),
    status: z.enum(["draft", "saved", "sent"]).optional(),
  })
  .refine((b) => Object.keys(b).length > 0, "Aucune modification.");

/** Modifier, enregistrer ou marquer « envoyé » un message (l'envoi réel est fait par l'utilisateur, hors de l'outil). */
export const PATCH = route<RouteContext<"/api/ai/messages/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const body = await readJson(req, Patch);
  const update: { subject?: string | null; body?: string; status?: string; sent_at?: string | null } = {};
  if (body.subject !== undefined) update.subject = body.subject || null;
  if (body.body !== undefined) update.body = body.body;
  if (body.status) {
    update.status = body.status;
    update.sent_at = body.status === "sent" ? new Date().toISOString() : null;
  }
  const { data, error } = await supabase.from("ai_messages").update(update).eq("id", id).select("*").maybeSingle();
  if (error) dbError(error);
  if (!data) throw new ApiError(404, "not_found", "Message introuvable.");
  if (body.status === "sent") await logAudit(supabase, "message.marked_sent", "ai_message", id, { channel: data.channel });
  return { message: data };
});

export const DELETE = route<RouteContext<"/api/ai/messages/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error, count } = await supabase.from("ai_messages").delete({ count: "exact" }).eq("id", id);
  if (error) dbError(error);
  if (!count) throw new ApiError(404, "not_found", "Message introuvable.");
  return { ok: true };
});
