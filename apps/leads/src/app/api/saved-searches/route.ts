import { z } from "zod";
import { SearchParams } from "@/domain/search/params";
import { dbError, readJson, route } from "@/server/api";

const Body = z.object({ name: z.string().trim().min(1).max(120), params: z.unknown() });

export const POST = route(async (req, { supabase }) => {
  const body = await readJson(req, Body);
  const params = SearchParams.parse(body.params);
  const { data, error } = await supabase.from("saved_searches").insert({ name: body.name, params: params as never }).select("*").single();
  if (error) dbError(error);
  return { search: data };
});
