import { ApiError, route } from "@/server/api";
import { ProviderError } from "@/server/providers/http";
import { geocodeAddress } from "@/server/providers/geo";

export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 200) ?? "";
  try {
    return { items: await geocodeAddress(q) };
  } catch (e) {
    if (e instanceof ProviderError) throw new ApiError(502, "geocoder_unavailable", `Service de géocodage indisponible : ${e.message}`);
    throw e;
  }
});
