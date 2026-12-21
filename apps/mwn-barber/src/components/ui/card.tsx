import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...rest }: ComponentProps<"div">) {
  return <div className={cn("min-w-0 rounded-md border border-line bg-surface", className)} {...rest} />;
}

/** En-tête de section dans une carte : libellé discret + action éventuelle. */
export function CardHeader({ title, action, count, className }: { title: string; action?: ReactNode; count?: number; className?: string }) {
  return (
    <div className={cn("flex h-12 items-center justify-between gap-3 border-b border-line px-4", className)}>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
        {title}
        {count != null && <span className="text-fg-3 tnum font-normal">{count}</span>}
      </h2>
      {action}
    </div>
  );
}

/** Bloc de paramètres : titre + description à gauche (bureau), contenu à droite. */
export function SettingsSection({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("grid gap-4 border-b border-line py-6 last:border-b-0 lg:grid-cols-[260px_1fr] lg:gap-10", className)}>
      <div>
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        {description && <p className="mt-1 text-[13px] leading-relaxed text-fg-3">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Paire libellé / valeur dans une fiche. */
export function DetailRow({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-[112px_1fr] gap-3 py-2.5 text-sm sm:grid-cols-[140px_1fr]", className)}>
      <dt className="text-fg-3">{label}</dt>
      <dd className="min-w-0 text-fg">{children}</dd>
    </div>
  );
}
