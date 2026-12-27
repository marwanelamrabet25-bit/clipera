/** Identité légale de l'éditeur. Tant qu'un champ obligatoire vaut null, les pages légales l'indiquent « à compléter » et restent hors de Google. */
export const SOCIETE = {
  /** Raison sociale, ou prénom et nom pour une entreprise individuelle. */ editeur: null as string | null,
  /** Exemple : « Entreprise individuelle », « SASU au capital de 1 000 € ». */ forme: null as string | null,
  /** Siège ou adresse professionnelle. */ adresse: null as string | null,
  /** SIREN ou SIRET, et ville du RCS s'il y en a une. */ immatriculation: null as string | null,
  /** Personne responsable de ce qui est publié sur le site. */ directeurPublication: null as string | null,
  /** Adresse de contact affichée sur le site. Sans elle, aucun lien de contact n'apparaît. */ contactEmail: null as string | null,
  contactTelephone: null as string | null,
  /** Régime de TVA. "ttc" : prix TTC, TVA comprise. "franchise" : TVA non applicable, art. 293 B du CGI. null : aucune mention, le prix affiché est le prix prélevé. */ tva: null as null | "ttc" | "franchise",
  tvaIntracommunautaire: null as string | null,
  /** Médiateur de la consommation, obligatoire seulement si vous vendez à des particuliers. */ mediateur: null as string | null,
};
/** Prestataire qui envoie les emails de PILOT IMMO (rappel avant la fin de l'essai, confirmations). À renseigner en même temps que les réglages SMTP. */
export const EMAILS: null | { nom: string; pays: string; site: string } = null;
/** Les prestataires qui font fonctionner PILOT IMMO. Adresses relevées sur leurs documents publics en décembre 2026. */
export const HEBERGEURS = [
  { nom: "Vercel Inc.", role: "Hébergement du site et de l’application, exécutés sur des serveurs à Paris", adresse: "440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis", site: "https://vercel.com", contact: "https://vercel.com/contact" },
  { nom: "Supabase Pte. Ltd.", role: "Base de données, fichiers et connexion, stockés à Paris", adresse: "65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513", site: "https://supabase.com", contact: "https://supabase.com/support" },
];
export const societeComplete = () => [SOCIETE.editeur, SOCIETE.forme, SOCIETE.adresse, SOCIETE.immatriculation, SOCIETE.directeurPublication, SOCIETE.contactEmail].every(Boolean);
export const mentionTva = () => (SOCIETE.tva === "ttc" ? "Prix TTC." : SOCIETE.tva === "franchise" ? "TVA non applicable, article 293 B du CGI." : null);
