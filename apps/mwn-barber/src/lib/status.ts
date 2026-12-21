import type { BookingStatus } from "@/lib/types";

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "En attente",
  accepted: "À confirmer par le client",
  confirmed: "Confirmé",
  refused: "Refusé",
  cancelled: "Annulé",
  expired: "Expiré",
  completed: "Terminé",
};

/** Libellé court (listes, calendrier). */
export const STATUS_SHORT: Record<BookingStatus, string> = {
  pending: "En attente",
  accepted: "Attente client",
  confirmed: "Confirmé",
  refused: "Refusé",
  cancelled: "Annulé",
  expired: "Expiré",
  completed: "Terminé",
};

/** Statuts qui occupent le planning. */
export const ACTIVE_STATUSES: BookingStatus[] = ["pending", "accepted", "confirmed", "completed"];

export const BOOKING_FILTERS: { key: string; label: string; statuses: BookingStatus[] | null }[] = [
  { key: "toutes", label: "Toutes", statuses: null },
  { key: "en-attente", label: "En attente", statuses: ["pending"] },
  { key: "attente-client", label: "Acceptées · attente client", statuses: ["accepted"] },
  { key: "confirmees", label: "Confirmées", statuses: ["confirmed"] },
  { key: "terminees", label: "Terminées", statuses: ["completed"] },
  { key: "refusees", label: "Refusées", statuses: ["refused"] },
  { key: "annulees", label: "Annulées", statuses: ["cancelled"] },
  { key: "expirees", label: "Expirées", statuses: ["expired"] },
];
