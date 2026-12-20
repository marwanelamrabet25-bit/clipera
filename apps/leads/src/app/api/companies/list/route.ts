import { parseListQuery } from "@/domain/search/list-query";
import { ApiError, route } from "@/server/api";
import { listCompanies } from "@/server/companies/list";

/** Base d'entreprises (découvertes et suivies), filtrée et paginée côté serveur. */
export const GET = route(async (req, { supabase }) => {
  const url = new URL(req.url);
  const f = parseListQuery(url.searchParams);
  const listId = url.searchParams.get("liste");
  try {
    const valid = listId && /^[0-9a-f-]{36}$/.test(listId) ? listId : undefined;
    return { ...(await listCompanies(supabase, f, { listId: valid })), page: f.page, size: f.size };
  } catch {
    throw new ApiError(500, "db_error", "Impossible de charger les entreprises.");
  }
});
