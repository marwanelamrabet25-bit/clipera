import type { Metadata } from "next";
import { listConversations, loadConversation } from "@/lib/actions/ai";
import { AssistantView } from "@/components/assistant/view";
export const metadata: Metadata = { title: "IMMOPILOT AI" };
export default async function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams; const [list, msgs] = await Promise.all([listConversations(), c ? loadConversation(c) : []]); const cur = list.some((x) => x.id === c) ? c! : null;
  return <AssistantView list={list} initial={cur ? msgs : []} current={cur} />;
}
