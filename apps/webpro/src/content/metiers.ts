/**
 * MÉTIERS — ce qu'un site et des réseaux sociaux doivent dire, activité par activité.
 * ──────────────────────────────────────────────────────────────────────────────────
 * Une seule source pour : le sélecteur « Vous êtes… », le plan de page (accueil, création de sites),
 * les idées de publications (réseaux sociaux) et le champ « Secteur d'activité » du formulaire de maquette.
 *
 * Règles :
 *  - Aucune entreprise réelle ni fictive : le plan s'adresse au visiteur (« Votre entreprise », « Vos photos »).
 *  - Les titres (« Électricien à Pierrefontaine ») sont des exemples de formulation, pas des clients.
 *  - Le premier métier, affiché par défaut, est situé à Pierrefontaine : c'est la commune mise en avant. Ne pas citer Valdahon.
 *  - `demo` reste à `null` tant qu'il n'existe pas de vraie démonstration en ligne. Une fois renseigné,
 *    le lien s'affiche avec la mention « Projet conceptuel » (voir docs/A-VALIDER.md).
 */

export type PostFormat = "Reel" | "Publication" | "Visuel";

export type Metier = {
  /** Identifiant court, utilisé dans l'adresse (?metier=…). */
  id: string;
  /** Libellé du sélecteur. */
  tab: string;
  /** Nom complet, pour les phrases (« pour un salon de coiffure »). */
  pour: string;
  /** Activités concernées. */
  who: string;
  /** Valeur préremplie dans « Secteur d'activité ». */
  sector: string;
  /** Ce que les clients cherchent en premier. */
  seek: string;
  /** Le plan de la page d'accueil. */
  page: {
    /** Le métier et le lieu : ce que tapent les clients dans Google. */
    title: [string, string];
    /** Coupe des lignes, si elle diffère de « métier / lieu ». */
    lines?: [string, string];
    line: string;
    primary: string;
    /** Pictogramme du bouton principal sur téléphone. */
    icon: "phone" | "calendar" | "pin" | "bag";
    secondary: string;
    photos: [string, string];
    blocks: [Block, Block, Block];
  };
  /** Exemple de description pour Google (155 caractères au plus). « {lieu} » est remplacé par la commune. */
  meta: string;
  /** Trois idées de contenus : des pistes, pas une quantité comprise dans l'offre. */
  posts: [Idea, Idea, Idea];
  /** Le déroulé d'une vidéo courte, en quatre plans. */
  reel: [string, string, string, string];
  /** Vraie démonstration en ligne (adresse et texte du lien), quand elle existe. Affichée par components/metiers/demo-link.tsx. */
  demo: { url: string; label: string } | null;
};

type Block = { t: string; d: string };
type Idea = { format: PostFormat; t: string; d: string };

export const metiers = [
  {
    id: "artisan",
    tab: "Artisan",
    pour: "un artisan du bâtiment",
    who: "Plombier, électricien, menuisier, maçon, peintre",
    sector: "Artisan du bâtiment",
    seek: "Savoir si vous faites ce type de travaux, si vous venez jusque chez eux, et comment vous joindre.",
    page: {
      title: ["Électricien", "à Pierrefontaine"],
      line: "Installation, rénovation, dépannage : maisons et locaux professionnels.",
      primary: "Appeler",
      icon: "phone",
      secondary: "Demander un devis",
      photos: ["Vos chantiers", "Avant, après"],
      blocks: [
        { t: "Vos prestations", d: "Une rubrique claire par type de travaux." },
        { t: "Votre zone", d: "Les communes où vous vous déplacez." },
        { t: "Le devis", d: "Un formulaire court, reçu dans votre boîte mail." },
      ],
    },
    meta: "Électricien {lieu} et dans les communes voisines : installation, rénovation, dépannage. Devis en ligne ou par téléphone.",
    posts: [
      { format: "Reel", t: "Avant, après", d: "Dix secondes pour montrer une salle de bains refaite." },
      { format: "Publication", t: "Le chantier de la semaine", d: "Trois photos et une phrase sur le travail réalisé." },
      { format: "Visuel", t: "Pensez à l’entretien avant l’hiver", d: "Un rappel utile, au bon moment de l’année." },
    ],
    reel: ["La pièce, telle qu’on l’a trouvée.", "Les mains, l’outil, le geste.", "Le résultat, filmé au même endroit.", "Votre numéro à l’écran."],
    demo: null,
  },
  {
    id: "commerce",
    tab: "Commerce",
    pour: "un commerce de proximité",
    who: "Fleuriste, épicerie, prêt-à-porter, librairie",
    sector: "Commerce de proximité",
    seek: "Savoir si vous avez ce qu’ils cherchent, si c’est ouvert, et s’ils peuvent réserver un article.",
    page: {
      title: ["Fleuriste", "à Montbéliard"],
      line: "Bouquets, plantes et compositions, en boutique et sur commande.",
      primary: "Commander",
      icon: "bag",
      secondary: "Nous trouver",
      photos: ["Vos créations", "La boutique"],
      blocks: [
        { t: "Les arrivages", d: "Ce qui vient d’entrer en boutique." },
        { t: "Les commandes", d: "Mariage, deuil, livraison : les bonnes questions." },
        { t: "Les horaires", d: "Ouverture, pause de midi, jours de fête." },
      ],
    },
    meta: "Fleuriste {lieu} : bouquets, plantes et compositions, en boutique ou sur commande. Horaires, livraison et réservation.",
    posts: [
      { format: "Visuel", t: "C’est arrivé ce matin", d: "Une nouveauté, une photo, un prix." },
      { format: "Reel", t: "Un bouquet en quinze secondes", d: "La table, les tiges, le ruban." },
      { format: "Publication", t: "Garder ses fleurs plus longtemps", d: "Un conseil utile vaut mieux qu’une publicité." },
    ],
    reel: ["Une table vide.", "Les tiges, une à une.", "Le bouquet, terminé.", "Votre adresse à l’écran."],
    demo: null,
  },
  {
    id: "restaurant",
    tab: "Restaurant",
    pour: "un restaurant",
    who: "Restaurant, auberge, brasserie, traiteur",
    sector: "Restaurant",
    seek: "Lire la carte, vérifier les horaires et réserver, le plus souvent depuis un téléphone.",
    page: {
      title: ["Restaurant", "à Ornans"],
      line: "Une cuisine de saison, midi et soir, en salle ou en terrasse.",
      primary: "Réserver une table",
      icon: "calendar",
      secondary: "Voir la carte",
      photos: ["Vos plats", "La salle"],
      blocks: [
        { t: "La carte", d: "Lisible sur téléphone, sans fichier à télécharger." },
        { t: "Les horaires", d: "Services du midi, du soir et jours de fermeture." },
        { t: "Venir", d: "L’adresse, l’itinéraire, le stationnement." },
      ],
    },
    meta: "Restaurant {lieu} : une cuisine de saison, midi et soir. Consultez la carte, les horaires et réservez votre table.",
    posts: [
      { format: "Reel", t: "Le dressage d’une assiette", d: "Un geste, en gros plan, sans un mot." },
      { format: "Publication", t: "La carte change", d: "Les nouveautés de la saison, plat par plat." },
      { format: "Visuel", t: "Ouvert ce jour férié", d: "L’information que l’on cherche ce jour-là." },
    ],
    reel: ["Une poêle, le bruit de la cuisson.", "Les produits, sur le plan de travail.", "L’assiette, prête à partir en salle.", "Votre numéro pour réserver."],
    demo: null,
  },
  {
    id: "cafe-bar",
    tab: "Café, bar",
    pour: "un café ou un bar",
    who: "Café, bar, salon de thé",
    sector: "Café, bar",
    seek: "Savoir si c’est ouvert, ce qui s’y passe ce week-end et comment venir.",
    page: {
      title: ["Café-bar", "à Besançon"],
      line: "Le café du matin, la terrasse, les concerts du vendredi.",
      primary: "Nous trouver",
      icon: "pin",
      secondary: "Les prochaines soirées",
      photos: ["La terrasse", "L’ambiance"],
      blocks: [
        { t: "L’agenda", d: "Concerts, matchs, jeux : la date d’abord." },
        { t: "Les horaires", d: "Y compris les jours fériés et les vacances." },
        { t: "Les groupes", d: "Une demande simple pour réserver un coin." },
      ],
    },
    meta: "Café-bar {lieu} : le café du matin, la terrasse, les concerts du vendredi. Horaires, agenda et accès.",
    posts: [
      { format: "Visuel", t: "Vendredi : concert", d: "La date, l’heure, le nom. Rien de plus." },
      { format: "Reel", t: "L’ouverture, en accéléré", d: "Les chaises, le percolateur, le premier client." },
      { format: "Publication", t: "La nouveauté de la carte", d: "Une boisson chaude, un goûter, une photo soignée." },
    ],
    reel: ["Le rideau se lève.", "Le café coule, les tasses s’alignent.", "La terrasse se remplit.", "Vos horaires à l’écran."],
    demo: null,
  },
  {
    id: "boulangerie",
    tab: "Boulangerie",
    pour: "une boulangerie",
    who: "Boulangerie, pâtisserie, chocolaterie",
    sector: "Boulangerie, pâtisserie",
    seek: "Connaître les horaires, les jours de fermeture et la façon de commander un gâteau.",
    page: {
      title: ["Boulangerie", "à Morteau"],
      line: "Pains au levain, viennoiseries et gâteaux sur commande.",
      primary: "Commander un gâteau",
      icon: "bag",
      secondary: "Les horaires",
      photos: ["Vos pains", "Le fournil"],
      blocks: [
        { t: "Les pains", d: "Ceux de tous les jours, ceux du week-end." },
        { t: "Les commandes", d: "Les parfums, les tailles, le délai à prévoir." },
        { t: "Les horaires", d: "Ouverture, fermeture, jours de fête." },
      ],
    },
    meta: "Boulangerie {lieu} : pains au levain, viennoiseries, gâteaux sur commande. Horaires d’ouverture et jours de fermeture.",
    posts: [
      { format: "Reel", t: "La première fournée", d: "Le four s’ouvre, la croûte chante." },
      { format: "Publication", t: "Le gâteau de la semaine", d: "Une photo soignée, un prix, un numéro." },
      { format: "Visuel", t: "Bûches : les commandes sont ouvertes", d: "Annoncé assez tôt pour être utile." },
    ],
    reel: ["La nuit, la lumière du fournil.", "La main farine, façonne, incise.", "Le pain sort du four.", "Vos horaires à l’écran."],
    demo: null,
  },
  {
    id: "coiffeur",
    tab: "Coiffeur",
    pour: "un salon de coiffure",
    who: "Salon de coiffure, barbier",
    sector: "Salon de coiffure",
    seek: "Voir des coupes récentes, comparer les tarifs et trouver un créneau.",
    page: {
      title: ["Coiffeur", "à Pontarlier"],
      line: "Coupe, couleur et barbe, avec ou sans rendez-vous.",
      primary: "Prendre rendez-vous",
      icon: "calendar",
      secondary: "Voir les tarifs",
      photos: ["Vos coupes", "Le salon"],
      blocks: [
        { t: "Les tarifs", d: "Affichés par prestation, sans astérisque." },
        { t: "Le rendez-vous", d: "Par téléphone ou via votre outil de réservation." },
        { t: "Le salon", d: "L’adresse, les horaires, votre façon de travailler." },
      ],
    },
    meta: "Coiffeur {lieu} : coupe, couleur et barbe, avec ou sans rendez-vous. Tarifs affichés, horaires et réservation.",
    posts: [
      { format: "Reel", t: "Une couleur, avant et après", d: "Même lumière, même cadrage : on voit la différence." },
      { format: "Publication", t: "La coupe de la semaine", d: "Trois angles, et le temps qu’elle demande." },
      { format: "Visuel", t: "Un créneau s’est libéré", d: "Publié le matin, pour le jour même." },
    ],
    reel: ["La cliente, de dos.", "Les mèches, les ciseaux, le geste précis.", "Le mouvement, face caméra.", "Votre numéro pour réserver."],
    demo: null,
  },
  {
    id: "institut",
    tab: "Institut",
    pour: "un institut de beauté",
    who: "Institut de beauté, onglerie, bien-être",
    sector: "Institut de beauté",
    seek: "Connaître les soins, leur durée et leur prix, puis réserver ou offrir un bon cadeau.",
    page: {
      title: ["Esthéticienne", "à Maîche"],
      line: "Soins du visage, épilation, manucure : une heure pour souffler.",
      primary: "Réserver un soin",
      icon: "calendar",
      secondary: "Les soins",
      photos: ["La cabine", "Les soins"],
      blocks: [
        { t: "Les soins", d: "La durée et le prix de chacun." },
        { t: "Les bons cadeaux", d: "Comment en offrir un, en deux lignes." },
        { t: "Le rendez-vous", d: "Le téléphone, les horaires, l’adresse." },
      ],
    },
    meta: "Esthéticienne {lieu} : soins du visage, épilation, manucure. Durée et prix de chaque soin, bons cadeaux, rendez-vous.",
    posts: [
      { format: "Publication", t: "Le soin du mois", d: "Ce qu’il apporte, pour qui, combien de temps." },
      { format: "Reel", t: "Une pose, du début à la fin", d: "En accéléré, dans une lumière douce." },
      { format: "Visuel", t: "Un bon cadeau de dernière minute", d: "Avant Noël, la fête des mères, un anniversaire." },
    ],
    reel: ["La serviette chaude, le silence.", "Les gestes, lents, en gros plan.", "Le résultat, en lumière naturelle.", "Votre numéro pour réserver."],
    demo: null,
  },
  {
    id: "hotel",
    tab: "Hôtel",
    pour: "un hôtel",
    who: "Hôtel, hôtel-restaurant",
    sector: "Hôtel",
    seek: "Voir de vraies photos des chambres, connaître le prix, le parking, et réserver en direct.",
    page: {
      title: ["Hôtel", "à Métabief"],
      line: "Des chambres calmes, au pied des pistes et des sentiers.",
      primary: "Vérifier les dates",
      icon: "calendar",
      secondary: "Les chambres",
      photos: ["Les chambres", "Le petit-déjeuner"],
      blocks: [
        { t: "Les chambres", d: "La surface, le couchage, l’équipement." },
        { t: "L’arrivée", d: "La gare, le parking, l’heure d’arrivée." },
        { t: "Autour", d: "Ce que l’on peut faire à pied." },
      ],
    },
    meta: "Hôtel {lieu} : des chambres calmes, au pied des pistes et des sentiers. Photos, parking et réservation en direct.",
    posts: [
      { format: "Reel", t: "Entrez dans la chambre", d: "Une porte qui s’ouvre, un seul plan." },
      { format: "Publication", t: "Une sortie à deux pas", d: "Une balade, un marché, une table à conseiller." },
      { format: "Visuel", t: "Réserver en direct", d: "Le numéro, l’email, et pourquoi c’est simple." },
    ],
    reel: ["La clé, la porte.", "La lumière, le lit, la vue.", "Le petit-déjeuner, dressé.", "Votre numéro pour réserver."],
    demo: null,
  },
  {
    id: "gite",
    tab: "Gîte",
    pour: "un gîte ou une chambre d’hôtes",
    who: "Gîte, chambre d’hôtes, meublé de tourisme",
    sector: "Gîte, chambre d’hôtes",
    seek: "Connaître les couchages, les dates libres, ce qui est fourni et ce qu’il y a à faire autour.",
    page: {
      title: ["Gîte", "dans le Haut-Doubs"],
      lines: ["Gîte dans", "le Haut-Doubs"],
      line: "Une maison au calme, entre forêts et pâturages.",
      primary: "Voir les disponibilités",
      icon: "calendar",
      secondary: "La maison",
      photos: ["La maison", "La vue"],
      blocks: [
        { t: "Le gîte", d: "Les couchages, l’équipement, les animaux." },
        { t: "Le séjour", d: "L’arrivée, les draps, le ménage : tout est dit." },
        { t: "Les alentours", d: "Randonnée, ski de fond, lacs et fromageries." },
      ],
    },
    meta: "Gîte {lieu} : une maison au calme, entre forêts et pâturages. Couchages, disponibilités et réservation en direct.",
    posts: [
      { format: "Publication", t: "La vue, ce matin", d: "Un même cadrage, au fil des saisons." },
      { format: "Reel", t: "Le tour de la maison", d: "De la boîte à clés à la terrasse." },
      { format: "Visuel", t: "Un week-end s’est libéré", d: "Les dates, le prix, le numéro." },
    ],
    reel: ["Le chemin, sous la neige ou au soleil.", "La porte, le poêle, la grande table.", "La vue, depuis la fenêtre.", "Vos dates libres à l’écran."],
    demo: null,
  },
] satisfies Metier[];

const DEFAULT_METIER = "artisan";

/** Le métier demandé, ou celui par défaut (rien de choisi, ou identifiant qui n'existe plus). */
export const metierById = (id: string | null | undefined): Metier =>
  metiers.find((m) => m.id === id) ?? metiers.find((m) => m.id === DEFAULT_METIER)!;
