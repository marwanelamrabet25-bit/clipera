/** Données structurées pour les moteurs de recherche. */
export const Donnees = ({ valeur }: { valeur: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(valeur).replace(/</g, "\\u003c") }} />;
