import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Encadré d'honnêteté : ce que nous ne promettons pas. */
export function HonestNote({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <aside className={cn("bg-night p-6 md:p-8", className)}>
      <p className="font-semibold text-paper">{title}</p>
      <div className="mt-2 measure-62 text-mist">{children}</div>
    </aside>
  );
}
