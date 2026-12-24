import { createElement, Fragment, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Part =
  | string
  | {
      text: string;
      className?: string;
      /** Décor ancré sous ce groupe de mots (groupe insécable). */
      decoration?: ReactNode;
      /** Retour à la ligne choisi après ce groupe ; la classe permet de le réserver à certains écrans ("" = partout). */
      br?: string;
      /** Groupe gardé entier tant qu'il tient sur une ligne (voir titleGroups). */
      group?: boolean;
      /**
       * Aucune espace après ce groupe : il se poursuit dans le suivant (« Pierrefontaine- » + « les-Varans »).
       * La ligne peut se couper entre les deux ; pas de `br` ici, car il compterait comme une espace dans le nom lu par les moteurs.
       */
      tight?: boolean;
    };

type WordsProps = {
  as?: "h1" | "h2";
  parts: Part[];
  className?: string;
  /** Délai de départ en ms. */
  delay?: number;
  id?: string;
  /** Contenu placé en tête du titre, avant les mots animés (ex. surtitre intégré au H1). */
  before?: ReactNode;
};

/**
 * Titre principal, révélé mot à mot derrière un masque dès l'affichage de la page (sans attendre le JavaScript).
 * Le texte reste un texte normal pour les lecteurs d'écran et les moteurs de recherche.
 */
export function Words({ as = "h1", parts, className, delay = 0, id, before }: WordsProps) {
  let i = 0;
  const children = parts.map((part, pi) => {
    const text = typeof part === "string" ? part : part.text;
    const cls = typeof part === "string" ? undefined : part.className;
    const decoration = typeof part === "string" ? null : part.decoration;
    const tight = typeof part !== "string" && part.tight;
    const group = typeof part !== "string" && part.group;
    const br = typeof part === "string" || part.br === undefined ? null : <br className={part.br || undefined} />;
    const words = text.split(/[ \t\n]+/).filter(Boolean);
    const lastPart = pi === parts.length - 1;
    const spans = words.map((w, wi) => {
      const idx = i++;
      const isLast = wi === words.length - 1;
      return (
        <Fragment key={wi}>
          <span className={cn("rw", cls)}>
            <span style={{ "--i": idx } as CSSProperties}>{w}</span>
          </span>
          {isLast && (lastPart || decoration || group || tight) ? null : " "}
        </Fragment>
      );
    });
    if (decoration) {
      return (
        <Fragment key={pi}>
          <span className="relative inline-block whitespace-nowrap">
            {spans}
            {decoration}
          </span>
          {lastPart ? null : " "}
          {br}
        </Fragment>
      );
    }
    return (
      <Fragment key={pi}>
        {group ? <span className="inline-block">{spans}</span> : spans}
        {group && !lastPart ? " " : null}
        {tight ? <wbr /> : br}
      </Fragment>
    );
  });
  return createElement(
    as,
    {
      className,
      id,
      "data-words": "",
      style: { "--base": `${delay}ms` } as CSSProperties,
    },
    before,
    // Espace après le surtitre : le texte du titre reste « Surtitre Titre » (et non « SurtitreTitre ») pour les moteurs.
    before ? " " : null,
    children,
  );
}
