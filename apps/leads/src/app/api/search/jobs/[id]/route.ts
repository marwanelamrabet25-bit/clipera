import { ApiError, route } from "@/server/api";
import { effectiveStatus } from "@/server/search/engine";

export const GET = route<RouteContext<"/api/search/jobs/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const [{ data: job }, { data: tasks }] = await Promise.all([
    supabase.from("search_jobs").select("*").eq("id", id).maybeSingle(),
    supabase.from("search_job_tasks").select("id, provider, label, status, attempts, results_count, requests_count, last_error, next_attempt_at").eq("job_id", id).order("position").limit(2000),
  ]);
  if (!job) throw new ApiError(404, "not_found", "Recherche introuvable.");
  return { job: { ...job, status: effectiveStatus(job) }, tasks: tasks ?? [] };
});

export const DELETE = route<RouteContext<"/api/search/jobs/[id]">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { error } = await supabase.from("search_jobs").delete().eq("id", id);
  if (error) throw new ApiError(500, "db_error", "Suppression impossible.");
  return { ok: true };
});
