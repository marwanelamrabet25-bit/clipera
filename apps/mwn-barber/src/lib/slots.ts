import { addDaysYmd, hmToMinutes, isoWeekday, localHm, localToInstant, minutesToHm } from "@/lib/time";

export type BusyRange = { kind: "booking" | "block" | "busy"; start: Date; end: Date };
export type OpeningRange = { weekday: number; start: string; end: string };

export type SlotRules = {
  tz: string;
  durationMinutes: number;
  intervalMinutes: number;
  bufferMinutes: number;
  /** Temps de trajet (0 chez MWN BARBER) ajouté avant et après le rendez-vous. */
  travelMinutes: number;
  earliest: Date;
  latest: Date;
};

export type Slot = { start: string; label: string };

/**
 * Créneaux libres d'une journée locale. Mêmes règles que la base (create_public_booking) :
 * - le rendez-vous tient entièrement dans une plage d'ouverture ;
 * - plage occupée = [début − trajet, fin + max(battement, trajet)) sans chevauchement d'un autre rendez-vous ;
 * - présence = [début − trajet, fin + trajet) sans chevauchement d'un blocage ou d'un agenda importé.
 */
export function slotsForDay(ymd: string, opening: OpeningRange[], busy: BusyRange[], rules: SlotRules): Slot[] {
  const weekday = isoWeekday(ymd);
  const ranges = opening.filter((o) => o.weekday === weekday).sort((a, b) => a.start.localeCompare(b.start));
  const out: Slot[] = [];
  const travel = rules.travelMinutes * 60_000;
  const after = Math.max(rules.bufferMinutes, rules.travelMinutes) * 60_000;
  const duration = rules.durationMinutes * 60_000;

  for (const r of ranges) {
    const open = hmToMinutes(r.start);
    const close = hmToMinutes(r.end);
    let m = Math.ceil(open / rules.intervalMinutes) * rules.intervalMinutes;
    for (; m + rules.durationMinutes <= close; m += rules.intervalMinutes) {
      const hm = minutesToHm(m);
      const start = localToInstant(ymd, hm, rules.tz);
      // Heure inexistante (passage à l'heure d'été) : ignorée.
      if (localHm(start, rules.tz) !== hm) continue;
      if (start < rules.earliest || start > rules.latest) continue;
      const s = start.getTime();
      const blockedFrom = s - travel;
      const blockedUntil = s + duration + after;
      const presenceUntil = s + duration + travel;
      const taken = busy.some((b) =>
        b.kind === "booking"
          ? b.start.getTime() < blockedUntil && b.end.getTime() > blockedFrom
          : b.start.getTime() < presenceUntil && b.end.getTime() > blockedFrom,
      );
      if (!taken) out.push({ start: start.toISOString(), label: hm });
    }
  }
  return out;
}

export function slotsForRange(fromYmd: string, days: number, opening: OpeningRange[], busy: BusyRange[], rules: SlotRules) {
  return Array.from({ length: days }, (_, i) => {
    const date = addDaysYmd(fromYmd, i);
    return { date, slots: slotsForDay(date, opening, busy, rules) };
  });
}
