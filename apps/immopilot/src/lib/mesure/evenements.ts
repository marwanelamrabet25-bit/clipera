/** Les seuls événements enregistrés. Rien d'autre n'est accepté, et aucun ne contient de donnée personnelle ni bancaire. */
export const NAVIGATEUR = ["page_vue", "cta", "tarifs_clic", "tarifs_vus", "formule_mensuelle", "formule_annuelle", "inscription_commencee"] as const;
export const SERVEUR = ["inscription_terminee", "carte_enregistree", "essai_commence", "abonnement_converti", "resiliation", "abonnement_termine", "paiement_echoue"] as const;
export const LIEUX = ["entete", "hero", "demonstration", "tarifs", "final", "blog", "pied"] as const;
/** Les pages publiques comptées. L'application, elle, n'est jamais mesurée. */
export const CHEMIN = /^\/(?:blog(?:\/[a-z0-9-]{1,90})?|inscription|mentions-legales|conditions|confidentialite)?$/;
export type EvenementNavigateur = (typeof NAVIGATEUR)[number]; export type EvenementServeur = (typeof SERVEUR)[number]; export type Lieu = (typeof LIEUX)[number];
