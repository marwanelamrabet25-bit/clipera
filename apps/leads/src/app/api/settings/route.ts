import { z } from "zod";
import { SERVICES, TONES } from "@/domain/messages/options";
import { dbError, readJson, route } from "@/server/api";

const Body = z
  .object({
    agency_name: z.string().trim().max(120),
    sender_name: z.string().trim().max(120),
    sender_role: z.string().trim().max(120),
    sender_email: z.union([z.literal(""), z.email().max(200)]),
    sender_phone: z.string().trim().max(40),
    signature: z.string().trim().max(1000),
    default_service: z.enum(SERVICES.map((s) => s.id) as [string, ...string[]]),
    default_tone: z.enum(TONES.map((t) => t.id) as [string, ...string[]]),
    followup_max_count: z.number().int().min(1).max(10),
    retention_months: z.number().int().min(6).max(120),
  })
  .partial();

export const PATCH = route(async (req, { supabase, id }) => {
  const body = await readJson(req, Body);
  const { data, error } = await supabase.from("user_settings").update(body).eq("user_id", id).select("*").single();
  if (error) dbError(error);
  return { settings: data };
});
