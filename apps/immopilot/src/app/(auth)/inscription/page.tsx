import type { Metadata } from "next";
import { SignUp } from "@/components/auth/forms";
export const metadata: Metadata = { title: "Créer un compte" };
export default async function Page({ searchParams }: { searchParams: Promise<{ suite?: string; email?: string }> }) { const q = await searchParams; return <SignUp next={q.suite} email={q.email} />; }
