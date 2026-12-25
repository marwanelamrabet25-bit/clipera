/** Toutes les informations du salon. Tout est fictif : voir la page « À propos de cette démonstration ». */
export const salon = {
  nom: "Atelier Noir",
  signature: "Votre style, notre savoir-faire.",
  // Numéro pris dans la plage 03 53 01 xx xx, réservée aux œuvres de fiction : il n’appartient à personne.
  tel: { affiche: "03 53 01 25 02", lien: "+33353012502" },
  // « .example » est un domaine réservé : aucune boîte aux lettres ne peut exister derrière.
  mail: "bonjour@atelier-noir.example",
  adresse: ["Sous les arcades", "Un bourg du Haut-Doubs"],
} as const;

export const agence = { nom: "WEBPRO AGENCY", url: "https://www.webproagency.fr" } as const;

export const mention =
  "Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY. Entreprise fictive.";

export const nav = [
  { href: "/", label: "Accueil" },
  { href: "/le-salon", label: "Le salon" },
  { href: "/prestations", label: "Prestations" },
  { href: "/realisations", label: "Réalisations" },
  { href: "/contact", label: "Contact" },
] as const;

/** jour : 0 = dimanche, comme Date.getDay(). Heures décimales. */
export const semaine = [
  { jour: 1, nom: "Lundi", de: null, a: null },
  { jour: 2, nom: "Mardi", de: 9, a: 19 },
  { jour: 3, nom: "Mercredi", de: 9, a: 19 },
  { jour: 4, nom: "Jeudi", de: 9, a: 20 },
  { jour: 5, nom: "Vendredi", de: 9, a: 19 },
  { jour: 6, nom: "Samedi", de: 8.5, a: 16 },
  { jour: 0, nom: "Dimanche", de: null, a: null },
] as const;

export const heure = (h: number) => `${Math.floor(h)} h${h % 1 ? ` ${Math.round((h % 1) * 60)}` : ""}`;
