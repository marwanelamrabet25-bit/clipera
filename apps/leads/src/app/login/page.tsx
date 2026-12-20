import type { Metadata } from "next";
import { APP_VERSION } from "@/lib/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const erreur = typeof sp.erreur === "string" ? sp.erreur : undefined;
  const suite = typeof sp.suite === "string" && sp.suite.startsWith("/") && !sp.suite.startsWith("//") ? sp.suite : "/dashboard";
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-[360px]">
        <div className="mb-8 flex items-center gap-2.5">
          <Logo />
          <div>
            <p className="text-sm font-semibold tracking-wide text-fg">WEB LEADS</p>
            <p className="text-[11px] text-subtle">Intelligence · v{APP_VERSION}</p>
          </div>
        </div>
        <h1 className="text-lg font-semibold text-fg">Connexion</h1>
        <p className="mb-6 mt-1 text-[13px] text-muted">Espace privé. Accès réservé aux comptes autorisés.</p>
        <LoginForm next={suite} accessDenied={erreur === "acces"} linkError={erreur === "lien"} />
      </div>
    </main>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#131824" stroke="rgb(148 163 184 / 0.18)" />
      <path d="M7 10l4 12 5-9 5 9 4-12" fill="none" stroke="#3b82f6" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
