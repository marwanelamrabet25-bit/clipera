import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadVisit } from "@/lib/visit";
import { VisitSheet } from "@/components/visits/sheet";
type P = { params: Promise<{ id: string }> };
export const metadata: Metadata = { title: "Visite" };
export default async function Page({ params }: P) { const v = await loadVisit((await params).id); if (!v) notFound(); return <VisitSheet v={v} />; }
