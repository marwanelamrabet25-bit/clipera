/** Avis de vrais clients, ajoutés seulement avec leur accord écrit. Vide : rien ne s'affiche sur le site.
    Exemple : { texte: "…", prenomNom: "…", metier: "…", ville: "…", accordLe: "2027-03-01", source: "email du 1er mars 2027" } */
export type Avis = { texte: string; prenomNom: string; metier: string; ville: string; /** Date de l'accord écrit. */ accordLe: string; /** Où retrouver l'original. */ source: string };
export const AVIS: Avis[] = [];
