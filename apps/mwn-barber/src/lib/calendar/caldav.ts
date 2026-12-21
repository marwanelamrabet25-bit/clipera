import "server-only";
import { createDAVClient, type DAVCalendar } from "tsdav";

/**
 * Client CalDAV (iCloud : https://caldav.icloud.com, avec un mot de passe spécifique à l'app).
 * Découverte et lecture via tsdav ; écriture et suppression en requêtes HTTP directes
 * pour maîtriser précisément les codes de retour et les ETag.
 */
export type CalDavCredentials = { serverUrl: string; username: string; password: string };
export type CalendarInfo = { url: string; name: string; color: string | null; supportsEvents: boolean };

export const ICLOUD_CALDAV_URL = "https://caldav.icloud.com";

function authHeader(c: CalDavCredentials) {
  return `Basic ${Buffer.from(`${c.username}:${c.password}`).toString("base64")}`;
}

async function client(c: CalDavCredentials) {
  return createDAVClient({
    serverUrl: c.serverUrl,
    credentials: { username: c.username, password: c.password },
    authMethod: "Basic",
    defaultAccountType: "caldav",
  });
}

/** Teste les identifiants et liste les calendriers. Lève une erreur lisible en cas d'échec. */
export async function discoverCalendars(c: CalDavCredentials): Promise<CalendarInfo[]> {
  let calendars: DAVCalendar[];
  try {
    const dav = await client(c);
    calendars = await dav.fetchCalendars();
  } catch (e) {
    const msg = (e as Error).message || "";
    if (/401|unauthori[sz]ed|invalid credentials/i.test(msg)) throw new Error("Identifiants refusés : vérifie l'identifiant Apple et le mot de passe spécifique à l'app.");
    throw new Error(`Connexion impossible au serveur CalDAV (${msg.slice(0, 120) || "erreur inconnue"}).`);
  }
  return calendars.map((cal) => ({
    url: cal.url,
    name: typeof cal.displayName === "string" && cal.displayName ? cal.displayName : "Sans nom",
    color: typeof cal.calendarColor === "string" ? cal.calendarColor : null,
    supportsEvents: !cal.components || cal.components.includes("VEVENT"),
  }));
}

/** Récupère les données iCalendar des événements d'un calendrier sur une période. */
export async function fetchEvents(c: CalDavCredentials, calendarUrl: string, from: Date, to: Date): Promise<string[]> {
  const dav = await client(c);
  const objects = await dav.fetchCalendarObjects({
    calendar: { url: calendarUrl } as DAVCalendar,
    timeRange: { start: from.toISOString(), end: to.toISOString() },
  });
  return objects.map((o) => (typeof o.data === "string" ? o.data : "")).filter(Boolean);
}

export function objectUrl(calendarUrl: string, bookingId: string) {
  return `${calendarUrl.endsWith("/") ? calendarUrl : `${calendarUrl}/`}${bookingId}.ics`;
}

/** Crée ou remplace l'événement (même adresse et même UID : aucun doublon possible). */
export async function putEvent(c: CalDavCredentials, url: string, ics: string): Promise<{ etag: string | null }> {
  const res = await fetch(url, {
    method: "PUT",
    headers: { Authorization: authHeader(c), "Content-Type": "text/calendar; charset=utf-8" },
    body: ics,
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Écriture refusée par le calendrier (${res.status})`);
  return { etag: res.headers.get("etag") };
}

export async function deleteEvent(c: CalDavCredentials, url: string): Promise<void> {
  const res = await fetch(url, {
    method: "DELETE",
    headers: { Authorization: authHeader(c) },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!res.ok && res.status !== 404 && res.status !== 410) throw new Error(`Suppression refusée par le calendrier (${res.status})`);
}

/** Lecture d'un calendrier publié (abonnement ICS, ex. lien public iCloud « webcal:// »). */
export async function fetchIcsFeed(url: string): Promise<string> {
  const target = url.replace(/^webcals?:\/\//i, "https://");
  const parsed = new URL(target);
  const insecureAllowed = process.env.ALLOW_INSECURE_CALENDAR_URLS === "1"; // tests locaux uniquement
  if (parsed.protocol !== "https:" && !(insecureAllowed && parsed.protocol === "http:")) {
    throw new Error("Seules les adresses https:// ou webcal:// sont acceptées.");
  }
  const res = await fetch(parsed, { signal: AbortSignal.timeout(15_000), cache: "no-store", redirect: "follow" });
  if (!res.ok) throw new Error(`Calendrier inaccessible (${res.status})`);
  const text = await res.text();
  if (!text.includes("BEGIN:VCALENDAR")) throw new Error("Le lien ne renvoie pas un calendrier iCalendar.");
  if (text.length > 5_000_000) throw new Error("Calendrier trop volumineux.");
  return text;
}
