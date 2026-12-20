import "server-only";

/**
 * Exécution des recherches : file de tâches persistante, traitée par « tours » de durée bornée
 * (compatible avec les limites des fonctions serverless). Chaque tour réserve une tâche
 * (verrou expirant, reprise automatique après interruption), traite une page ou un lot,
 * enregistre l'avancement, et gère les erreurs fournisseur avec nouvelles tentatives espacées.
 */
import type { NormalizedRecord } from "@/domain/companies/types";
import { planSearch, type OsmTaskParams, type SireneTaskParams } from "@/domain/search/plan";
import { SearchParams, searchName, areaLabel } from "@/domain/search/params";
import { cacheGet, cacheKey, cacheSet, DAY } from "@/server/cache";
import { auditCompanyWebsite } from "@/server/companies/audit";
import { describeError, ProviderError } from "@/server/providers/http";
import { communesForPostalCode } from "@/server/providers/geo";
import { fetchOverpass } from "@/server/providers/overpass";
import { buildSireneUrl, fetchSirenePage } from "@/server/providers/sirene";
import type { Json, Tables } from "@/server/supabase/database.types";

type JsonValue = NonNullable<Json>;
import type { Db } from "@/server/supabase/server";
import { ingestRecords } from "./ingest";

export type Job = Tables<"search_jobs">;
type Task = Tables<"search_job_tasks">;

const SIRENE_TTL = 7 * DAY;
const OSM_TTL = 7 * DAY;
const OSM_CHUNK = 400;
/** Au-delà, la tâche est arrêtée et la limite signalée (protège le quota du service public). */
const SIRENE_MAX_PAGES = 400;
const INTERRUPTED_AFTER_MS = 3 * 60 * 1000;

const PROVIDER_LABEL: Record<string, string> = { sirene: "SIRENE", osm: "OpenStreetMap", website: "Analyse des sites" };

export function effectiveStatus(job: Pick<Job, "status" | "last_activity_at" | "created_at">): Job["status"] {
  if (job.status === "running" || job.status === "pending") {
    const last = new Date(job.last_activity_at ?? job.created_at).getTime();
    if (Date.now() - last > INTERRUPTED_AFTER_MS) return "interrupted";
  }
  return job.status;
}

// ─── Création ────────────────────────────────────────────────────────────────
export async function createSearchJob(db: Db, rawParams: unknown, opts: { savedSearchId?: string | null; name?: string } = {}): Promise<Job> {
  const params = SearchParams.parse(rawParams);
  const extraLimits: string[] = [];
  // OpenStreetMap ne connaît pas les codes postaux comme zones : on les résout en communes (référentiel officiel).
  if (params.area.mode === "postal_code" && params.area.communes.length === 0 && params.providers.includes("osm")) {
    try {
      const found = (await Promise.all(params.area.postalCodes.map((c) => communesForPostalCode(c)))).flat();
      const unique = [...new Map(found.map((c) => [c.code, c])).values()].slice(0, 80);
      params.area.communes = unique.map((c) => ({ code: c.code, name: c.name, postalCodes: c.postalCodes, lat: c.lat, lon: c.lon, departmentCode: c.departmentCode }));
      if (!unique.length) extraLimits.push("Aucune commune trouvée pour ce code postal : OpenStreetMap n'a pas été interrogé.");
    } catch (e) {
      extraLimits.push(`Référentiel des communes indisponible (${describeError(e).message}) : OpenStreetMap n'a pas été interrogé pour ces codes postaux.`);
    }
  }
  const plan = planSearch(params);
  plan.limits.push(...extraLimits);
  if (plan.tasks.length === 0) {
    throw new ProviderError("engine", "bad_request", "Aucune source ne peut être interrogée avec ces critères (secteurs sans correspondance dans les sources activées).");
  }
  const { data: job, error } = await db
    .from("search_jobs")
    .insert({
      name: opts.name?.trim() || searchName(params),
      summary: areaLabel(params.area),
      params: params as unknown as JsonValue,
      saved_search_id: opts.savedSearchId ?? null,
      status: "pending",
      providers: [...new Set(plan.tasks.map((t) => t.provider))],
      total_tasks: plan.tasks.length,
      max_results: params.maxResults,
      limits: plan.limits,
      last_activity_at: new Date().toISOString(),
    })
    .select("*")
    .single();
  if (error || !job) throw new Error(error?.message ?? "job insert failed");

  const rows = plan.tasks.map((t, i) => ({ job_id: job.id, provider: t.provider, label: t.label, params: t.params as unknown as JsonValue, position: i }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error: e } = await db.from("search_job_tasks").insert(rows.slice(i, i + 500));
    if (e) throw new Error(e.message);
  }
  if (opts.savedSearchId) {
    await db.from("saved_searches").update({ last_run_at: new Date().toISOString(), last_job_id: job.id }).eq("id", opts.savedSearchId);
  }
  await db.from("audit_logs").insert({ action: "search.created", entity_type: "search_job", entity_id: job.id, details: { tasks: rows.length } });
  return job;
}

// ─── Traitement d'une étape ──────────────────────────────────────────────────
type StepResult = { done: boolean; cursor: Json | null; results: number; requests: number; cached: number; excluded: number; limit?: string };

async function sireneStep(db: Db, job: Job, task: Task, params: SearchParams): Promise<StepResult> {
  const tp = task.params as unknown as SireneTaskParams;
  const cursor = (task.cursor as { page?: number } | null) ?? {};
  const page = cursor.page ?? 1;
  const key = cacheKey("sirene", buildSireneUrl(tp, page));
  type Cached = { records: NormalizedRecord[]; totalPages: number; totalResults: number; excluded: number };

  let data: Cached | null = null;
  let cached = 0;
  let requests = 0;
  if (!params.forceRefresh) {
    const hit = await cacheGet<Cached>(db, key);
    if (hit) {
      data = hit.payload;
      cached = 1;
    }
  }
  if (!data) {
    try {
      const res = await fetchSirenePage(tp, page);
      requests = 1;
      const excluded = Object.values(res.excluded).reduce((a, b) => a + b, 0);
      data = { records: res.records, totalPages: res.totalPages, totalResults: res.totalResults, excluded };
      await cacheSet(db, key, "sirene", data, SIRENE_TTL);
      await db.rpc("record_provider_call", { p_provider: "sirene", p_ok: true });
    } catch (e) {
      // Page au-delà de ce que le service permet de parcourir : on s'arrête proprement.
      if (e instanceof ProviderError && e.kind === "bad_request" && page > 1) {
        return { done: true, cursor: { page } as Json, results: 0, requests: 1, cached: 0, excluded: 0, limit: `SIRENE · ${task.label} : le service n'a pas permis de parcourir au-delà de la page ${page - 1}.` };
      }
      throw e;
    }
  }

  const ingest = await ingestRecords(db, data.records, { jobId: job.id });
  const lastPage = Math.min(data.totalPages, SIRENE_MAX_PAGES);
  const done = page >= lastPage || data.totalPages === 0;
  let limit: string | undefined;
  if (done && data.totalPages > SIRENE_MAX_PAGES) {
    limit = `SIRENE · ${task.label} : ${data.totalResults.toLocaleString("fr-FR")} unités légales correspondent ; seules les ${(SIRENE_MAX_PAGES * 25).toLocaleString("fr-FR")} premières ont été parcourues. Affinez la zone ou les secteurs.`;
  }
  return {
    done,
    cursor: { page: page + 1, totalPages: data.totalPages, totalResults: data.totalResults } as Json,
    results: ingest.results.length,
    requests,
    cached,
    excluded: data.excluded,
    limit,
  };
}

async function osmStep(db: Db, job: Job, task: Task, params: SearchParams): Promise<StepResult> {
  const tp = task.params as unknown as OsmTaskParams;
  type Meta = { chunks: number; total: number; rawCount: number; truncated: boolean; excluded: number };
  type Cursor = { key: string; chunk: number } & Meta;
  let cursor = task.cursor as Cursor | null;
  let requests = 0;
  let cached = 0;
  let limit: string | undefined;

  if (!cursor) {
    const key = cacheKey("osm", JSON.stringify(tp));
    let meta: Meta | null = null;
    if (!params.forceRefresh) {
      const hit = await cacheGet<Meta>(db, `${key}:meta`);
      if (hit) {
        meta = hit.payload;
        cached = 1;
      }
    }
    if (!meta) {
      const res = await fetchOverpass(tp);
      requests = 1;
      await db.rpc("record_provider_call", { p_provider: "osm", p_ok: true });
      const chunks = Math.max(1, Math.ceil(res.records.length / OSM_CHUNK));
      for (let i = 0; i < chunks; i++) {
        await cacheSet(db, `${key}:${i}`, "osm", res.records.slice(i * OSM_CHUNK, (i + 1) * OSM_CHUNK), OSM_TTL);
      }
      const excluded = Object.values(res.excluded).reduce((a, b) => a + b, 0);
      meta = { chunks, total: res.records.length, rawCount: res.rawCount, truncated: res.truncated, excluded };
      await cacheSet(db, `${key}:meta`, "osm", meta, OSM_TTL);
    }
    cursor = { key, chunk: 0, ...meta };
    if (meta.truncated) {
      limit = `OpenStreetMap · ${task.label} : plus de ${meta.rawCount.toLocaleString("fr-FR")} lieux, résultats tronqués. Découpez la zone pour une couverture complète.`;
    }
  }

  const hit = await cacheGet<NormalizedRecord[]>(db, `${cursor.key}:${cursor.chunk}`);
  if (!hit) {
    // Cache expiré en cours de traitement : la tâche repart de zéro au prochain tour.
    return { done: false, cursor: null, results: 0, requests, cached, excluded: 0, limit };
  }
  const ingest = await ingestRecords(db, hit.payload, { jobId: job.id });
  const next = cursor.chunk + 1;
  return {
    done: next >= cursor.chunks,
    cursor: { ...cursor, chunk: next } as Json,
    results: ingest.results.length,
    requests,
    cached,
    excluded: cursor.chunk === 0 ? cursor.excluded : 0,
    limit,
  };
}

async function websiteStep(db: Db, task: Task, userId: string): Promise<StepResult> {
  const { companyId } = task.params as { companyId: string };
  const r = await auditCompanyWebsite(db, companyId, { userId });
  return { done: true, cursor: null, results: r.audit?.outcome === "ok" ? 1 : 0, requests: r.audit ? r.audit.pagesAnalyzed + 1 : 0, cached: 0, excluded: 0 };
}

// ─── Tour de traitement ──────────────────────────────────────────────────────
export type TickResult = { job: Job; waitMs: number | null; finished: boolean };

async function appendLimit(db: Db, job: Job, message: string) {
  if (job.limits.includes(message)) return;
  job.limits = [...job.limits, message];
  await db.from("search_jobs").update({ limits: job.limits }).eq("id", job.id);
}

async function bump(db: Db, jobId: string, provider: string, delta: Record<string, number>) {
  const clean = Object.fromEntries(Object.entries(delta).filter(([, v]) => v));
  if (Object.keys(clean).length) await db.rpc("bump_job_stats", { p_job_id: jobId, p_provider: provider, p_delta: clean as Json });
}

async function planEnrichment(db: Db, job: Job, params: SearchParams): Promise<number> {
  await bump(db, job.id, "website", { planned: 1 });
  if (!params.enrichWebsites || params.enrichLimit === 0) return 0;
  const { data, error } = await db
    .from("search_result_overview")
    .select("id, name, website_url, last_audit_at")
    .eq("job_id", job.id)
    .not("website_url", "is", null)
    .order("score", { ascending: false, nullsFirst: false })
    .limit(params.enrichLimit * 3);
  if (error) throw new Error(error.message);
  const staleBefore = Date.now() - 30 * DAY;
  const targets = (data ?? []).filter((c) => !c.last_audit_at || new Date(c.last_audit_at).getTime() < staleBefore).slice(0, params.enrichLimit);
  if (!targets.length) return 0;
  const { data: maxPos } = await db.from("search_job_tasks").select("position").eq("job_id", job.id).order("position", { ascending: false }).limit(1).maybeSingle();
  const base = (maxPos?.position ?? 0) + 1;
  const { error: e } = await db.from("search_job_tasks").insert(
    targets.map((c, i) => ({ job_id: job.id, provider: "website", label: `Site · ${c.name ?? c.website_url}`, params: { companyId: c.id, url: c.website_url } as JsonValue, position: base + i })),
  );
  if (e) throw new Error(e.message);
  return targets.length;
}

async function finalize(db: Db, job: Job): Promise<Job> {
  const { data: tasks } = await db.from("search_job_tasks").select("provider, status, last_error").eq("job_id", job.id);
  const main = (tasks ?? []).filter((t) => t.provider !== "website");
  const failed = main.filter((t) => t.status === "error");
  const byProvider = new Map<string, { n: number; err: string | null }>();
  for (const t of failed) byProvider.set(t.provider, { n: (byProvider.get(t.provider)?.n ?? 0) + 1, err: t.last_error });
  for (const [p, { n, err }] of byProvider) {
    await appendLimit(db, job, `${PROVIDER_LABEL[p] ?? p} : ${n} zone(s) n'ont pas pu être interrogées${err ? ` (${err})` : ""}. Les résultats des autres sources sont conservés.`);
  }
  const websiteErrors = (tasks ?? []).filter((t) => t.provider === "website" && t.status === "error").length;
  if (websiteErrors) await appendLimit(db, job, `Analyse des sites : ${websiteErrors} analyse(s) n'ont pas abouti.`);

  const truncated = job.limits.some((l) => /tronqués|premières ont été parcourues|au-delà de la page/.test(l));
  const status = main.length > 0 && failed.length === main.length ? "error" : failed.length > 0 || job.capped || truncated ? "partial" : "completed";
  const { data: refreshed } = await db.rpc("refresh_search_job", { p_job_id: job.id });
  const { data: updated, error } = await db
    .from("search_jobs")
    .update({
      status,
      finished_at: new Date().toISOString(),
      error_message: status === "error" ? "Toutes les sources ont échoué. Réessayez plus tard ou vérifiez l'état des intégrations." : null,
    })
    .eq("id", job.id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  void refreshed;
  await db.from("audit_logs").insert({ action: "search.finished", entity_type: "search_job", entity_id: job.id, details: { status, results: updated.results_count } });
  return updated;
}

export async function runTick(db: Db, jobId: string, userId: string, budgetMs = 18000): Promise<TickResult> {
  const started = Date.now();
  const { data: loaded, error } = await db.from("search_jobs").select("*").eq("id", jobId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!loaded) throw new ProviderError("engine", "not_found", "Recherche introuvable.");
  let job: Job = loaded;
  if (["completed", "partial", "error"].includes(job.status)) return { job, waitMs: null, finished: true };

  const params = SearchParams.parse(job.params);
  if (job.status !== "running") {
    const { data } = await db
      .from("search_jobs")
      .update({ status: "running", started_at: job.started_at ?? new Date().toISOString(), last_activity_at: new Date().toISOString() })
      .eq("id", job.id)
      .select("*")
      .single();
    if (data) job = data;
  }

  while (Date.now() - started < budgetMs) {
    // Plafond de résultats atteint : les tâches de collecte restantes sont ignorées.
    if (!job.capped && job.results_count >= job.max_results) {
      await db.from("search_job_tasks").update({ status: "skipped" }).eq("job_id", job.id).eq("status", "pending").neq("provider", "website");
      job.capped = true;
      await db.from("search_jobs").update({ capped: true }).eq("id", job.id);
      await appendLimit(db, job, `Plafond de ${job.max_results.toLocaleString("fr-FR")} résultats atteint : la collecte a été arrêtée. Augmentez le plafond ou réduisez la zone.`);
    }

    const { data: claimed, error: claimErr } = await db.rpc("claim_search_tasks", { p_job_id: job.id, p_limit: 1, p_lock_seconds: 120 });
    if (claimErr) throw new Error(claimErr.message);
    const task = claimed?.[0];

    if (!task) {
      const { data: waiting } = await db
        .from("search_job_tasks")
        .select("next_attempt_at, status, locked_until")
        .eq("job_id", job.id)
        .in("status", ["pending", "running"])
        .order("next_attempt_at", { ascending: true })
        .limit(1);
      const w = waiting?.[0];
      if (w) {
        const until = w.status === "running" ? new Date(w.locked_until ?? Date.now()).getTime() : new Date(w.next_attempt_at).getTime();
        const r = await db.rpc("refresh_search_job", { p_job_id: job.id });
        return { job: (r.data as Job | null) ?? job, waitMs: Math.max(1000, Math.min(until - Date.now(), 60000)), finished: false };
      }
      const planned = Boolean((job.provider_stats as Record<string, { planned?: number }> | null)?.website?.planned);
      if (!planned) {
        const n = await planEnrichment(db, job, params);
        const { data: fresh } = await db.from("search_jobs").select("*").eq("id", job.id).single();
        if (fresh) job = fresh;
        if (n > 0) continue;
      }
      job = await finalize(db, job);
      return { job, waitMs: null, finished: true };
    }

    try {
      const step =
        task.provider === "sirene" ? await sireneStep(db, job, task, params) : task.provider === "osm" ? await osmStep(db, job, task, params) : await websiteStep(db, task, userId);
      await db
        .from("search_job_tasks")
        .update({
          status: step.done ? "done" : "pending",
          cursor: step.cursor,
          locked_until: null,
          results_count: task.results_count + step.results,
          requests_count: task.requests_count + step.requests,
          finished_at: step.done ? new Date().toISOString() : null,
          last_error: null,
        })
        .eq("id", task.id);
      await bump(db, job.id, task.provider, { requests: step.requests, results: step.results, cached: step.cached, excluded: step.excluded });
      if (step.limit) await appendLimit(db, job, step.limit);
    } catch (e) {
      const err = describeError(e);
      if (err.code === "internal") console.error("[search] task", task.provider, e instanceof Error ? e.message : "erreur");
      const attempts = task.attempts + 1;
      const max = err.code === "http_429" ? 6 : 4;
      const retry = err.retryable && attempts < max;
      const delay = Math.max(err.retryAfterMs ?? 0, 5000 * 2 ** (attempts - 1));
      await db
        .from("search_job_tasks")
        .update({
          status: retry ? "pending" : "error",
          attempts,
          locked_until: null,
          next_attempt_at: new Date(Date.now() + (retry ? delay : 0)).toISOString(),
          last_error: err.message,
          finished_at: retry ? null : new Date().toISOString(),
        })
        .eq("id", task.id);
      await bump(db, job.id, task.provider, { errors: 1 });
      if (task.provider !== "website" && err.code !== "internal") {
        await db.rpc("record_provider_call", {
          p_provider: task.provider,
          p_ok: false,
          p_error_code: err.code,
          p_error_message: err.message,
          p_quota_reset_at: err.retryAfterMs ? new Date(Date.now() + err.retryAfterMs).toISOString() : undefined,
        });
      }
    }
    const { data: refreshed } = await db.rpc("refresh_search_job", { p_job_id: job.id });
    if (refreshed) job = refreshed as Job;
  }
  return { job, waitMs: 0, finished: false };
}

/** Relance les tâches en échec d'une recherche partielle ou en erreur. */
export async function retryFailedTasks(db: Db, jobId: string): Promise<number> {
  const { data, error } = await db
    .from("search_job_tasks")
    .update({ status: "pending", attempts: 0, next_attempt_at: new Date().toISOString(), last_error: null, finished_at: null })
    .eq("job_id", jobId)
    .eq("status", "error")
    .select("id");
  if (error) throw new Error(error.message);
  if (data?.length) {
    await db.from("search_jobs").update({ status: "running", finished_at: null, error_message: null, last_activity_at: new Date().toISOString() }).eq("id", jobId);
  }
  return data?.length ?? 0;
}

/** Arrêt volontaire : les tâches restantes sont ignorées, la recherche devient partielle. */
export async function stopJob(db: Db, jobId: string): Promise<void> {
  await db.from("search_job_tasks").update({ status: "skipped" }).eq("job_id", jobId).in("status", ["pending", "running"]);
  const { data: job } = await db.from("search_jobs").select("*").eq("id", jobId).single();
  if (job) {
    await appendLimit(db, job, "Recherche arrêtée manuellement avant la fin : résultats partiels.");
    await db.from("search_jobs").update({ status: "partial", finished_at: new Date().toISOString() }).eq("id", jobId);
    await db.rpc("refresh_search_job", { p_job_id: jobId });
  }
}
