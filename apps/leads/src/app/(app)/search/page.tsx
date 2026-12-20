import { Bookmark, History } from "lucide-react";
import Link from "next/link";
import { SearchWorkspace } from "@/components/search/search-workspace";
import { Badge, Card, CardHeader } from "@/components/ui/misc";
import { JOB_STATUS } from "@/domain/crm/labels";
import { SearchParams } from "@/domain/search/params";
import { formatNumber, relativeTime, sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";
import { effectiveStatus } from "@/server/search/engine";

const UUID = /^[0-9a-f-]{36}$/;

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { supabase } = await requireMember();
  const q = await searchParams;
  const jobId = sp(q.job);
  const savedId = sp(q.recherche);
  const fromJob = sp(q.depuis);

  let initial: SearchParams | null = null;
  if (savedId && UUID.test(savedId)) {
    const { data } = await supabase.from("saved_searches").select("params").eq("id", savedId).maybeSingle();
    const parsed = SearchParams.safeParse(data?.params);
    if (parsed.success) initial = parsed.data;
  } else if (fromJob && UUID.test(fromJob)) {
    const { data } = await supabase.from("search_jobs").select("params").eq("id", fromJob).maybeSingle();
    const parsed = SearchParams.safeParse(data?.params);
    if (parsed.success) initial = parsed.data;
  }

  const showJob = jobId && UUID.test(jobId) ? jobId : null;
  let aside: React.ReactNode = null;
  if (!showJob) {
    const [{ data: jobs }, { data: saved }] = await Promise.all([
      supabase.from("search_jobs").select("id, name, status, results_count, created_at, last_activity_at").order("created_at", { ascending: false }).limit(6),
      supabase.from("saved_searches").select("id, name, last_run_at").order("updated_at", { ascending: false }).limit(6),
    ]);
    aside = (
      <div className="grid content-start gap-4">
        <Card>
          <CardHeader title="Recherches récentes" actions={<Link href="/research-history" className="text-xs text-primary-soft hover:underline">Tout voir</Link>} />
          {jobs?.length ? (
            <ul className="divide-y divide-line">
              {jobs.map((j) => {
                const st = JOB_STATUS[effectiveStatus(j)] ?? JOB_STATUS.pending!;
                return (
                  <li key={j.id}>
                    <Link href={`/search?job=${j.id}`} className="block px-4 py-2.5 hover:bg-hover">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px]">{j.name}</p>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </div>
                      <p className="text-xs text-subtle">
                        {formatNumber(j.results_count)} résultats · {relativeTime(j.created_at)}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-2 px-4 py-6 text-xs text-subtle">
              <History className="size-4" /> Aucune recherche pour l&apos;instant.
            </p>
          )}
        </Card>
        <Card>
          <CardHeader title="Recherches enregistrées" />
          {saved?.length ? (
            <ul className="divide-y divide-line">
              {saved.map((s) => (
                <li key={s.id}>
                  <Link href={`/search?recherche=${s.id}`} className="block px-4 py-2.5 hover:bg-hover">
                    <p className="truncate text-[13px]">{s.name}</p>
                    <p className="text-xs text-subtle">{s.last_run_at ? `Dernière exécution ${relativeTime(s.last_run_at)}` : "Jamais exécutée"}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 px-4 py-6 text-xs text-subtle">
              <Bookmark className="size-4" /> Cochez « Enregistrer » pour retrouver une recherche.
            </p>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">
      <SearchWorkspace key={showJob ?? savedId ?? fromJob ?? "new"} jobId={showJob} initial={initial} aside={aside} />
    </div>
  );
}
