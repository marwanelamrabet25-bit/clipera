import { dbError, readJson, route } from "@/server/api";
import { ListBody } from "@/server/schemas";


export const GET = route(async (_req, { supabase }) => {
  const { data, error } = await supabase.from("list_overview").select("*").order("updated_at", { ascending: false });
  if (error) dbError(error);
  return { lists: data };
});

export const POST = route(async (req, { supabase }) => {
  const b = await readJson(req, ListBody);
  const { data, error } = await supabase.from("prospect_lists").insert({ name: b.name, description: b.description ?? "", color: b.color ?? "blue" }).select("*").single();
  if (error) dbError(error, "Création de la liste impossible.");
  return { list: data };
});
