import { ListsView, type ListCard } from "@/components/lists/lists-view";
import { requireMember } from "@/server/auth";

export default async function ListsPage() {
  const { supabase } = await requireMember();
  const { data } = await supabase.from("list_overview").select("*").order("updated_at", { ascending: false });
  const lists: ListCard[] = (data ?? []).flatMap((l) =>
    l.id
      ? [
          {
            id: l.id,
            name: l.name ?? "",
            description: l.description ?? "",
            color: l.color ?? "blue",
            total: l.total ?? 0,
            contacted: l.contacted ?? 0,
            won: l.won ?? 0,
            withoutWebsite: l.without_website ?? 0,
            avgScore: l.avg_score,
            updatedAt: l.updated_at,
          },
        ]
      : [],
  );
  return <ListsView lists={lists} />;
}
