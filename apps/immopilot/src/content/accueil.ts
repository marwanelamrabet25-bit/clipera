import { ECONOMIE, FORMULES, prix } from "./offre";
import { typo } from "./typo";

/** Tous les textes de la page d'accueil. Les intentions de chaque section sont expliquées dans docs/STRATEGIE_COMMERCIALE.md. */
export const NAV = [{ href: "/#logiciel", label: "Le logiciel" }, { href: "/#fonctionnalites", label: "Fonctionnalités" }, { href: "/#tarifs", label: "Tarifs" }, { href: "/#faq", label: "FAQ" }];

/** Ce que montrent les moteurs de recherche pour la page d'accueil. */
export const SEO = { titre: "Logiciel immobilier pour agents et petites agences | PILOT IMMO", description: typo(`Clients, biens, mandats, agenda, visites et ventes reliés dans un seul logiciel. ${prix(FORMULES.mensuel.centimes)} par mois ou ${prix(FORMULES.annuel.centimes)} par an pour toute l’agence. 30 jours gratuits.`) };

export const accueil = typo({
  hero: {
    categorie: "Logiciel immobilier pour agents, négociateurs et petites agences",
    titre: ["Du premier appel à la signature,", "gardez le fil de chaque dossier."],
    texte: "PILOT IMMO relie vos clients, vos biens, vos mandats et vos visites dans un seul espace. Vous ouvrez un dossier : ce qui s’est dit est là, ce qu’il reste à faire aussi.",
    bouton: "Commencer mes 30 jours gratuits", second: "Découvrir le logiciel",
    micro: ["30 jours gratuits", "Aucun prélèvement aujourd’hui", "Résiliation en ligne"],
    legende: "Captures du logiciel. L’agence, les personnes et les adresses sont fictives.",
    alt: "Tableau de bord de PILOT IMMO : les trois rendez-vous du jour, les tâches prioritaires et les dossiers à surveiller.",
  },
  probleme: {
    titre: "Vous l’avez noté. Reste à savoir où.",
    texte: "Un acquéreur rappelle. Un vendeur veut des nouvelles. Le notaire attend une pièce. Vous avez les réponses, mais pas au même endroit.",
    lignes: [
      { question: "Il cherchait trois ou quatre chambres ?", lieu: "Un carnet, à la page de mardi" },
      { question: "Elle attend mon retour depuis quand ?", lieu: "Votre mémoire" },
      { question: "Qu’ont-ils pensé de la cuisine ?", lieu: "Un SMS, entre deux visites" },
      { question: "Le mandat se termine quel jour ?", lieu: "Un classeur, à l’agence" },
      { question: "Le diagnostic, on l’a reçu ?", lieu: "Une pièce jointe" },
      { question: "Qui devait rappeler le vendeur ?", lieu: "L’agenda d’un collègue" },
    ],
    passage: "Rien n’est perdu. Mais il faut chercher à chaque appel, et c’est comme ça qu’une relance s’oublie.",
  },
  changement: {
    titre: "La réponse est dans le dossier.",
    texte: "Dans PILOT IMMO, un client est relié à sa recherche, à ses visites et à ses offres. Un bien, à son propriétaire, à son mandat et à ses documents. Vous entrez par n’importe quel bout, vous retrouvez le reste.",
    retrouver: { titre: "Retrouver", texte: "Un nom, une rue, un numéro de mandat : une seule recherche parcourt vos clients, vos biens, vos visites et vos documents.", exemples: [
      { id: "recherche-nom", type: "Un nom", saisie: "Belkhodja", alt: "Recherche « belkhodja » : la fiche de Yanis Belkhodja, ses deux visites et la tâche à faire pour lui." },
      { id: "recherche-rue", type: "Une rue", saisie: "Chemin des Églogues", alt: "Recherche « chemin des églogues » : la maison, son mandat et ses deux visites." },
      { id: "recherche-mandat", type: "Un numéro de mandat", saisie: "219", alt: "Recherche « 219 » : le mandat n° 219 de Hélène Carminati, à Ornans." },
    ] },
    organiser: { titre: "Organiser", texte: "Visites, estimations, appels et relances tiennent dans le même agenda. Si deux rendez-vous se chevauchent, vous le voyez avant d’enregistrer.", alt: "Agenda de la semaine, avec les tâches du jour au-dessus des rendez-vous.", altAvis: "Message affiché avant l’enregistrement : ce créneau chevauche le rendez-vous avec Hélène Carminati, de 10 h à 10 h 45." },
    suivre: { titre: "Suivre", texte: "Chaque vente affiche son étape et sa prochaine action. Celle qui n’en a pas remonte sur votre tableau de bord.", alt: "Points à surveiller : un compte rendu à faire, un mandat bientôt à échéance, un dossier sans prochaine action." },
  },
  vente: {
    titre: "Suivez une vente, de l’appel à l’acte.",
    texte: "Les noms sont inventés, les écrans sont ceux du logiciel.",
    etapes: [
      { moment: "Premier appel", ecran: "Clients", titre: "Chaque contact mérite un dossier clair", texte: "Yanis Belkhodja cherche une maison avec garage, trois chambres, moins de 265 000 €. Vous notez sa recherche une fois. Quand il rappelle, ses critères, ses visites et votre dernier échange sont devant vous.", detail: "Dès qu’un bien correspond, PILOT IMMO le signale et montre pourquoi.", nom: "recherche-acheteur", alt: "Critères de recherche de Yanis Belkhodja et trois biens correspondants, avec le détail des critères remplis." },
      { moment: "Entrée du bien", ecran: "Biens", titre: "Toutes les informations d’un bien, réunies", texte: "Prix, surfaces, DPE, chauffage, photos, propriétaire : une seule fiche, la même pour toute l’équipe. Au téléphone avec un acquéreur, vous répondez sans dire « je vous rappelle ».", detail: "La fiche s’imprime pour une visite ou pour la vitrine.", nom: "bien", alt: "Fiche d’une maison en pierre : photos, type, surfaces, chambres, chauffage et étiquettes énergie." },
      { moment: "Mandat", ecran: "Mandats", titre: "Gardez la main sur vos mandats", texte: "Type, durée, honoraires, numéro d’inscription : le mandat est rattaché au bien et à son propriétaire. Avant l’échéance, une alerte vous laisse le temps de reprendre contact.", detail: "Vous saisissez un pourcentage ou un montant, l’autre se calcule.", nom: "mandat", alt: "Conditions d’un mandat exclusif : prix, honoraires, dates de signature et d’échéance, repères de dates." },
      { moment: "Visite", ecran: "Visites", titre: "Ne perdez pas les retours du terrain", texte: "Ce qui a plu, ce qui a bloqué, la question restée en suspens : notez-le en sortant, avant la visite suivante. Quand le vendeur demande comment ça s’est passé, vous avez de quoi répondre.", detail: "Sans réseau, le compte rendu reste sur votre téléphone et part au retour de la connexion.", nom: "visite", alt: "Compte rendu de visite : intérêt fort, points appréciés, frein, question posée et suite prévue." },
      { moment: "Offre et compromis", ecran: "Ventes", titre: "Voyez où en est chaque vente", texte: "Offre, compromis, conditions suspensives, signature : vos dossiers avancent étape par étape, avec leur montant et leur prochaine action.", detail: "Les étapes sont modifiables. Gardez les vôtres.", nom: "etapes", alt: "Ventes rangées par étape : commercialisation, offre, négociation et compromis, avec la prochaine action de chaque dossier." },
      { moment: "Avant l’acte", ecran: "Documents", titre: "Les bonnes pièces, au bon endroit", texte: "Titre de propriété, DPE, pièce d’identité, mandat signé : chaque fichier est rangé avec son dossier. La liste des pièces attendues montre ce qui manque. Vous le voyez aujourd’hui, pas la veille de la signature.", detail: null, nom: "pieces", alt: "Documents d’un mandat : quatre pièces reçues et une pièce signalée manquante, la taxe foncière." },
    ],
    autour: {
      titre: "Et autour, votre semaine",
      points: [
        { ecran: "Agenda", titre: "Une journée plus lisible", texte: "Visites, estimations, appels et signatures sur la même page, avec l’adresse et le client. Un rendez-vous se déplace d’un geste." },
        { ecran: "Tâches", titre: "Sachez ce qui doit avancer", texte: "Les relances en retard remontent en premier, et chacune ouvre le dossier concerné." },
        { ecran: "Statistiques", titre: "Comprenez votre activité", texte: "Mandats, visites, offres, ventes et honoraires sont calculés à partir de vos dossiers. Rien à ressaisir en fin de mois." },
        { ecran: "Équipe", titre: "Travaillez dans un espace partagé", texte: "Un collègue est absent ? Son dossier est à jour, vous répondez à sa place. Vous décidez de ce que chacun peut modifier." },
      ],
    },
  },
  demonstration: {
    titre: "Regardez le logiciel tel qu’il est.", texte: "Six écrans, sans retouche. Passez de l’un à l’autre.",
    ecrans: [
      { nom: "fiche-client", titre: "Fiche client", texte: "Sa recherche, vos échanges, ses visites et la suite." },
      { nom: "fiche-bien", titre: "Fiche bien", texte: "Les photos, les chiffres, le propriétaire et le mandat." },
      { nom: "agenda", titre: "Agenda", texte: "La semaine entière, avec les tâches du jour au-dessus." },
      { nom: "ventes", titre: "Ventes", texte: "Chaque dossier à son étape, avec la prochaine action." },
      { nom: "clients", titre: "Clients", texte: "Tous vos contacts, avec leur budget et la date du dernier échange." },
      { nom: "tableau-de-bord", titre: "Tableau de bord", texte: "Vos rendez-vous, vos priorités et ce qui attend une décision." },
    ],
  },
  journee: {
    titre: "Au bureau le matin, sur le pas de la porte l’après-midi.",
    texte: "PILOT IMMO s’ouvre dans le navigateur de votre ordinateur et de votre téléphone. Rien à installer, et le même dossier des deux côtés.",
    moments: [
      { heure: "8 h 40", titre: "Avant le premier appel", texte: "Vos rendez-vous dans l’ordre, avec l’adresse et la personne à appeler.", nom: "matin", alt: "La journée de Camille : trois rendez-vous, avec l’heure, le client et l’adresse." },
      { heure: "14 h", titre: "Devant la porte", texte: "L’adresse, le numéro de l’acquéreur et la fiche du bien, sur l’écran de la visite.", nom: "porte-m", alt: "Écran de visite sur téléphone, avant d’entrer : le visiteur, son budget, l’adresse et l’itinéraire." },
      { heure: "14 h 45", titre: "En sortant", texte: "Quelques appuis pour garder les réactions et la suite à donner.", nom: "sortie-m", alt: "Compte rendu rempli sur téléphone : intérêt fort, luminosité et calme appréciés, travaux en frein." },
      { heure: "17 h 15", titre: "Le retour au vendeur", texte: "Vous ouvrez le compte rendu, vous racontez la visite avec des faits.", nom: "soir-m", alt: "Le même compte rendu, relu sur la fiche de la visite." },
    ],
  },
  tarifs: {
    titre: "Un seul tarif. Tout le logiciel.",
    texte: "Vous ne payez pas dix modules séparés. Vous ouvrez un espace qui rassemble vos clients, vos biens, vos mandats, votre agenda et vos ventes, pour vous et ceux qui travaillent avec vous.",
    compris: { titre: "Tout est compris, quelle que soit la formule", liste: ["Clients", "Biens", "Mandats", "Agenda", "Visites", "Tâches", "Ventes", "Documents", "Statistiques", "Équipe"] },
    annuel: { etiquette: "La meilleure économie", texte: `En un seul paiement. ${prix(ECONOMIE)} de moins que douze mois au tarif mensuel.` },
    mensuel: { etiquette: null as string | null, texte: "Chaque mois. Vous arrêtez quand vous voulez." },
    bouton: "Essayer PILOT IMMO gratuitement",
    micro: "30 jours gratuits. Votre premier paiement intervient uniquement à la date annoncée, sauf résiliation avant cette échéance.",
    deroule: { titre: "Comment ça se passe", jours: { aujourdhui: ["Aujourd’hui : 0 €", "Votre carte est enregistrée, pas débitée."], essai: ["Pendant 30 jours", "Le logiciel complet, pour vous et votre équipe."], rappel: ["Trois jours avant la fin", "Un email vous rappelle la date et le montant."], fin: ["À la fin de l’essai", "Premier paiement de {montant}, sauf si vous avez résilié avant."], suite: ["Ensuite", "L’abonnement se renouvelle {frequence}, jusqu’à ce que vous l’arrêtiez en ligne."] } },
  },
  confiance: {
    titre: "Vos dossiers restent les vôtres.",
    points: [
      { titre: "Hébergés à Paris", texte: "La base de données et les fichiers de votre agence y sont stockés." },
      { titre: "Séparés des autres agences", texte: "La séparation est faite dans la base elle-même, pas seulement à l’écran." },
      { titre: "Exportables à tout moment", texte: "Vos listes s’ouvrent dans un tableur, et toutes vos fiches s’exportent en un seul fichier." },
      { titre: "Carte saisie chez Stripe", texte: "PILOT IMMO ne voit pas votre numéro de carte et ne le conserve pas." },
    ],
  },
  faq: {
    titre: "Avant de commencer.",
    questions: [
      { q: "J’ai déjà mon organisation. Pourquoi changer ?", r: "Si votre carnet et votre agenda vous suffisent, gardez-les. PILOT IMMO devient utile quand la réponse à une question simple se trouve à trois endroits. Essayez-le sur deux ou trois dossiers en cours, à côté de vos habitudes : vous verrez si vous cherchez moins." },
      { q: "Faut-il tout régler avant de commencer ?", r: "Non. Les étapes de vente, les statuts et les alertes sont déjà en place, et vous les modifiez si les vôtres sont différents. Commencez par un client et son projet. Le reste s’ajoute au fil de vos rendez-vous." },
      { q: "Est-ce que ça marche sur mon téléphone ?", r: "Oui, dans le navigateur, et vous pouvez l’ajouter à votre écran d’accueil. Pendant une visite, un affichage dédié réunit l’adresse, le client et le compte rendu. Sans réseau, le compte rendu est gardé sur le téléphone et envoyé au retour de la connexion. Consulter les autres fiches demande du réseau." },
      { q: "Que se passe-t-il au bout des 30 jours ?", r: `Votre abonnement commence et le premier paiement est prélevé : ${prix(FORMULES.mensuel.centimes)} en formule mensuelle, ${prix(FORMULES.annuel.centimes)} en formule annuelle. Vous connaissez la date dès l’inscription, et un email vous la rappelle trois jours avant. Si vous résiliez avant cette date, rien n’est prélevé.` },
      { q: "Pourquoi demander ma carte si c’est gratuit ?", r: "Pour que votre accès ne soit pas coupé si vous décidez de continuer. Elle est enregistrée chez Stripe, qui gère les paiements, et n’est pas débitée pendant l’essai. Votre banque peut vous demander de confirmer son enregistrement." },
      { q: "Comment résilier ?", r: "Dans Paramètres, rubrique Abonnement. Vous cliquez sur « Résilier », vous confirmez, et un email vous le confirme. Pendant l’essai, vous gardez l’accès jusqu’au dernier jour gratuit. Ensuite, jusqu’à la fin de la période déjà payée." },
      { q: "Que deviennent mes données si j’arrête ?", r: "Elles restent consultables et exportables. Vos listes se téléchargent pour un tableur, toutes vos fiches en un seul fichier, et vos documents un par un. Vous pouvez aussi supprimer vous-même votre espace et tout ce qu’il contient." },
      { q: "Qu’est-ce que PILOT IMMO ne fait pas ?", r: "C’est un CRM immobilier, avec vos biens, vos mandats et vos ventes en plus. En revanche, il ne diffuse pas vos annonces sur les portails, ne remplace pas votre messagerie, ne signe pas de documents en ligne et ne se synchronise pas avec Google Agenda ou Outlook. L’import d’un fichier de contacts n’est pas encore disponible. Autant le savoir avant de commencer." },
      { q: "Peut-on travailler à plusieurs ?", r: "Oui. Vous invitez vos collaborateurs par un lien, et vous décidez de ce que chacun peut modifier. Le prix ne change pas : l’abonnement vaut pour l’agence, pas par personne." },
    ],
  },
  final: {
    titre: "Prenez un dossier en cours. Essayez avec celui-là.",
    texte: "Vous avez trente jours pour voir si vos journées sont plus simples à suivre. Aucun prélèvement aujourd’hui, et vous arrêtez en ligne si ce n’est pas pour vous.",
    bouton: "Commencer mes 30 jours gratuits",
  },
});
