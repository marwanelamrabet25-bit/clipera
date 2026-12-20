import { z } from "zod";
import { dbError, readJson, route } from "@/server/api";
import { StatusBody } from "@/server/schemas";

export const GET = route(async (_req, { supabase }) => {
  const { data, error } = await supabase.from("prospect_statuses").select("id, key, label, color, kind, position, is_default").order("position");
  if (error) dbError(error);
  return { statuses: data };
});

export const POST = route(async (req, { supabase }) => {
  const b = await readJson(req, StatusBody);
  const key = b.label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 34) || "statut";
  const { data: last } = await supabase.from("prospect_statuses").select("position").order("position", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("prospect_statuses")
    .insert({ key: `${key}_${Math.random().toString(36).slice(2, 5)}`, label: b.label, color: b.color, kind: b.kind, position: (last?.position ?? 0) + 1 })
    .select("*")
    .single();
  if (error) dbError(error);
  return { status: data };
});

const Reorder = z.object({ order: z.array(z.string().uuid()).min(1).max(100) });
export const PUT = route(async (req, { supabase }) => {
  const { order } = await readJson(req, Reorder);
  await Promise.all(order.map((id, i) => supabase.from("prospect_statuses").update({ position: i + 1 }).eq("id", id)));
  return { ok: true };
});
