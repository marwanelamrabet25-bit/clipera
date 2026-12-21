import { TZ } from "@/lib/time";

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const k = JSON.stringify(opts);
  let f = cache.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...opts });
    cache.set(k, f);
  }
  return f;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** 5 € · 10,50 € */
export function euros(cents: number): string {
  const v = cents / 100;
  return `${Number.isInteger(v) ? v : v.toFixed(2).replace(".", ",")} €`;
}

/** 14h30 */
export function hour(d: Date | string): string {
  return fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(d)).replace(":", "h");
}

/** Lundi 21 décembre */
export function dayLong(d: Date | string): string {
  return cap(fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(d)));
}

/** Lundi 21 décembre 2026 */
export function dayLongYear(d: Date | string): string {
  return cap(fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(d)));
}

/** lun. 21 déc. */
export function dayShort(d: Date | string): string {
  return fmt({ weekday: "short", day: "numeric", month: "short" }).format(new Date(d));
}

/** 21/12/2026 */
export function dateNumeric(d: Date | string): string {
  return fmt({ day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d));
}

/** 21 déc. à 14h30 */
export function dateTimeShort(d: Date | string): string {
  return `${fmt({ day: "numeric", month: "short" }).format(new Date(d))} à ${hour(d)}`;
}

/** Lundi 21 décembre à 14h30 */
export function dateTimeLong(d: Date | string): string {
  return `${dayLong(d)} à ${hour(d)}`;
}

/** Durée lisible : 30 min · 1 h · 1 h 30 */
export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

/** « il y a 5 min », « hier », etc. */
export function relative(d: Date | string, now = new Date()): string {
  const diff = (now.getTime() - new Date(d).getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 172800) return "hier";
  return dateTimeShort(d);
}
