import { parseListQuery } from "@/domain/search/list-query";
import { ApiError, route } from "@/server/api";
import { applyListFilters } from "@/server/companies/list";

const MAX_POINTS = 8000;
const COLS = "id, name, latitude, longitude, score, website_status, status_label, status_color, category_label, city, prospect_id";

/** Points cartographiables (coordonnées connues) pour une recherche, une liste ou la base, avec les mêmes filtres que la liste. */
export const GET = route(async (req, { supabase }) => {
  const url = new URL(req.url);
  const f = parseListQuery(url.searchParams);
  const isId = (v: string | null): v is string => !!v && /^[0-9a-f-]{36}$/.test(v);
  const jobId = url.searchParams.get("job");
  const listId = url.searchParams.get("liste");
  const base = isId(jobId)
    ? supabase.from("search_result_overview").select(COLS).eq("job_id", jobId)
    : isId(listId)
      ? supabase.from("list_item_overview").select(COLS).eq("list_id", listId)
      : supabase.from("company_overview").select(COLS);
  const q = applyListFilters(base, f).not("latitude", "is", null).not("longitude", "is", null);
  const { data, error } = await q.order("score", { ascending: false, nullsFirst: false }).limit(MAX_POINTS);
  if (error) throw new ApiError(500, "db_error", "Impossible de charger la carte.");
  return { points: data ?? [], truncated: (data?.length ?? 0) >= MAX_POINTS, max: MAX_POINTS };
});
