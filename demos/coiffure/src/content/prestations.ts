/** Prestations et tarifs de démonstration. prix : cheveux courts, mi-longs, longs. duree en minutes. */
export type Prestation = {
  id: string;
  nom: string;
  accroche: string;
  detail: string;
  compris: string;
  prix: [number, number, number];
  duree: [number, number, number];
  unique?: boolean;
};

export const prestations: Prestation[] = [
  {
    id: "coupe-femme",
    nom: "Coupe femme",
    accroche: "Du carré net au long dégradé",
    detail: "On regarde d’abord comment vos cheveux tombent quand personne ne s’en occupe. C’est de là que part la coupe, pour qu’elle tienne aussi chez vous.",
    compris: "Shampoing, coupe et coiffage",
    prix: [34, 38, 44],
    duree: [45, 50, 60],
  },
  {
    id: "coupe-homme",
    nom: "Coupe homme",
    accroche: "Ciseaux, tondeuse, ou les deux",
    detail: "Un contour propre, un dessus qui se coiffe en trente secondes. Dites-nous juste tous les combien vous comptez revenir.",
    compris: "Shampoing, coupe et finitions à la nuque",
    prix: [23, 23, 27],
    duree: [30, 30, 40],
  },
  {
    id: "brushing",
    nom: "Brushing",
    accroche: "Lisse, souple ou bouclé",
    detail: "Pour un mariage, un entretien ou un mardi. On travaille à température douce, et on vous montre le geste si vous voulez le refaire.",
    compris: "Shampoing et protection thermique",
    prix: [22, 26, 32],
    duree: [30, 40, 50],
  },
  {
    id: "coloration",
    nom: "Coloration",
    accroche: "Racines, ton sur ton, changement complet",
    detail: "On choisit la nuance à la lumière du jour, près de la vitrine. Pas sous les néons. Test d’allergie proposé 48 heures avant.",
    compris: "Diagnostic, pose, shampoing et séchage",
    prix: [45, 54, 64],
    duree: [80, 95, 110],
  },
  {
    id: "balayage",
    nom: "Balayage",
    accroche: "Des reflets qui repoussent bien",
    detail: "Posé à main levée, mèche par mèche. Le but : qu’on dise que vous avez bonne mine, pas que vous sortez de chez le coiffeur.",
    compris: "Diagnostic, balayage, patine, shampoing et séchage",
    prix: [75, 89, 109],
    duree: [130, 150, 180],
  },
  {
    id: "soin",
    nom: "Soin capillaire",
    accroche: "Hydrater, réparer, apaiser",
    detail: "Un masque choisi selon vos longueurs, posé au bac avec un vrai massage. Dix minutes où personne ne vous demande rien.",
    compris: "Shampoing, masque et massage",
    prix: [15, 18, 22],
    duree: [20, 20, 25],
  },
];

export const longueurs = [
  { id: "court", nom: "Courts", aide: "au-dessus du menton" },
  { id: "mi-long", nom: "Mi-longs", aide: "jusqu’aux épaules" },
  { id: "long", nom: "Longs", aide: "sous les épaules" },
] as const;

export const petits = [
  { nom: "Coupe enfant, jusqu’à 11 ans", prix: "17 €" },
  { nom: "Barbe, seule ou avec la coupe", prix: "12 €" },
  { nom: "Frange entre deux coupes", prix: "8 €" },
  { nom: "Chignon", prix: "dès 55 €" },
];

export const duree = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`);
