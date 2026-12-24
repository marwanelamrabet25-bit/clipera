import { cn } from "@/lib/cn";

/** Une vraie suite d'étapes : les numéros disent l'ordre, ils ne décorent pas. */
export function Steps({
  items,
  as: H = "h3",
  large,
  className,
}: {
  items: { t: string; d: string }[];
  as?: "h2" | "h3";
  large?: boolean;
  className?: string;
}) {
  return (
    <ol className={cn("border-t border-line-strong", className)}>
      {items.map((s, i) => (
        <li
          key={s.t}
          className={cn(
            "grid border-b border-line-strong",
            large ? "grid-cols-[2.5rem_1fr] py-6 md:grid-cols-[4rem_1fr] md:py-7" : "grid-cols-[2.25rem_1fr] py-5",
          )}
        >
          <span className={cn("font-bold text-electric tabular-nums", large ? "text-[1.5rem] leading-tight" : "leading-snug")}>
            {i + 1}
          </span>
          <div>
            <H
              className={cn(
                "text-paper",
                large ? "text-[1.35rem] leading-tight font-bold tracking-[-0.03em]" : "leading-snug font-semibold tracking-[-0.015em]",
              )}
            >
              {s.t}
            </H>
            <p className={cn("measure-54 text-mist", large ? "mt-2" : "mt-1 text-[0.95rem] leading-relaxed")}>{s.d}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
