import { parseListQuery } from "@/domain/search/list-query";
import { ApiError, route } from "@/server/api";
import { listCompanies } from "@/server/companies/list";

/** Résultats d'une recherche, filtrés et paginés côté serveur. */
export const GET = route<RouteContext<"/api/search/jobs/[id]/results">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const f = parseListQuery(new URL(req.url).searchParams);
  try {
    const [list, all, withPhone] = await Promise.all([
      listCompanies(supabase, f, { jobId: id }),
      supabase.from("search_results").select("company_id", { count: "exact", head: true }).eq("job_id", id),
      supabase.from("search_result_overview").select("id", { count: "exact", head: true }).eq("job_id", id).eq("has_phone", true),
    ]);
    return { ...list, unfiltered: all.count ?? list.total, withPhone: withPhone.count ?? 0, page: f.page, size: f.size };
  } catch {
    throw new ApiError(500, "db_error", "Impossible de charger les résultats.");
  }
});
