/** Traduit les erreurs métier renvoyées par la base en messages clairs. */
const MESSAGES: Record<string, string> = {
  booking_disabled: "Les réservations sont momentanément fermées.",
  service_unavailable: "Cette prestation n'est plus proposée.",
  home_service_disabled: "Les rendez-vous à domicile ne sont pas proposés pour le moment.",
  address_required: "L'adresse complète est nécessaire pour un rendez-vous à domicile.",
  contact_required: "E-mail et téléphone sont nécessaires.",
  slot_too_soon: "Ce créneau est trop proche. Choisis un horaire plus tard.",
  slot_too_far: "Ce créneau est trop éloigné dans le temps.",
  slot_unavailable: "Ce créneau vient d'être pris. Choisis un autre horaire.",
  slot_in_past: "Ce créneau est déjà passé.",
  too_many_requests: "Tu as déjà des demandes en cours. Attends leur réponse avant d'en envoyer une nouvelle.",
  invalid_token: "Ce lien n'est pas valide.",
  expired: "Le délai de confirmation est dépassé : le créneau a été libéré.",
  too_late: "Il est trop tard pour annuler en ligne. Contacte directement MWN BARBER.",
  not_found: "Réservation introuvable.",
  email_required: "Une adresse e-mail est nécessaire pour envoyer le lien de confirmation.",
  "conflict:booking": "Ce créneau chevauche un autre rendez-vous.",
  "conflict:block": "Ce créneau tombe sur une période bloquée.",
  "conflict:busy": "Ce créneau tombe sur un événement de ton agenda connecté.",
  not_started: "Le rendez-vous n'a pas encore commencé.",
  client_not_found: "Client introuvable.",
  client_has_upcoming_bookings: "Ce client a des rendez-vous à venir : annule-les avant de supprimer sa fiche.",
  same_client: "Choisis deux fiches différentes.",
  forbidden: "Accès refusé.",
  overlapping_hours: "Deux plages horaires se chevauchent le même jour.",
  invalid_hours: "Horaires invalides.",
  caldav_exists: "Un calendrier Apple est déjà connecté. Déconnecte-le avant d'en ajouter un autre.",
  invalid_input: "Données invalides.",
  invalid_calendar: "Calendrier inconnu : relance la connexion pour actualiser la liste.",
};

export function dbErrorCode(error: { message?: string; code?: string } | null | undefined): string {
  if (!error) return "unknown";
  if (error.code === "23P01") return "conflict:booking";
  const msg = error.message ?? "";
  if (msg.startsWith("invalid_status")) return "invalid_status";
  return msg;
}

export function errorMessage(code: string): string {
  if (code === "invalid_status") return "Cette action n'est plus possible : le statut de la réservation a changé.";
  return MESSAGES[code] ?? "Une erreur est survenue. Réessaie dans un instant.";
}

export function isConflict(code: string): boolean {
  return code === "conflict:block" || code === "conflict:busy";
}
