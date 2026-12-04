import { cn } from "@/lib/cn";

/** Étiquette éditoriale de section : « 01 — Expertises ». `tone="light"` pour les sections sur fond blanc. */
export function SectionLabel({
  index,
  children,
  className,
  tone = "dark",
}: {
  index?: string;
  children: React.ReactNode;
  className?: string;
  tone?: "dark" | "light";
}) {
  const light = tone === "light";
  return (
    <p className={cn("t-label flex items-center gap-3", light ? "text-ink/70" : "text-mist", className)}>
      <span aria-hidden className={cn("inline-block size-1.5", light ? "bg-deep" : "bg-electric")} />
      {index && <span className={light ? "text-ink/65" : "text-slate"}>{index}</span>}
      {index && <span aria-hidden className={cn("h-px w-6", light ? "bg-ink/20" : "bg-line-strong")} />}
      <span>{children}</span>
    </p>
  );
}
