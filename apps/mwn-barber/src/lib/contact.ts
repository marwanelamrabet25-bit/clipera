/**
 * Coordonnées à utiliser pour une réservation.
 * Une demande peut être rattachée à une fiche client existante tout en ayant été faite avec
 * une autre adresse ou un autre numéro : ceux-ci sont alors conservés sur la réservation
 * (`contact_email`, `contact_phone`) et sont prioritaires sur la fiche, comme dans la base.
 */
type ContactSource = {
  contact_email?: string | null;
  contact_phone?: string | null;
  client?: { email?: string | null; phone?: string | null } | null;
};

export function bookingEmail(b: ContactSource): string | null {
  return b.contact_email ?? b.client?.email ?? null;
}

export function bookingPhone(b: ContactSource): string | null {
  return b.contact_phone ?? b.client?.phone ?? null;
}
