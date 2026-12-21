/** Génération iCalendar (RFC 5545) : échappement, pliage des lignes à 75 octets, heures en UTC. */

export type IcsEvent = {
  uid: string;
  start: Date;
  end: Date;
  summary: string;
  description?: string | null;
  location?: string | null;
  status?: "CONFIRMED" | "TENTATIVE" | "CANCELLED";
  sequence?: number;
  lastModified?: Date;
  url?: string | null;
};

export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function icsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Plie une ligne en segments de 75 octets maximum (sans couper un caractère UTF-8). */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
      limit = 74; // la ligne suivante commence par une espace
    }
    current += ch;
    bytes += b;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function eventLines(e: IcsEvent, stamp = new Date()): string[] {
  const lines = [
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${icsDate(stamp)}`,
    `DTSTART:${icsDate(e.start)}`,
    `DTEND:${icsDate(e.end)}`,
    `SUMMARY:${escapeText(e.summary)}`,
  ];
  if (e.location) lines.push(`LOCATION:${escapeText(e.location)}`);
  if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`);
  if (e.url) lines.push(`URL:${e.url}`);
  lines.push(`STATUS:${e.status ?? "CONFIRMED"}`);
  lines.push(`SEQUENCE:${e.sequence ?? 0}`);
  if (e.lastModified) lines.push(`LAST-MODIFIED:${icsDate(e.lastModified)}`);
  lines.push("TRANSP:OPAQUE", "END:VEVENT");
  return lines;
}

export function buildCalendar(events: IcsEvent[], opts: { name?: string; method?: "PUBLISH" | "REQUEST" } = {}): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MWN BARBER//Rendez-vous//FR",
    "CALSCALE:GREGORIAN",
    ...(opts.method ? [`METHOD:${opts.method}`] : []),
    ...(opts.name ? [`X-WR-CALNAME:${escapeText(opts.name)}`, "X-WR-TIMEZONE:Europe/Paris", "REFRESH-INTERVAL;VALUE=DURATION:PT15M", "X-PUBLISHED-TTL:PT15M"] : []),
    ...events.flatMap((e) => eventLines(e)),
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

/** Identifiant stable : un rendez-vous = un seul événement, jamais de doublon. */
export function bookingUid(bookingId: string): string {
  return `${bookingId}@mwn-barber`;
}
