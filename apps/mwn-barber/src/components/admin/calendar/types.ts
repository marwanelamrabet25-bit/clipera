import type { BookingStatus } from "@/lib/types";

export type CalView = "jour" | "semaine" | "mois";

export type CalBooking = {
  id: string;
  reference: string;
  startsAt: string;
  endsAt: string;
  blockedFrom: string;
  blockedUntil: string;
  status: BookingStatus;
  source: "public" | "manual";
  serviceName: string;
  durationMinutes: number;
  location: "salon" | "home";
  city: string | null;
  priceCents: number;
  travelFeeCents: number;
  name: string;
  phone: string | null;
  email: string | null;
};

export type CalBlock = { id: string; startsAt: string; endsAt: string; kind: "block" | "closure" | "vacation"; label: string | null; allDay: boolean };

/** Période occupée importée d'un agenda externe : uniquement des heures, aucun détail. */
export type CalBusy = { id: number; startsAt: string; endsAt: string };

/** Horaires d'ouverture par jour ISO (1 = lundi), en minutes depuis minuit. */
export type WeekHours = Record<number, { start: number; end: number }[]>;
