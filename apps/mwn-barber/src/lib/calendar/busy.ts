import ICAL from "ical.js";
import { localToInstant } from "@/lib/time";

export type BusyInterval = { start: Date; end: Date };

/** Heure ical.js → instant. Les heures « flottantes » (sans fuseau) sont lues en heure de Paris. */
function toInstant(t: ICAL.Time): Date {
  if (t.isDate) {
    const ymd = `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;
    return localToInstant(ymd, "00:00");
  }
  const zone = t.zone?.tzid;
  if (!zone || zone === "floating") {
    const ymd = `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;
    const hm = `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}`;
    return localToInstant(ymd, hm);
  }
  return t.toJSDate();
}

/**
 * Extrait d'un ou plusieurs fichiers iCalendar les seules périodes occupées dans [from, to).
 * Ignorés : événements « disponible » (TRANSP:TRANSPARENT), annulés, et ceux créés par MWN BARBER.
 * Les répétitions (RRULE) et leurs exceptions sont développées. Aucun titre ni détail n'est conservé.
 */
export function extractBusy(icsDocuments: string[], from: Date, to: Date): BusyInterval[] {
  const out: BusyInterval[] = [];
  for (const doc of icsDocuments) {
    let root: ICAL.Component;
    try {
      root = new ICAL.Component(ICAL.parse(doc));
    } catch {
      continue;
    }
    for (const tz of root.getAllSubcomponents("vtimezone")) {
      try {
        ICAL.TimezoneService.register(tz);
      } catch {
        // Fuseau déjà connu ou illisible : ignoré.
      }
    }
    const events = root.getAllSubcomponents("vevent");
    const byUid = new Map<string, { master?: ICAL.Component; exceptions: ICAL.Component[] }>();
    for (const ev of events) {
      const uid = String(ev.getFirstPropertyValue("uid") ?? Math.random());
      const entry = byUid.get(uid) ?? { exceptions: [] };
      if (ev.hasProperty("recurrence-id")) entry.exceptions.push(ev);
      else entry.master = ev;
      byUid.set(uid, entry);
    }

    for (const [uid, { master, exceptions }] of byUid) {
      if (uid.endsWith("@mwn-barber")) continue;
      const consider = (comp: ICAL.Component) => {
        const transp = String(comp.getFirstPropertyValue("transp") ?? "OPAQUE").toUpperCase();
        const status = String(comp.getFirstPropertyValue("status") ?? "").toUpperCase();
        return transp !== "TRANSPARENT" && status !== "CANCELLED";
      };
      if (!master) {
        // Exceptions orphelines : traitées comme des événements simples.
        for (const ex of exceptions) {
          if (!consider(ex)) continue;
          const e = new ICAL.Event(ex);
          push(out, toInstant(e.startDate), toInstant(e.endDate ?? e.startDate), from, to);
        }
        continue;
      }
      const event = new ICAL.Event(master, { exceptions });
      if (!event.isRecurring()) {
        if (!consider(master)) continue;
        push(out, toInstant(event.startDate), toInstant(event.endDate ?? event.startDate), from, to);
        continue;
      }
      const it = event.iterator();
      let guard = 0;
      for (let next = it.next(); next && guard < 20000; next = it.next(), guard++) {
        const details = event.getOccurrenceDetails(next);
        const start = toInstant(details.startDate);
        if (start >= to) break;
        const comp = details.item.component;
        if (!consider(comp)) continue;
        push(out, start, toInstant(details.endDate), from, to);
      }
    }
  }
  return merge(out);
}

function push(out: BusyInterval[], start: Date, end: Date, from: Date, to: Date) {
  if (!(end > start)) end = new Date(start.getTime() + 60_000);
  if (end <= from || start >= to) return;
  out.push({ start, end });
}

/** Fusionne les périodes qui se chevauchent (moins de lignes, aucune information supplémentaire). */
export function merge(intervals: BusyInterval[]): BusyInterval[] {
  const sorted = [...intervals].sort((a, b) => a.start.getTime() - b.start.getTime());
  const res: BusyInterval[] = [];
  for (const i of sorted) {
    const last = res[res.length - 1];
    if (last && i.start <= last.end) {
      if (i.end > last.end) last.end = i.end;
    } else {
      res.push({ start: new Date(i.start), end: new Date(i.end) });
    }
  }
  return res;
}
