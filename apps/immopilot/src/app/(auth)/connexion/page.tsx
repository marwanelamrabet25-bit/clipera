import type { Metadata } from "next";
import { SignIn } from "@/components/auth/forms";
export const metadata: Metadata = { title: "Connexion" };
export default async function Page({ searchParams }: { searchParams: Promise<{ suite?: string; message?: string; erreur?: string }> }) { const q = await searchParams; return <SignIn next={q.suite} message={q.message} problem={q.erreur} />; }
