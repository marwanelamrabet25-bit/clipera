import { route } from "@/server/api";
import { stopJob } from "@/server/search/engine";

export const POST = route<RouteContext<"/api/search/jobs/[id]/stop">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  await stopJob(supabase, id);
  return { ok: true };
});
