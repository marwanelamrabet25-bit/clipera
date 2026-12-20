/**
 * Liens de recherche manuelle d'un numéro (ouverts dans le navigateur de l'utilisateur, qui lit la fiche publique et
 * saisit le numéro lui-même). Aucune collecte automatique sur ces sites.
 */
export type LookupTarget = { name: string; address?: string | null; postalCode?: string | null; city?: string | null };
export type LookupLink = { id: "maps" | "pagesjaunes" | "google"; label: string; href: string };

export function contactLookupLinks(c: LookupTarget): LookupLink[] {
  const where = [c.address, c.postalCode, c.city].filter(Boolean).join(" ");
  const q = [c.name, where].filter(Boolean).join(" ");
  const enc = encodeURIComponent;
  return [
    { id: "maps", label: "Google Maps", href: `https://www.google.com/maps/search/?api=1&query=${enc(q)}` },
    { id: "pagesjaunes", label: "PagesJaunes", href: `https://www.pagesjaunes.fr/annuaire/chercherlespros?quoiqui=${enc(c.name)}&ou=${enc(c.city ?? c.postalCode ?? "")}` },
    { id: "google", label: "Google", href: `https://www.google.com/search?q=${enc(`${q} téléphone`)}` },
  ];
}
