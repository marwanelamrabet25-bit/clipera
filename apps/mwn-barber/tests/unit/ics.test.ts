import { describe, expect, it } from "vitest";
import { buildCalendar, bookingUid, escapeText, foldLine } from "@/lib/calendar/ics";
import { extractBusy, merge } from "@/lib/calendar/busy";

const iso = (d: Date) => d.toISOString();

describe("génération iCalendar", () => {
  it("échappe les caractères spéciaux", () => {
    expect(escapeText("Coupe, barbe; test\\ok\nligne")).toBe("Coupe\\, barbe\\; test\\\\ok\\nligne");
  });

  it("plie les lignes à 75 octets sans couper un caractère accentué", () => {
    const line = `DESCRIPTION:${"é".repeat(80)}`;
    const folded = foldLine(line);
    const enc = new TextEncoder();
    for (const part of folded.split("\r\n")) expect(enc.encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.split("\r\n").map((p, i) => (i ? p.slice(1) : p)).join("")).toBe(line);
    expect(folded).not.toContain("\uFFFD");
  });

  it("produit un calendrier valide, en UTC, avec un identifiant stable par rendez-vous", () => {
    const ics = buildCalendar(
      [{ uid: bookingUid("abc"), start: new Date("2027-01-12T09:00:00Z"), end: new Date("2027-01-12T09:30:00Z"), summary: "Coupe homme — MWN BARBER" }],
      { name: "MWN BARBER", method: "PUBLISH" },
    );
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("UID:abc@mwn-barber");
    expect(ics).toContain("DTSTART:20270112T090000Z");
    expect(ics).toContain("DTEND:20270112T093000Z");
    expect(ics).toContain("X-WR-CALNAME:MWN BARBER");
    expect(ics.split("\r\n").every((l) => !l.includes("\n"))).toBe(true);
  });
});

const doc = (events: string, extra = "") => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//FR\r\n${extra}${events}END:VCALENDAR\r\n`;
const PARIS_TZ = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Paris",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE", "",
].join("\r\n");
const from = new Date("2027-01-01T00:00:00Z");
const to = new Date("2027-04-30T00:00:00Z");

describe("import des périodes occupées", () => {
  it("ne garde que les horaires, jamais le titre ni le lieu", () => {
    const busy = extractBusy([doc("BEGIN:VEVENT\r\nUID:a\r\nDTSTART:20270112T090000Z\r\nDTEND:20270112T100000Z\r\nSUMMARY:Dentiste\r\nLOCATION:Besançon\r\nEND:VEVENT\r\n")], from, to);
    expect(busy).toEqual([{ start: new Date("2027-01-12T09:00:00Z"), end: new Date("2027-01-12T10:00:00Z") }]);
    expect(JSON.stringify(busy)).not.toContain("Dentiste");
  });

  it("ignore les événements « disponible », annulés, et ceux créés par MWN BARBER", () => {
    const events = [
      "BEGIN:VEVENT\r\nUID:t\r\nDTSTART:20270112T090000Z\r\nDTEND:20270112T100000Z\r\nTRANSP:TRANSPARENT\r\nEND:VEVENT\r\n",
      "BEGIN:VEVENT\r\nUID:c\r\nDTSTART:20270113T090000Z\r\nDTEND:20270113T100000Z\r\nSTATUS:CANCELLED\r\nEND:VEVENT\r\n",
      "BEGIN:VEVENT\r\nUID:x@mwn-barber\r\nDTSTART:20270114T090000Z\r\nDTEND:20270114T100000Z\r\nEND:VEVENT\r\n",
    ].join("");
    expect(extractBusy([doc(events)], from, to)).toEqual([]);
  });

  it("lit les fuseaux, l'heure d'été et les heures flottantes (heure de Paris)", () => {
    const events = [
      "BEGIN:VEVENT\r\nUID:w\r\nDTSTART;TZID=Europe/Paris:20270112T090000\r\nDTEND;TZID=Europe/Paris:20270112T100000\r\nEND:VEVENT\r\n",
      "BEGIN:VEVENT\r\nUID:s\r\nDTSTART;TZID=Europe/Paris:20270413T090000\r\nDTEND;TZID=Europe/Paris:20270413T100000\r\nEND:VEVENT\r\n",
      "BEGIN:VEVENT\r\nUID:f\r\nDTSTART:20270115T140000\r\nDTEND:20270115T150000\r\nEND:VEVENT\r\n",
    ].join("");
    const busy = extractBusy([doc(events, PARIS_TZ)], from, to).map((b) => iso(b.start));
    expect(busy).toEqual(["2027-01-12T08:00:00.000Z", "2027-01-15T13:00:00.000Z", "2027-04-13T07:00:00.000Z"]);
  });

  it("bloque toute la journée pour un événement « journée entière »", () => {
    const busy = extractBusy([doc("BEGIN:VEVENT\r\nUID:d\r\nDTSTART;VALUE=DATE:20270120\r\nDTEND;VALUE=DATE:20270121\r\nEND:VEVENT\r\n")], from, to);
    expect(busy.map((b) => [iso(b.start), iso(b.end)])).toEqual([["2027-01-19T23:00:00.000Z", "2027-01-20T23:00:00.000Z"]]);
  });

  it("développe les répétitions avec leurs exceptions", () => {
    const events = [
      "BEGIN:VEVENT\r\nUID:r\r\nDTSTART;TZID=Europe/Paris:20270105T180000\r\nDTEND;TZID=Europe/Paris:20270105T190000\r\n",
      "RRULE:FREQ=WEEKLY;COUNT=4\r\nEXDATE;TZID=Europe/Paris:20270112T180000\r\nEND:VEVENT\r\n",
      // La 3e occurrence est déplacée d'une heure.
      "BEGIN:VEVENT\r\nUID:r\r\nRECURRENCE-ID;TZID=Europe/Paris:20270119T180000\r\nDTSTART;TZID=Europe/Paris:20270119T200000\r\nDTEND;TZID=Europe/Paris:20270119T210000\r\nEND:VEVENT\r\n",
    ].join("");
    const busy = extractBusy([doc(events, PARIS_TZ)], from, to).map((b) => iso(b.start));
    expect(busy).toEqual(["2027-01-05T17:00:00.000Z", "2027-01-19T19:00:00.000Z", "2027-01-26T17:00:00.000Z"]);
  });

  it("ne garde que la fenêtre demandée et ignore un fichier illisible", () => {
    const events = "BEGIN:VEVENT\r\nUID:o\r\nDTSTART:20261201T090000Z\r\nDTEND:20261201T100000Z\r\nEND:VEVENT\r\n";
    expect(extractBusy([doc(events), "pas un calendrier"], from, to)).toEqual([]);
  });

  it("fusionne les périodes qui se chevauchent", () => {
    const d = (h: number) => new Date(Date.UTC(2027, 0, 12, h));
    expect(merge([{ start: d(9), end: d(11) }, { start: d(10), end: d(12) }, { start: d(14), end: d(15) }])).toEqual([
      { start: d(9), end: d(12) }, { start: d(14), end: d(15) },
    ]);
  });
});
