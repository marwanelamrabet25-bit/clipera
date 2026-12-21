import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ suite?: string; raison?: string }> }) {
  const { suite, raison } = await searchParams;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-[360px]">
        <div className="mb-10 flex flex-col items-center">
          <Logo size={112} priority />
        </div>
        <h1 className="mb-1 text-lg font-semibold text-fg">Administration</h1>
        <p className="mb-6 text-sm text-fg-3">Connecte-toi pour gérer les rendez-vous.</p>
        {raison === "acces" && (
          <p className="mb-4 rounded-sm border border-line-strong bg-raised px-3 py-2.5 text-sm text-fg-2">Ce compte n&apos;a pas accès à l&apos;administration.</p>
        )}
        <LoginForm next={suite ?? "/admin"} />
      </div>
    </main>
  );
}
