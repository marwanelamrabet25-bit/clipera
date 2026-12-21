import Link from "next/link";
import type { ReactNode } from "react";
import { Logo, BrandStripe } from "@/components/brand/logo";

/** Gabarit sobre des pages publiques (suivi, confirmation, informations). */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh">
      <div className="mx-auto max-w-lg px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-12 sm:pt-14">
        <Link href="/reserver" className="mb-8 flex flex-col items-center" aria-label="MWN BARBER — réserver">
          <Logo height={30} />
          <BrandStripe className="mt-3" />
        </Link>
        {children}
      </div>
    </main>
  );
}

export function PublicCard({ children }: { children: ReactNode }) {
  return <div className="rounded-md border border-line bg-surface p-6 sm:p-7">{children}</div>;
}
