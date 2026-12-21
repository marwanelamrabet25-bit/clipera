import { describe, expect, it } from "vitest";
import { addDaysYmd, isoWeekday, localHm, localMinutes, localToInstant, localYmd, startOfWeekYmd } from "@/lib/time";
import { slotsForDay, type BusyRange, type OpeningRange, type SlotRules } from "@/lib/slots";

const opening: OpeningRange[] = [
  { weekday: 2, start: "09:00", end: "12:30" },
  { weekday: 2, start: "14:00", end: "19:00" },
  { weekday: 7, start: "01:00", end: "04:00" },
];
const rules = (over: Partial<SlotRules> = {}): SlotRules => ({
  tz: "Europe/Paris",
  durationMinutes: 30,
  intervalMinutes: 30,
  bufferMinutes: 0,
  travelMinutes: 0,
  earliest: new Date("2020-01-01T00:00:00Z"),
  latest: new Date("2040-01-01T00:00:00Z"),
  ...over,
});
const labels = (s: { label: string }[]) => s.map((x) => x.label);

describe("heure locale (Europe/Paris)", () => {
  it("convertit en tenant compte de l'heure d'hiver et d'été", () => {
    expect(localToInstant("2027-01-12", "09:00").toISOString()).toBe("2027-01-12T08:00:00.000Z");
    expect(localToInstant("2027-07-13", "09:00").toISOString()).toBe("2027-07-13T07:00:00.000Z");
  });
  it("relit l'heure murale d'un instant", () => {
    const d = new Date("2027-03-28T01:30:00Z"); // 03h30 heure d'été, le jour du changement
    expect(localYmd(d)).toBe("2027-03-28");
    expect(localHm(d)).toBe("03:30");
    expect(localMinutes(d)).toBe(210);
  });
  it("calcule jours de semaine et semaines sans dépendre du fuseau de la machine", () => {
    expect(isoWeekday("2026-12-21")).toBe(1);
    expect(isoWeekday("2026-12-27")).toBe(7);
    expect(addDaysYmd("2027-03-27", 2)).toBe("2027-03-29");
    expect(startOfWeekYmd("2027-01-03")).toBe("2026-12-28");
  });
});

describe("créneaux disponibles", () => {
  it("propose uniquement des rendez-vous qui tiennent dans les plages d'ouverture", () => {
    const s = labels(slotsForDay("2027-01-12", opening, [], rules()));
    expect(s[0]).toBe("09:00");
    expect(s).toContain("12:00");
    expect(s).not.toContain("12:30");
    expect(s).toContain("14:00");
    expect(s.at(-1)).toBe("18:30");
    expect(s).toHaveLength(7 + 10);
  });

  it("ne propose rien un jour fermé", () => {
    expect(slotsForDay("2027-01-11", opening, [], rules())).toEqual([]);
  });

  it("retire les créneaux occupés par un rendez-vous, avec le battement", () => {
    const busy: BusyRange[] = [{ kind: "booking", start: localToInstant("2027-01-12", "10:00"), end: localToInstant("2027-01-12", "10:30") }];
    expect(labels(slotsForDay("2027-01-12", opening, busy, rules()))).not.toContain("10:00");
    expect(labels(slotsForDay("2027-01-12", opening, busy, rules()))).toContain("09:30");
    // 15 min de battement après chaque rendez-vous : 09:30 (fin 10:00 + 15) chevauche 10:00.
    expect(labels(slotsForDay("2027-01-12", opening, busy, rules({ bufferMinutes: 15 })))).not.toContain("09:30");
  });

  it("retire les périodes bloquées et les créneaux occupés d'un agenda importé", () => {
    const busy: BusyRange[] = [
      { kind: "block", start: localToInstant("2027-01-12", "14:00"), end: localToInstant("2027-01-12", "15:00") },
      { kind: "busy", start: localToInstant("2027-01-12", "17:10"), end: localToInstant("2027-01-12", "17:20") },
    ];
    const s = labels(slotsForDay("2027-01-12", opening, busy, rules()));
    expect(s).not.toContain("14:00");
    expect(s).not.toContain("14:30");
    expect(s).toContain("15:00");
    expect(s).not.toContain("17:00");
  });

  it("à domicile, réserve le trajet avant et après", () => {
    const busy: BusyRange[] = [{ kind: "booking", start: localToInstant("2027-01-12", "11:00"), end: localToInstant("2027-01-12", "11:30") }];
    const s = labels(slotsForDay("2027-01-12", opening, busy, rules({ travelMinutes: 20 })));
    expect(s).not.toContain("10:30"); // fin 11:00 + 20 min de trajet
    expect(s).not.toContain("11:30"); // départ à 11:10
    expect(s).toContain("12:00");
    expect(s).toContain("09:00"); // seul le rendez-vous doit tenir dans les horaires, pas le trajet
  });

  it("respecte le délai minimum et l'horizon de réservation", () => {
    const s = labels(slotsForDay("2027-01-12", opening, [], rules({
      earliest: localToInstant("2027-01-12", "15:00"),
      latest: localToInstant("2027-01-12", "16:00"),
    })));
    expect(s).toEqual(["15:00", "15:30", "16:00"]);
  });

  it("gère le passage à l'heure d'été (heure inexistante ignorée) et à l'heure d'hiver", () => {
    const spring = slotsForDay("2027-03-28", opening, [], rules());
    expect(labels(spring)).toEqual(["01:00", "01:30", "03:00", "03:30"]);
    expect(spring[2]!.start).toBe("2027-03-28T01:00:00.000Z");

    const autumn = slotsForDay("2027-10-31", opening, [], rules());
    expect(labels(autumn)).toEqual(["01:00", "01:30", "02:00", "02:30", "03:00", "03:30"]);
    // Chaque créneau correspond à un instant distinct et croissant.
    const t = autumn.map((x) => new Date(x.start).getTime());
    expect([...t].sort((a, b) => a - b)).toEqual(t);
    expect(new Set(t).size).toBe(t.length);
  });
});
