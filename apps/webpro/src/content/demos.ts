/**
 * DÉMONSTRATIONS — trois sites complets, en ligne, pour des entreprises fictives.
 * ───────────────────────────────────────────────────────────────────────────────
 * Une seule source pour : la rangée de captures (accueil, création de sites), le lien sous le plan de page
 * (src/content/metiers.ts → `demo`) et le contrôle des adresses (scripts/qa.mjs).
 *
 * Règles :
 *  - Toujours dire qu'il s'agit de démonstrations et d'entreprises fictives : jamais « nos clients » ni « nos réalisations ».
 *  - Le code des sites est dans demos/ ; leurs captures, dans src/assets/demos/ (refaites par scripts/demos.cjs).
 *  - Changer d'adresse (nom de domaine définitif) : modifier `url` ici, rien d'autre.
 */

export type Demo = {
  nom: string;
  secteur: string;
  /** Ce qu'il y a de particulier à essayer sur ce site. */
  essayer: string;
  url: string;
};

export const demos = {
  chaudeau: {
    nom: "Chaudeau",
    secteur: "Plomberie et chauffage",
    essayer: "À essayer : la maison où l’on montre d’où vient le problème.",
    url: "https://demo-chaudeau.vercel.app",
  },
  maisonEleane: {
    nom: "Maison Éléane",
    secteur: "Restaurant",
    essayer: "À essayer : le marché, mois par mois.",
    url: "https://demo-maison-eleane.vercel.app",
  },
  atelierNoir: {
    nom: "Atelier Noir",
    secteur: "Salon de coiffure",
    essayer: "À essayer : les prix selon la longueur.",
    url: "https://demo-atelier-noir.vercel.app",
  },
} satisfies Record<string, Demo>;

/** Mention obligatoire, au pluriel, partout où les trois démonstrations sont montrées. */
export const demosMention =
  "Projets conceptuels — Maquettes de démonstration réalisées par WEBPRO AGENCY. Entreprises fictives.";
