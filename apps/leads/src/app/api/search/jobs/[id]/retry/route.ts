import { route } from "@/server/api";
import { retryFailedTasks } from "@/server/search/engine";

export const POST = route<RouteContext<"/api/search/jobs/[id]/retry">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  return { retried: await retryFailedTasks(supabase, id) };
});
