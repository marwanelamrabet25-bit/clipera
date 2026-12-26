import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { NewEstimation } from "@/components/mandates/estimations";
export const metadata: Metadata = { title: "Nouvelle estimation" };
export default async function Page({ searchParams }: { searchParams: Promise<{ bien?: string }> }) { const { caps } = await getSession(); if (!caps.metier) redirect("/estimations"); const { bien } = await searchParams; return <NewEstimation bien={bien && /^[0-9a-f-]{36}$/i.test(bien) ? bien : null} />; }
