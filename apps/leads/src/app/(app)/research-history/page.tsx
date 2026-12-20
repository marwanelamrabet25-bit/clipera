import { HistoryView, type HistoryJob, type HistorySaved } from "@/components/search/history-view";
import { sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";
import { effectiveStatus } from "@/server/search/engine";

const PAGE = 30;

export default async function ResearchHistoryPage({ searchParams }: PageProps<"/research-history">) {
  const { supabase } = await requireMember();
  const page = Math.max(1, Number(sp((await searchParams).page)) || 1);
  const [{ data: jobs, count }, { data: saved }] = await Promise.all([
    supabase
      .from("search_jobs")
      .select("id, name, status, summary, results_count, raw_count, done_tasks, total_tasks, failed_tasks, created_at, finished_at, last_activity_at, providers, limits, capped", { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * PAGE, page * PAGE - 1),
    supabase.from("saved_searches").select("id, name, last_run_at, last_job_id, created_at").order("updated_at", { ascending: false }).limit(200),
  ]);
  const js: HistoryJob[] = (jobs ?? []).map((j) => ({
    id: j.id,
    name: j.name,
    status: effectiveStatus(j),
    summary: j.summary,
    results: j.results_count,
    raw: j.raw_count,
    done: j.done_tasks,
    total: j.total_tasks,
    failed: j.failed_tasks,
    createdAt: j.created_at,
    finishedAt: j.finished_at,
    providers: j.providers,
    limits: j.limits.length,
    capped: j.capped,
  }));
  const ss: HistorySaved[] = (saved ?? []).map((s) => ({ id: s.id, name: s.name, lastRunAt: s.last_run_at, lastJobId: s.last_job_id, createdAt: s.created_at }));
  const total = count ?? 0;
  return <HistoryView jobs={js} saved={ss} page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} />;
}
