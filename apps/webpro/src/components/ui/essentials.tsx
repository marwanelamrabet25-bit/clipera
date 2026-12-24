import type { ReactNode } from "react";

/** « L'essentiel » d'une prestation, dès l'en-tête : prix, étape suivante, ce qui n'est pas compris. */
export function Essentials({ items }: { items: { t: string; d: ReactNode }[] }) {
  return (
    <dl className="border-t border-line-strong">
      {items.map((it) => (
        <div key={it.t} className="border-b border-line-strong py-4">
          <dt className="text-sm text-mist">{it.t}</dt>
          <dd className="mt-1 leading-snug font-semibold text-paper">{it.d}</dd>
        </div>
      ))}
    </dl>
  );
}
