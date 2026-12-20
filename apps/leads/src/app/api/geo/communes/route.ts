import { ApiError, route } from "@/server/api";
import { ProviderError } from "@/server/providers/http";
import { searchCommunes } from "@/server/providers/geo";

export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  try {
    return { items: await searchCommunes(q) };
  } catch (e) {
    if (e instanceof ProviderError) throw new ApiError(502, "geo_unavailable", `Référentiel des communes indisponible : ${e.message}`);
    throw e;
  }
});
