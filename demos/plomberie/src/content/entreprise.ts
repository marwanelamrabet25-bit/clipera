export const agence = { nom: "WEBPRO AGENCY", url: "https://www.webproagency.fr" };
export const mention = "Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY. Entreprise fictive.";

/* Les numéros viennent des plages que l’Arcep réserve aux œuvres de fiction, le domaine « .example » ne peut pas exister. */
export const entreprise = {
  nom: "Chaudeau",
  metier: "Plomberie et chauffage",
  signature: "Votre confort, en toute confiance.",
  tel: { affiche: "03 53 01 25 03", lien: "+33353012503" },
  mobile: { affiche: "06 39 98 25 03", lien: "+33639982503" },
  mail: "bonjour@chaudeau.example",
};

export const nav = [
  { label: "Accueil", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Réalisations", href: "/realisations" },
  { label: "L’entreprise", href: "/entreprise" },
  { label: "Contact", href: "/contact" },
];

export const horaires = [
  { jours: "Du lundi au vendredi", heures: "8 h – 12 h, 13 h 30 – 18 h" },
  { jours: "Samedi", heures: "8 h – 12 h, pour les urgences" },
  { jours: "Dimanche", heures: "Fermé" },
];

export const engagements = [
  { titre: "Le prix d’abord", texte: "Vous recevez un devis écrit avant le premier coup de clé. Si on découvre autre chose en route, on s’arrête et on vous en parle." },
  { titre: "On dit quand on arrive", texte: "Une heure, pas « dans la matinée ». Et si on a du retard, on vous prévient avant que vous ayez à le demander." },
  { titre: "On balaie en partant", texte: "Bâches au sol, chaussures propres, gravats emportés. Le soir, vous retrouvez votre maison." },
  { titre: "On vous montre", texte: "La pièce changée, le robinet à fermer, le réglage à ne pas toucher. Vous saurez quoi faire la prochaine fois." },
];

/** Vraies coordonnées des communes (geo.api.gouv.fr). `lien` : la commune par laquelle passe le tuyau. */
export const communes = [
  { nom: "Pierrefontaine-les-Varans", lon: 6.554, lat: 47.2153, centre: true },
  { nom: "Sancey", lon: 6.5758, lat: 47.2942, lien: "Pierrefontaine-les-Varans", cote: "d" },
  { nom: "Pays-de-Clerval", lon: 6.5021, lat: 47.3875, lien: "Sancey", cote: "g" },
  { nom: "Baume-les-Dames", lon: 6.3426, lat: 47.3492, lien: "Vercel", cote: "h" },
  { nom: "Belleherbe", lon: 6.6533, lat: 47.2659, lien: "Pierrefontaine-les-Varans", cote: "hd" },
  { nom: "Maîche", lon: 6.7915, lat: 47.2412, lien: "Belleherbe", cote: "g" },
  { nom: "Vercel", lon: 6.3777, lat: 47.1852, lien: "Pierrefontaine-les-Varans", cote: "b" },
  { nom: "Loray", lon: 6.4933, lat: 47.1572, lien: "Vennes", cote: "bg" },
  { nom: "Avoudrey", lon: 6.4334, lat: 47.1381, lien: "Loray", cote: "g" },
  { nom: "Vennes", lon: 6.5404, lat: 47.1626, lien: "Pierrefontaine-les-Varans", cote: "hg" },
  { nom: "Orchamps-Vennes", lon: 6.5122, lat: 47.109, lien: "Vennes", cote: "g" },
  { nom: "Morteau", lon: 6.5891, lat: 47.0643, lien: "Orchamps-Vennes", cote: "d" },
  { nom: "Le Russey", lon: 6.7396, lat: 47.1526, lien: "Pierrefontaine-les-Varans", cote: "hg" },
];
