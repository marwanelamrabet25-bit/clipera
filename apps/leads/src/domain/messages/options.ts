/** Options du générateur de messages (partagées entre l'interface, l'API et les modèles). */
import { z } from "zod";

export const CHANNELS = [
  { id: "email", label: "E-mail" },
  { id: "phone", label: "Script d'appel" },
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "linkedin", label: "LinkedIn" },
] as const;

export const SERVICES = [
  { id: "site_vitrine", label: "Création de site vitrine" },
  { id: "refonte", label: "Refonte de site internet" },
  { id: "reseaux_sociaux", label: "Gestion des réseaux sociaux" },
  { id: "seo_local", label: "Référencement local (SEO)" },
  { id: "reservation", label: "Réservation / commande en ligne" },
  { id: "pack_digital", label: "Accompagnement digital complet" },
] as const;

export const TONES = [
  { id: "professionnel", label: "Professionnel" },
  { id: "chaleureux", label: "Chaleureux" },
  { id: "direct", label: "Direct" },
  { id: "decontracte", label: "Décontracté" },
] as const;

export const LENGTHS = [
  { id: "court", label: "Court" },
  { id: "moyen", label: "Moyen" },
  { id: "long", label: "Long" },
] as const;

export const OBJECTIVES = [
  { id: "rendez_vous", label: "Obtenir un rendez-vous" },
  { id: "appel", label: "Obtenir un appel de 10 minutes" },
  { id: "audit", label: "Proposer un diagnostic gratuit" },
  { id: "devis", label: "Proposer un devis" },
  { id: "reponse", label: "Obtenir une réponse" },
] as const;

const ids = <T extends readonly { id: string }[]>(a: T) => a.map((x) => x.id) as unknown as [T[number]["id"], ...T[number]["id"][]];

export const Channel = z.enum(ids(CHANNELS));
export const Service = z.enum(ids(SERVICES));
export const Tone = z.enum(ids(TONES));
export const Length = z.enum(ids(LENGTHS));
export const Objective = z.enum(ids(OBJECTIVES));
export const Purpose = z.enum(["first_contact", "follow_up"]);

export type Channel = z.infer<typeof Channel>;
export type Service = z.infer<typeof Service>;
export type Tone = z.infer<typeof Tone>;
export type Length = z.infer<typeof Length>;
export type Objective = z.infer<typeof Objective>;
export type Purpose = z.infer<typeof Purpose>;

export const MessageRequest = z.object({
  channel: Channel,
  service: Service,
  tone: Tone.default("professionnel"),
  length: Length.default("moyen"),
  objective: Objective.default("rendez_vous"),
  purpose: Purpose.default("first_contact"),
  /** Consigne libre ajoutée par l'utilisateur (facultative). */
  instructions: z.string().trim().max(600).optional(),
});
export type MessageRequest = z.infer<typeof MessageRequest>;

export const label = <T extends readonly { id: string; label: string }[]>(a: T, id: string) => a.find((x) => x.id === id)?.label ?? id;

export type Sender = { agencyName: string; senderName: string; senderRole: string; senderPhone: string; senderEmail: string; signature: string };
