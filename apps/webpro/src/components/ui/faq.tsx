import { Plus } from "lucide-react";
import type { QA } from "@/content/faq";
import { KeepWords } from "@/components/ui/typo";
import { cn } from "@/lib/cn";

/** « paie-t-il », « est-elle » : les mots à trait d’union restent entiers en fin de ligne. */
function Question({ text }: { text: string }) {
  return text.split(/(\S+-\S+)/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Accordéon accessible basé sur <details> : fonctionne sans JavaScript. */
export function Faq({ items, className }: { items: QA[]; className?: string }) {
  return (
    <div className={cn("border-t border-line-strong", className)}>
      {items.map((it) => (
        <details key={it.q} className="faq group border-b border-line-strong" name="faq">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-left md:py-6">
            <span className="text-[1.125rem] leading-snug font-semibold tracking-[-0.02em] text-balance text-paper md:text-[1.25rem]">
              <Question text={it.q} />
            </span>
            <Plus
              aria-hidden
              strokeWidth={1.75}
              className="mt-0.5 size-[1.4rem] shrink-0 text-mist transition-[rotate,color] duration-300 ease-out group-open:rotate-45 group-hover:text-electric"
            />
          </summary>
          <p className="measure-66 pr-10 pb-7 text-mist">
            <KeepWords text={it.a} />
          </p>
        </details>
      ))}
    </div>
  );
}
