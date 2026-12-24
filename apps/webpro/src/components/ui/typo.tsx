import type { ReactNode } from "react";

/** Groupes que la ligne ne doit jamais couper : noms à trait d'union, adresse, nom de l'agence et des offres. */
const SOLID = /(Pierrefontaine-les-Varans|votre-entreprise\.fr|sous-titres|WEBPRO (?:AGENCY|PACK|CARE))/;

/** Texte dont ces groupes restent d'un seul tenant ; le contenu ne change pas (lecteurs d'écran, copie, moteurs). */
export function KeepWords({ text }: { text: string }) {
  return text.split(SOLID).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * Groupe de mots d'un titre : reste entier tant qu'il tient sur une ligne, se coupe sinon
 * (petit écran, texte agrandi). À préférer aux espaces insécables en série, qui débordent.
 */
export function Group({ children, className = "inline-block" }: { children: ReactNode; className?: string }) {
  return <span className={className}>{children}</span>;
}

/** « Gestion des réseaux sociaux » : la ligne se coupe après le premier mot, jamais après l'article. */
export function ServiceTitle({ text }: { text: string }) {
  const at = text.indexOf(" ");
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)} <Group>{text.slice(at + 1)}</Group>
    </>
  );
}

/** Titre en deux temps (« Sujet : précision ») : la ligne se coupe d'abord après les deux-points. */
export function ColonTitle({ text }: { text: string }) {
  const at = text.indexOf(":") + 1;
  if (!at) return text;
  return (
    <>
      <Group>{text.slice(0, at)}</Group> <Group>{text.slice(at).trim()}</Group>
    </>
  );
}
