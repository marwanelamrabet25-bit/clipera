import type { accueil } from "./accueil";
import { typo } from "./typo.ts";

/** Les sections de l'accueil dont l'ordre peut changer. Le premier écran et l'appel final restent à leur place. */
export type Section = "probleme" | "changement" | "vente" | "demonstration" | "journee" | "tarifs" | "confiance" | "avis" | "faq";
export const ORDRE: Section[] = ["probleme", "changement", "vente", "demonstration", "journee", "tarifs", "confiance", "avis", "faq"];
type Hero = typeof accueil.hero;
/** Ce qu'une version peut changer. Tout ce qui n'est pas précisé reste celui de la version de référence. */
export type Variante = {
  id: string; // lettres minuscules, chiffres et tirets
  hero?: Partial<Pick<Hero, "categorie" | "titre" | "texte" | "bouton" | "second">>;
  /** Écran montré en premier dans la démonstration. */
  demonstration?: string;
  ordre?: Section[];
};
export type Experience = { id: string; active: boolean; /** Date de démarrage, AAAA-MM-JJ. */ debut: string | null; variantes: [Variante, ...Variante[]] };

/** Le test en cours. Un seul à la fois, et une seule différence par test : sinon on ne sait pas ce qui a joué.
 *  La première version est la référence. Mode d'emploi : docs/MESURE.md. */
export const EXPERIENCE: Experience = typo({
  id: "accueil-1",
  active: false,
  debut: null,
  variantes: [{ id: "reference" }],
});
