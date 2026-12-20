import { z } from "zod";
import { ApiError, readJson, route } from "@/server/api";
import { ProviderError } from "@/server/providers/http";
import { createSearchJob } from "@/server/search/engine";

const Body = z.object({ params: z.unknown(), savedSearchId: z.string().uuid().nullish(), name: z.string().max(120).optional(), save: z.boolean().optional() });

export const POST = route(async (req, { supabase }) => {
  const body = await readJson(req, Body);
  let savedSearchId = body.savedSearchId ?? null;
  try {
    if (body.save && !savedSearchId) {
      const { SearchParams, searchName } = await import("@/domain/search/params");
      const params = SearchParams.parse(body.params);
      const { data, error } = await supabase.from("saved_searches").insert({ name: body.name?.trim() || searchName(params), params: params as never }).select("id").single();
      if (error) throw new ApiError(500, "db_error", "Impossible d'enregistrer la recherche.");
      savedSearchId = data.id;
    }
    const job = await createSearchJob(supabase, body.params, { savedSearchId, name: body.name });
    return { job };
  } catch (e) {
    if (e instanceof ProviderError && e.kind === "bad_request") throw new ApiError(400, "no_source", e.message);
    throw e;
  }
});
