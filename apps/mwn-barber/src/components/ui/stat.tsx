import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Chiffre clé du tableau de bord. `tone="attention"` signale une action requise. */
export function Stat({ label, value, hint, href, tone = "neutral", className }: {
  label: string; value: ReactNode; hint?: ReactNode; href?: string; tone?: "neutral" | "attention" | "info"; className?: string;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2">
        {tone !== "neutral" && <span className={cn("size-1.5 rounded-full", tone === "attention" ? "bg-red" : "bg-blue")} aria-hidden="true" />}
        <span className="text-[13px] text-fg-2">{label}</span>
      </div>
      <div className="figure mt-2 text-[34px] leading-none text-fg">{value}</div>
      {hint && <div className="mt-2 truncate text-[13px] text-fg-3">{hint}</div>}
    </>
  );
  const cls = cn("block rounded-md border border-line bg-surface p-4 transition-colors", href && "hover:border-line-strong hover:bg-raised", className);
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
