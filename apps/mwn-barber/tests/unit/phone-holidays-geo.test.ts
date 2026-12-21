import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { easterSunday, frenchHolidays } from "@/lib/holidays";
import { distanceKm, normalizeCity } from "@/lib/geo";

describe("téléphone", () => {
  it("normalise les numéros français saisis de différentes façons", () => {
    expect(normalizePhone("06 12 34 56 78")).toBe("+33612345678");
    expect(normalizePhone("06.12.34.56.78")).toBe("+33612345678");
    expect(normalizePhone("+33 6 12 34 56 78")).toBe("+33612345678");
    expect(normalizePhone("0033612345678")).toBe("+33612345678");
    expect(normalizePhone("03 81 00 00 00")).toBe("+33381000000");
  });
  it("accepte un numéro étranger au format international (Suisse voisine)", () => {
    expect(normalizePhone("+41 79 123 45 67")).toBe("+41791234567");
  });
  it("refuse les numéros invalides", () => {
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("06 12 34")).toBeNull();
    expect(normalizePhone("abcdefghij")).toBeNull();
  });
  it("affiche les numéros lisiblement", () => {
    expect(formatPhone("+33612345678")).toBe("06 12 34 56 78");
    expect(formatPhone("+41791234567")).toBe("+41 79 123 45 67");
    expect(formatPhone(null)).toBe("");
  });
});

describe("jours fériés", () => {
  it("calcule Pâques", () => {
    expect(easterSunday(2026)).toBe("2026-04-05");
    expect(easterSunday(2027)).toBe("2027-03-28");
    expect(easterSunday(2028)).toBe("2028-04-16");
  });
  it("liste les 11 jours fériés de métropole", () => {
    const h = frenchHolidays(2027);
    expect(h).toHaveLength(11);
    expect(h.map((x) => x.date)).toEqual([
      "2027-01-01", "2027-03-29", "2027-05-01", "2027-05-06", "2027-05-08", "2027-05-17",
      "2027-07-14", "2027-08-15", "2027-11-01", "2027-11-11", "2027-12-25",
    ]);
  });
});

describe("zone de déplacement", () => {
  it("mesure la distance à vol d'oiseau", () => {
    // Pierrefontaine-les-Varans → Besançon : environ 39 km.
    const d = distanceKm({ lat: 47.2215, lng: 6.5383 }, { lat: 47.2380, lng: 6.0243 });
    expect(d).toBeGreaterThan(36);
    expect(d).toBeLessThan(41);
  });
  it("compare les communes sans tenir compte des accents, tirets et abréviations", () => {
    expect(normalizeCity("Pierrefontaine-les-Varans")).toBe(normalizeCity("pierrefontaine les varans"));
    expect(normalizeCity("Saint-Hippolyte")).toBe(normalizeCity("St Hippolyte"));
    expect(normalizeCity("Orchamps-Vennes")).toBe("orchamps vennes");
    expect(normalizeCity("Évillers")).toBe("evillers");
  });
});
