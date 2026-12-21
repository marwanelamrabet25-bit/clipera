import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/** Fuseau de l'activité. Les horaires d'ouverture sont exprimés dans ce fuseau. */
export const TZ = "Europe/Paris";

/** Instant correspondant à une date et une heure locales (ex. "2027-03-28", "09:00"). Gère l'heure d'été. */
export function localToInstant(ymd: string, hhmm: string, tz = TZ): Date {
  return fromZonedTime(`${ymd}T${hhmm.length === 5 ? `${hhmm}:00` : hhmm}`, tz);
}

/** Date locale (AAAA-MM-JJ) d'un instant. */
export function localYmd(d: Date | string, tz = TZ): string {
  return formatInTimeZone(new Date(d), tz, "yyyy-MM-dd");
}

/** Heure locale (HH:MM) d'un instant. */
export function localHm(d: Date | string, tz = TZ): string {
  return formatInTimeZone(new Date(d), tz, "HH:mm");
}

/** Minutes écoulées depuis minuit (heure murale locale). */
export function localMinutes(d: Date | string, tz = TZ): number {
  const [h, m] = localHm(d, tz).split(":").map(Number);
  return h! * 60 + m!;
}

/** Jour ISO de la semaine (1 = lundi … 7 = dimanche) d'une date AAAA-MM-JJ. */
export function isoWeekday(ymd: string): number {
  const d = new Date(`${ymd}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/** Ajoute des jours à une date AAAA-MM-JJ (calendrier, sans fuseau). */
export function addDaysYmd(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function hmToMinutes(hm: string): number {
  const [h, m] = hm.slice(0, 5).split(":").map(Number);
  return h! * 60 + m!;
}

export function minutesToHm(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Lundi (AAAA-MM-JJ) de la semaine contenant la date. */
export function startOfWeekYmd(ymd: string): string {
  return addDaysYmd(ymd, 1 - isoWeekday(ymd));
}
