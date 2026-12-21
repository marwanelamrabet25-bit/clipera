import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** En-tête de page de l'administration : titre, contexte, actions. */
export function PageHeader({ title, eyebrow, description, actions, back, className }: {
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("mb-6 lg:mb-8", className)}>
      {back && (
        <Link href={back.href} className="-ml-1 mb-3 inline-flex h-8 items-center gap-1 rounded-sm pr-2 text-[13px] text-fg-3 hover:text-fg">
          <ChevronLeft className="size-4" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
          <h1 className="display text-[26px] leading-tight text-fg lg:text-[30px]">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-sm text-fg-3">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
