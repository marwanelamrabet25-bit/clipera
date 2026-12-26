import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadVisit } from "@/lib/visit";
import { FieldMode } from "@/components/visits/field-mode";
export const metadata: Metadata = { title: "Visite en cours" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const v = await loadVisit((await params).id); if (!v) notFound(); return <FieldMode v={v} />; }
