import test from "node:test";
import assert from "node:assert/strict";
import { parisToUtc, parisDate, parisTime, addMonths, addDays, mondayOf, relDay, phoneFr } from "../../src/lib/format.ts";

test("heure de Paris → UTC, été, hiver et jours de changement d'heure", () => {
  const iso = (d: string, t: string) => parisToUtc(d, t).toISOString();
  assert.equal(iso("2027-01-15", "09:30"), "2027-01-15T08:30:00.000Z");
  assert.equal(iso("2027-07-15", "09:30"), "2027-07-15T07:30:00.000Z");
  assert.equal(iso("2027-03-28", "10:00"), "2027-03-28T08:00:00.000Z");
  assert.equal(iso("2027-10-31", "10:00"), "2027-10-31T09:00:00.000Z");
  assert.equal(iso("2027-03-28", "00:30"), "2027-03-27T23:30:00.000Z");
});
test("jour civil parisien juste après minuit", () => {
  assert.equal(parisDate("2027-01-14T23:30:00Z"), "2027-01-15");
  assert.equal(parisTime("2027-07-01T22:15:00Z"), "00:15");
});
test("calculs de dates", () => {
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28"); assert.equal(addDays("2027-02-28", 1), "2027-03-01");
  assert.equal(mondayOf("2027-01-17"), "2027-01-11"); assert.equal(mondayOf("2027-01-18"), "2027-01-18");
  assert.equal(relDay("2027-01-14", "2027-01-15"), "hier"); assert.equal(relDay("2027-01-18", "2027-01-15"), "dans 3 jours");
});
test("téléphones français", () => { assert.equal(phoneFr("+33612345678"), "06 12 34 56 78"); assert.equal(phoneFr("0612345678"), "06 12 34 56 78"); assert.equal(phoneFr("abc"), "abc"); });
test("écart relatif à côté d'une date", async () => { const { fromNow } = await import("../../src/lib/format.ts"); const t = "2026-12-26"; assert.deepEqual(["2026-12-26", "2026-12-27", "2027-01-15", "2026-10-17", "2027-12-26"].map((d) => fromNow(d, t)), ["aujourd’hui", "demain", "dans 20 jours", "il y a 2 mois", "dans 12 mois"]); });
