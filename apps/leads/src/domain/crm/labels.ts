/** Libellés partagés (CRM, recherches, interactions). */
export const JOB_STATUS: Record<string, { label: string; tone: "neutral" | "blue" | "green" | "orange" | "red" }> = {
  pending: { label: "En attente", tone: "neutral" },
  running: { label: "En cours", tone: "blue" },
  partial: { label: "Partielle", tone: "orange" },
  completed: { label: "Terminée", tone: "green" },
  interrupted: { label: "Interrompue", tone: "orange" },
  error: { label: "En erreur", tone: "red" },
};

export const TASK_STATUS: Record<string, string> = { pending: "En attente", running: "En cours", done: "Terminée", error: "En erreur", skipped: "Ignorée" };

export const INTERACTION_TYPES = [
  { id: "call", label: "Appel" },
  { id: "email", label: "E-mail" },
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "sms", label: "SMS" },
  { id: "meeting", label: "Rendez-vous" },
  { id: "proposal", label: "Proposition" },
  { id: "reply", label: "Réponse reçue" },
  { id: "note", label: "Note" },
  { id: "other", label: "Autre" },
] as const;

export const OUTCOMES = [
  { id: "no_answer", label: "Pas de réponse" },
  { id: "voicemail", label: "Messagerie" },
  { id: "reached", label: "Joint" },
  { id: "interested", label: "Intéressé" },
  { id: "not_interested", label: "Pas intéressé" },
  { id: "callback", label: "À rappeler" },
  { id: "meeting_booked", label: "Rendez-vous pris" },
  { id: "replied", label: "A répondu" },
  { id: "sent", label: "Envoyé" },
  { id: "other", label: "Autre" },
] as const;

export const FOLLOW_UP_TYPES = [
  { id: "call", label: "Appel" },
  { id: "email", label: "E-mail" },
  { id: "message", label: "Message" },
  { id: "follow_up", label: "Relance" },
  { id: "meeting_prep", label: "Préparer un rendez-vous" },
  { id: "meeting", label: "Rendez-vous" },
] as const;

export const labelOf = (list: readonly { id: string; label: string }[], id: string | null | undefined) => (id ? (list.find((x) => x.id === id)?.label ?? id) : "—");
