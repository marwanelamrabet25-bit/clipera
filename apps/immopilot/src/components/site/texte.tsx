import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { nb } from "@/content/typo";
import { Cadre } from "./cadre";
export type SectionTexte = { id: string; titre: string; corps: ReactNode };
/** Applique les espaces insécables du français à tout le texte d'un contenu, sans toucher à sa structure. */
export function insecables(n: ReactNode): ReactNode {
  if (typeof n === "string") return nb(n);
  if (Array.isArray(n)) return Children.map(n, insecables);
  if (isValidElement<{ children?: ReactNode }>(n) && n.props.children !== undefined) return cloneElement(n, undefined, ...(Children.map(n.props.children, insecables) ?? []));
  return n;
}
export const jourLong = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
/** Tableau lisible sur téléphone : chaque ligne y devient un petit bloc, avec le nom de la colonne devant la valeur. */
export function Tableau({ entetes, lignes }: { entetes: string[]; lignes: ReactNode[][] }) {
  return <div className="tableau"><table><thead><tr>{entetes.map((e) => <th key={e} scope="col">{nb(e)}</th>)}</tr></thead><tbody>{lignes.map((l, i) => <tr key={i}>{l.map((c, j) => (j === 0 ? <th key={j} scope="row">{insecables(c)}</th> : <td key={j} data-l={entetes[j]}>{insecables(c)}</td>))}</tr>)}</tbody></table></div>;
}
/** Sommaire fixe à gauche sur grand écran, replié en tête sur téléphone. */
function Sommaire({ sections }: { sections: SectionTexte[] }) {
  const liste = <ul className="grid gap-0.5">{sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="block rounded-md py-1.5 text-[0.9375rem] leading-6 text-ink-2 transition-colors hover:text-brand-ink">{nb(s.titre)}</a></li>)}</ul>;
  return <><details className="group mb-10 border-y border-line-2 lg:hidden"><summary className="flex h-14 list-none items-center justify-between text-corps font-medium text-navy [&::-webkit-details-marker]:hidden">Sommaire<span aria-hidden className="text-muted transition-transform group-open:rotate-45">+</span></summary><div className="pb-4">{liste}</div></details><nav aria-label="Sommaire" className="hidden lg:sticky lg:top-28 lg:col-span-4 lg:block lg:max-h-[calc(100dvh-9rem)] lg:self-start lg:overflow-y-auto lg:pr-6"><p className="mb-2 text-[0.9375rem] font-medium text-navy">Sommaire</p>{liste}</nav></>;
}
export function PageTexte({ surtitre, titre, intro, sections, apres }: { surtitre?: ReactNode; titre: string; intro?: ReactNode; sections: SectionTexte[]; apres?: ReactNode }) {
  return (
    <div className="bg-white pb-20 pt-10 sm:pt-14 lg:pb-28 lg:pt-18">
      <Cadre>
        <header className="max-w-[50rem]">{surtitre && <div className="mb-4 text-[0.9375rem] leading-6 text-muted">{surtitre}</div>}<h1 className="text-h2 font-semibold text-navy">{nb(titre)}</h1>{intro && <div className="mt-5 text-chapo text-ink-2">{insecables(intro)}</div>}</header>
        <div className="mt-10 grid grid-cols-1 gap-x-12 lg:mt-14 lg:grid-cols-12"><Sommaire sections={sections} /><div className="lg:col-span-8"><div className="texte">{sections.map((s) => <section key={s.id} aria-labelledby={s.id}><h2 id={s.id} className="scroll-mt-24">{nb(s.titre)}</h2>{insecables(s.corps)}</section>)}</div>{apres}</div></div>
      </Cadre>
    </div>
  );
}
