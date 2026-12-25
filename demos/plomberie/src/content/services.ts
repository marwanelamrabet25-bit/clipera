import type { ImageMetadata } from "astro";
import cuivre from "../photos/cuivre-etau.jpg";
import robinet from "../photos/robinet.jpg";
import vanne from "../photos/vanne-bleue.jpg";
import vasque from "../photos/vasque-ronde.jpg";
import bain from "../photos/baignoire.jpg";
import radiateur from "../photos/raccord-radiateur.jpg";
import thermostat from "../photos/thermostat.jpg";

export interface Service {
  id: string;
  nom: string;
  /** Le problème, dit comme on le dirait au téléphone. */
  besoin: string;
  /** La même chose dans la phrase « Je vous écris pour… ». */
  pour: string;
  court: string;
  texte: string;
  faits: string[];
  savoir: { titre: string; texte: string };
  photo: ImageMetadata;
  alt: string;
  cadrage?: string;
  /** Position du repère sur la maison en coupe, en pour cent. */
  repere: [number, number];
}

export const services: Service[] = [
  {
    id: "depannage",
    nom: "Dépannage",
    pour: "un dépannage",
    besoin: "Ça fuit sous l’évier",
    court: "Une fuite, un évier bouché, une chasse qui coule sans fin. On vous dit au téléphone ce qu’on peut faire et quand on passe.",
    texte: "Il est 19 heures, il y a une bassine sous l’évier et vous ne savez pas qui appeler. Décrivez-nous ce que vous voyez. On vous aide à couper l’eau, puis on passe avec les pièces qui ont une chance de servir.",
    faits: ["Fuites sur robinet, joint ou raccord", "Évier, douche ou WC bouché", "Chasse d’eau qui coule sans s’arrêter", "Plus d’eau chaude"],
    savoir: { titre: "Avant d’appeler", texte: "Prenez une photo de la fuite et une autre du dessous du meuble. Elles nous évitent souvent un aller-retour." },
    photo: robinet,
    alt: "Eau qui coule d’un robinet dans un verre",
    cadrage: "60% 50%",
    repere: [31, 63],
  },
  {
    id: "recherche-de-fuite",
    nom: "Recherche de fuite",
    pour: "une fuite introuvable",
    besoin: "Le compteur tourne tout seul",
    court: "Tout est fermé et le compteur avance quand même. On cherche d’abord sans casser.",
    texte: "Une fuite cachée ne fait pas de bruit, elle fait des factures. On isole le réseau morceau par morceau, on le met sous pression et on écoute. On n’ouvre un mur ou un sol que là où c’est nécessaire, et toujours après vous l’avoir dit.",
    faits: ["Essai de pression, réseau par réseau", "Mesure d’humidité dans les murs et les sols", "Réparation et contrôle avant de refermer", "Compte rendu écrit avec photos"],
    savoir: { titre: "Le test du soir", texte: "Relevez votre compteur au coucher, ne tirez plus d’eau, relevez-le au réveil. S’il a bougé, l’eau part quelque part." },
    photo: vanne,
    alt: "Main gantée sur le volant d’une vanne bleue",
    cadrage: "72% 40%",
    repere: [25, 87.5],
  },
  {
    id: "installation-sanitaire",
    nom: "Installation sanitaire",
    pour: "une installation sanitaire",
    besoin: "Le WC est à changer",
    court: "WC, lavabo, chauffe-eau, lave-vaisselle. On pose, on raccorde, on vérifie et on emporte l’ancien.",
    texte: "Vous avez déjà acheté le modèle, ou vous hésitez encore entre trois ? Les deux nous vont. On vérifie que les cotes et les évacuations correspondent avant de commander quoi que ce soit.",
    faits: ["WC posés ou suspendus", "Lavabos, vasques et robinetterie", "Chauffe-eau électrique ou thermodynamique", "Raccordement de lave-linge et lave-vaisselle"],
    savoir: { titre: "Avant d’acheter un WC", texte: "Mesurez la distance entre le mur et le centre de l’évacuation. C’est elle qui décide du modèle, pas la couleur." },
    photo: vasque,
    alt: "Vasque ronde blanche sous un miroir éclairé",
    cadrage: "40% 60%",
    repere: [25.6, 45],
  },
  {
    id: "renovation-de-salle-de-bain",
    nom: "Rénovation de salle de bain",
    pour: "une salle de bain à refaire",
    besoin: "La baignoire, on ne l’enjambe plus",
    court: "Une douche de plain-pied à la place de la baignoire, ou toute la pièce à refaire. On s’occupe de l’ensemble.",
    texte: "On commence par regarder comment vous vous en servez : qui se douche, qui se lève la nuit, où sèchent les serviettes. Le plan vient après. Pendant les travaux, le carreleur et l’électricien passent au bon moment, c’est nous qui calons les dates.",
    faits: ["Remplacement d’une baignoire par une douche", "Douche de plain-pied, barres et siège", "Reprise des arrivées d’eau et des évacuations", "Coordination du carrelage et de l’électricité"],
    savoir: { titre: "Combien de temps sans douche ?", texte: "C’est la première question, et elle est écrite sur le devis : la date où l’eau est coupée, et celle où elle revient." },
    photo: bain,
    alt: "Salle de bain claire avec baignoire îlot et WC suspendu",
    cadrage: "50% 70%",
    repere: [39.2, 38],
  },
  {
    id: "chauffage",
    nom: "Chauffage",
    pour: "le chauffage",
    besoin: "Un radiateur reste froid",
    court: "Un radiateur froid, une facture qui grimpe, une chaudière en fin de vie. On regarde ce qui est réparable avant de remplacer.",
    texte: "À 700 mètres d’altitude, le chauffage n’est pas un détail. Parfois il suffit d’une purge ou d’un équilibrage. Parfois la chaudière a fait son temps, et on compare avec vous ce qui convient à la maison, pas ce qui se vend le mieux.",
    faits: ["Radiateurs et robinets thermostatiques", "Équilibrage et désembouage du circuit", "Remplacement de chaudière", "Pompe à chaleur et plancher chauffant"],
    savoir: { titre: "Froid en haut, chaud en bas ?", texte: "Il y a de l’air dans le radiateur. Purgez-le avec un verre et une clé, chauffage arrêté. S’il est froid en bas, c’est de la boue : là, appelez-nous." },
    photo: radiateur,
    alt: "Raccord vissé à la main sur un radiateur neuf",
    cadrage: "45% 60%",
    repere: [69.5, 69.5],
  },
  {
    id: "entretien",
    nom: "Entretien des équipements",
    pour: "un entretien",
    besoin: "La chaudière n’a pas été vue depuis deux hivers",
    court: "Une visite par an pour la chaudière, un œil sur le chauffe-eau, et moins de pannes en plein mois de janvier.",
    texte: "On nettoie, on règle, on mesure, et on vous laisse l’attestation. On note aussi ce qui commence à fatiguer, pour que vous puissiez prévoir au lieu de subir.",
    faits: ["Entretien annuel de chaudière", "Contrôle de pompe à chaleur", "Détartrage de chauffe-eau", "Vérification du groupe de sécurité"],
    savoir: { titre: "Tous les ans ?", texte: "Oui pour une chaudière, et tous les deux ans pour une pompe à chaleur. En septembre, il y a toujours plus de place qu’en décembre." },
    photo: thermostat,
    alt: "Main réglant un thermostat mural",
    cadrage: "50% 50%",
    repere: [43, 88],
  },
  {
    id: "plomberie",
    nom: "Plomberie",
    pour: "des travaux de plomberie",
    besoin: "Il me faudrait un robinet au jardin",
    court: "Une arrivée d’eau à créer, un tuyau à déplacer, une cuisine qui change de mur.",
    texte: "Les petits travaux comptent autant que les gros. Un point d’eau dehors, une cuisine qui change de mur, une vieille tuyauterie à reprendre avant de refaire le plâtre : on regarde le chemin le plus simple, et le plus facile à réparer dans vingt ans.",
    faits: ["Création et déplacement d’arrivées d’eau", "Robinet extérieur hors gel", "Tuyauterie en cuivre, multicouche ou PER", "Raccordement de cuisine"],
    savoir: { titre: "Avant l’hiver", texte: "Coupez et videz le robinet du jardin dès les premières gelées. C’est la fuite la plus facile à éviter." },
    photo: cuivre,
    alt: "Tube de cuivre serré dans un étau pendant une coupe",
    cadrage: "50% 45%",
    repere: [84.6, 66],
  },
];
