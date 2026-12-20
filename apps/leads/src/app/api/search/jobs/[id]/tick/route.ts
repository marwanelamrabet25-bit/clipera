import { ApiError, route } from "@/server/api";
import { ProviderError } from "@/server/providers/http";
import { effectiveStatus, runTick } from "@/server/search/engine";

/** Un tour de traitement (durée bornée) ; le navigateur enchaîne les tours tant que la recherche n'est pas finie. */
export const maxDuration = 60;

export const POST = route<RouteContext<"/api/search/jobs/[id]/tick">>(async (_req, { supabase, id: userId }, ctx) => {
  const { id } = await ctx.params;
  try {
    const r = await runTick(supabase, id, userId);
    return { job: { ...r.job, status: r.finished ? r.job.status : effectiveStatus(r.job) === "interrupted" ? "running" : r.job.status }, waitMs: r.waitMs, finished: r.finished };
  } catch (e) {
    if (e instanceof ProviderError && e.kind === "not_found") throw new ApiError(404, "not_found", e.message);
    throw e;
  }
});
