/** Carte de démonstration : plats et prix fictifs. `v` signale un plat sans viande ni poisson. */
export type Plat = { nom: string; detail: string; prix: number; v?: boolean };
export type Rubrique = { id: string; titre: string; mot: string; plats: Plat[] };

export const carte: Rubrique[] = [
  {
    id: "entrees",
    titre: "Entrées",
    mot: "À partager si vous n’arrivez pas à choisir.",
    plats: [
      { nom: "Saint-Jacques et saucisse de Morteau", detail: "Noix juste saisies, rondelles de Morteau grillées, beurre aux herbes", prix: 14 },
      { nom: "Œuf parfait, crème de comté", detail: "Comté bien affiné, noisettes, pain de campagne grillé", prix: 9, v: true },
      { nom: "Truite fumée, crème au raifort", detail: "Petits légumes au vinaigre, pain de seigle", prix: 11 },
      { nom: "Le velouté de la semaine", detail: "Les légumes du marché, huile de noix, croûtons dorés au beurre", prix: 8, v: true },
    ],
  },
  {
    id: "plats",
    titre: "Plats",
    mot: "Tous servis avec du pain, et du rab de légumes si vous demandez.",
    plats: [
      { nom: "Poisson à la peau croustillante", detail: "Légumes du moment, pommes de terre rôties, crème de haricots blancs, huile d’herbes", prix: 21 },
      { nom: "Joue de bœuf confite", detail: "Cuite longtemps au vin rouge, chou fondant, jus réduit, zestes d’orange", prix: 20 },
      { nom: "Canette rôtie, sauce cassis", detail: "Purée de carotte au beurre, petits fruits, jus brillant", prix: 22 },
      { nom: "Poitrine de cochon croustillante", detail: "Petit épeautre, jeunes pousses, jus corsé", prix: 18 },
      { nom: "Gnocchis poêlés à la courge", detail: "Courge rôtie, beurre noisette, jeunes pousses", prix: 16, v: true },
    ],
  },
  {
    id: "desserts",
    titre: "Fromages et desserts",
    mot: "On vous laisse souffler avant de prendre la commande.",
    plats: [
      { nom: "Fromages d’ici", detail: "Comté, morbier, bleu de Gex, confiture de saison", prix: 8, v: true },
      { nom: "Meringue et fruits rouges", detail: "Crème légère caramélisée, sorbet aux fruits rouges", prix: 8.5, v: true },
      { nom: "Poire au miel de sapin", detail: "Crumble au sarrasin, glace au yaourt", prix: 8, v: true },
      { nom: "Mousse au chocolat au saladier", detail: "Posée sur la table, chacun se sert", prix: 7, v: true },
    ],
  },
];

export const formules = [
  { nom: "Le midi, en semaine", prix: "19 €", detail: "Entrée et plat, ou plat et dessert. 23 € avec les trois.", note: "Du mercredi au vendredi" },
  { nom: "Le menu Éléane", prix: "34 €", detail: "Entrée, plat, fromage ou dessert, choisis par la cuisine selon le marché.", note: "Midi et soir" },
  { nom: "Le menu des petits", prix: "11 €", detail: "Le plat du jour en plus petit, un sirop, une boule de glace.", note: "Jusqu’à 10 ans" },
];

export const boissons = [
  { nom: "Verre de vin du Jura", prix: "5,50 €" },
  { nom: "Carafe de la maison, 50 cl", prix: "11 €" },
  { nom: "Jus de pomme fermier", prix: "3,50 €" },
  { nom: "Limonade", prix: "3,50 €" },
  { nom: "Café", prix: "1,90 €" },
  { nom: "Infusion de montagne", prix: "3 €" },
];

export const euros = (n: number) => (Number.isInteger(n) ? `${n} €` : `${n.toFixed(2).replace(".", ",")} €`);
