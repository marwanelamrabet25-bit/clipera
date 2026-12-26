// Dates : tout est stocké en UTC et affiché à l'heure de Paris, y compris si l'appareil est réglé ailleurs.
export const TZ = "Europe/Paris";

const eurFmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const numFmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export const eur = (n: number | null | undefined) => (n == null ? "—" : eurFmt.format(n));
export const num = (n: number | null | undefined) => (n == null ? "—" : numFmt.format(n));
export const m2 = (n: number | null | undefined) => (n == null ? "—" : `${numFmt.format(n)} m²`);

type D = string | Date;
const d = (v: D) => (typeof v === "string" ? new Date(v.length === 10 ? `${v}T12:00:00Z` : v) : v);
const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...o }); return (v: D | null | undefined) => (v ? f.format(d(v)).replace(/(^|\s)1 (?=\p{L})/u, "$11er ") : "—"); };

export const dateShort = fmt({ day: "2-digit", month: "2-digit", year: "numeric" });
export const dateMid = fmt({ day: "numeric", month: "short", year: "numeric" });
export const dateLong = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const dayMonth = fmt({ day: "numeric", month: "short" });
export const weekday = fmt({ weekday: "short" });
export const monthYear = fmt({ month: "long", year: "numeric" });
export const monthShort = fmt({ month: "short" });
const hm = fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const time = (v: D | null | undefined) => (v ? hm(v).replace(":", " h ").replace(" h 00", " h") : "—");
export const dateTime = (v: D | null | undefined) => (v ? `${dateMid(v)} à ${time(v)}` : "—");

const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
function wall(v: Date) {
  const p = Object.fromEntries(parts.formatToParts(v).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, ms: Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) };
}
/** Jour civil à Paris, au format AAAA-MM-JJ. */
export const parisDate = (v: D = new Date()) => wall(d(v)).date;
/** Heure murale à Paris, au format HH:MM. */
export const parisTime = (v: D) => wall(d(v)).time;
/** Convertit une date et une heure de Paris en instant UTC (changements d'heure compris). */
export function parisToUtc(date: string, t = "00:00"): Date {
  const guess = Date.parse(`${date}T${t.length === 5 ? t : t.slice(0, 5)}:00Z`);
  const off = (x: number) => wall(new Date(x)).ms - x;
  const first = guess - off(guess);
  return new Date(guess - off(first));
}
export const addDays = (date: string, n: number) => { const x = new Date(`${date}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const addMonths = (date: string, n: number) => {
  const [y, m, day] = date.split("-").map(Number); const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(day, last), 12)).toISOString().slice(0, 10);
};
/** Lundi de la semaine contenant la date. */
export const mondayOf = (date: string) => addDays(date, -((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7));
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);

/** « aujourd'hui », « demain », « il y a 3 jours »… à partir d'un jour civil. */
/** Écart depuis aujourd'hui, toujours relatif : à placer à côté d'une date déjà affichée. */
export function fromNow(date: string, today = parisDate()): string {
  const n = daysBetween(today, date.length === 10 ? date : parisDate(date)); const a = Math.abs(n); if (a < 2) return relDay(date, today);
  const w = a < 60 ? `${a} jours` : a < 700 ? `${Math.round(a / 30.4)} mois` : `${Math.round(a / 365)} ans`; return n < 0 ? `il y a ${w}` : `dans ${w}`;
}
export function relDay(date: string | null | undefined, today = parisDate()): string {
  if (!date) return "—";
  const n = daysBetween(today, date.length === 10 ? date : parisDate(date));
  if (n === 0) return "aujourd’hui"; if (n === 1) return "demain"; if (n === -1) return "hier";
  if (n < 0 && n > -31) return `il y a ${-n} jours`; if (n > 0 && n < 7) return `dans ${n} jours`;
  return dateMid(date);
}
export function ago(v: string, now = Date.now()): string {
  const s = Math.max(0, (now - Date.parse(v)) / 1000);
  if (s < 60) return "à l’instant"; if (s < 3600) return `il y a ${Math.floor(s / 60)} min`; if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return relDay(v);
}
export const initials = (n: string) => n.split(/[\s-]+/).filter(Boolean).slice(0, 2).map((x) => x[0]!.toUpperCase()).join("") || "?";
export const fileSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} Ko` : `${numFmt.format(b / 1048576)} Mo`);
export const plural = (n: number, s: string, p = `${s}s`) => `${numFmt.format(n)} ${n > 1 ? p : s}`;
export const phoneFr = (p: string | null | undefined) => { const x = (p ?? "").replace(/\D/g, "").replace(/^(0033|33)(?=\d{9}$)/, "0"); return x.length === 10 ? x.replace(/(\d{2})(?=\d)/g, "$1 ") : (p ?? ""); };
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
