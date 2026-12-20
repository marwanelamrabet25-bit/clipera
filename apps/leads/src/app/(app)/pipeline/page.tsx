import { PipelineBoard, type PipelineCard } from "@/components/pipeline/pipeline-board";
import { parseListQuery } from "@/domain/search/list-query";
import { sp } from "@/lib/utils";
import { requireMember } from "@/server/auth";

const MAX = 1500;

export default async function PipelinePage({ searchParams }: PageProps<"/pipeline">) {
  const { supabase } = await requireMember();
  const params = await searchParams;
  const view = sp(params.vue_pipeline) === "tableau" ? "tableau" : "kanban";
  const [{ data: statuses }, { data: rows }] = await Promise.all([
    supabase.from("prospect_statuses").select("id, label, color, kind").order("position"),
    view === "kanban"
      ? supabase
          .from("company_overview")
          .select("id, name, city, category_label, score, website_status, prospect_id, status_id, priority, is_favorite, do_not_contact, last_contact_at, next_follow_up_at")
          .not("prospect_id", "is", null)
          .order("saved_at", { ascending: false })
          .limit(MAX)
      : Promise.resolve({ data: [] as never[] }),
  ]);
  const cards: PipelineCard[] = (rows ?? []).flatMap((r) =>
    r.id && r.prospect_id
      ? [
          {
            companyId: r.id,
            prospectId: r.prospect_id,
            name: r.name ?? "—",
            city: r.city,
            category: r.category_label,
            score: r.score,
            websiteStatus: r.website_status,
            statusId: r.status_id,
            priority: r.priority ?? 0,
            isFavorite: Boolean(r.is_favorite),
            doNotContact: Boolean(r.do_not_contact),
            lastContactAt: r.last_contact_at,
            nextFollowUpAt: r.next_follow_up_at,
          },
        ]
      : [],
  );
  return <PipelineBoard statuses={statuses ?? []} cards={cards} truncated={cards.length >= MAX} tableQuery={parseListQuery({ sort: "last_contact_at", ...params })} view={view} />;
}
