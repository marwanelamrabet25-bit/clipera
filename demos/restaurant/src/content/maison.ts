/** Toutes les informations de la maison. Tout est fictif : voir la page « À propos de cette démonstration ». */
export const maison = {
  nom: "Maison Éléane",
  signature: "Une cuisine de saison, le plaisir de se retrouver.",
  // Numéro pris dans la plage 03 53 01 xx xx, réservée aux œuvres de fiction : il n’appartient à personne.
  tel: { affiche: "03 53 01 25 01", lien: "+33353012501" },
  // « .example » est un domaine réservé : aucune boîte aux lettres ne peut exister derrière.
  mail: "bonjour@maison-eleane.example",
  adresse: ["Place du Tilleul", "Un village du Haut-Doubs"],
} as const;

export const agence = { nom: "WEBPRO AGENCY", url: "https://www.webproagency.fr" } as const;

export const mention =
  "Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY. Entreprise fictive.";

export const nav = [
  { href: "/", label: "Accueil" },
  { href: "/le-restaurant", label: "Le restaurant" },
  { href: "/la-carte", label: "La carte" },
  { href: "/galerie", label: "Galerie" },
  { href: "/contact", label: "Contact" },
] as const;

/** 0 = dimanche, comme Date.getDay(). */
export const horaires = [
  { jours: [1, 2], label: "Lundi et mardi", midi: null, soir: null },
  { jours: [3, 4], label: "Mercredi et jeudi", midi: "12 h – 13 h 45", soir: "19 h – 21 h" },
  { jours: [5, 6], label: "Vendredi et samedi", midi: "12 h – 13 h 45", soir: "19 h – 21 h 30" },
  { jours: [0], label: "Dimanche", midi: "12 h – 14 h", soir: null },
] as const;
