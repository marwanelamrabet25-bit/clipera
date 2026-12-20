import { notFound } from "next/navigation";
import { ListDetail } from "@/components/lists/list-detail";
import { parseListQuery } from "@/domain/search/list-query";
import { requireMember } from "@/server/auth";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ListPage({ params, searchParams }: PageProps<"/lists/[id]">) {
  const { supabase } = await requireMember();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [{ data: list }, { data: stats }] = await Promise.all([
    supabase.from("prospect_lists").select("id, name, description, color").eq("id", id).maybeSingle(),
    supabase.from("list_overview").select("total, contacted, won, without_website").eq("id", id).maybeSingle(),
  ]);
  if (!list) notFound();
  const sp = await searchParams;
  const initial = parseListQuery({ sort: "saved_at", ...sp });
  return (
    <ListDetail
      list={list}
      stats={{ total: stats?.total ?? 0, contacted: stats?.contacted ?? 0, won: stats?.won ?? 0, withoutWebsite: stats?.without_website ?? 0 }}
      initial={initial}
    />
  );
}
