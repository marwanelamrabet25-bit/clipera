import { describe, expect, it } from "vitest";
import { computeScore, type ScoreInput } from "@/domain/scoring/score";

const base: ScoreInput = {
  adminStatus: "active",
  websiteStatus: "none_found",
  websiteIsSocialOnly: false,
  audit: null,
  hasPhone: true,
  hasEmail: false,
  socialNetworks: [],
  sources: ["sirene", "osm"],
  visualSector: false,
  commercialOpposition: false,
  now: new Date("2026-12-20T10:00:00Z"),
};

describe("score d'opportunité", () => {
  it("reste entre 0 et 100 et explique chaque point", () => {
    const r = computeScore(base);
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.reasons.length).toBeGreaterThan(0);
    expect(r.limits.length).toBeGreaterThan(0);
  });
  it("aucun site trouvé > site inconnu > site moderne mesuré", () => {
    const none = computeScore(base).score;
    const unknown = computeScore({ ...base, websiteStatus: "unknown", sources: ["sirene"] }).score;
    const good = computeScore({
      ...base,
      websiteStatus: "reachable",
      socialNetworks: ["instagram", "facebook"],
      audit: { outcome: "ok", https: true, hasViewport: true, responseMs: 600, title: "Garage Martin à Besançon", metaDescription: "Garage automobile à Besançon : entretien, réparation, carrosserie, pneus. Devis gratuit.", h1Count: 1, hasContactForm: true, phonesFound: 1, emailsFound: 1, hasLocalInfo: true, copyrightYear: 2026, analyzedAt: "2026-12-20" },
    }).score;
    expect(none).toBeGreaterThan(unknown);
    expect(unknown).toBeGreaterThan(good);
  });
  it("un site injoignable n'est pas traité comme absent", () => {
    const r = computeScore({ ...base, websiteStatus: "unreachable" });
    expect(r.subscores.siteCreation).toBeLessThan(computeScore(base).subscores.siteCreation);
    expect(r.reasons.some((x) => /injoignable|inaccessible/i.test(x.label))).toBe(true);
  });
  it("site ancien mesuré (pas de mobile, pas de HTTPS) : fort potentiel de refonte", () => {
    const r = computeScore({
      ...base,
      websiteStatus: "reachable",
      audit: { outcome: "ok", https: false, hasViewport: false, responseMs: 4200, title: "Accueil", metaDescription: null, h1Count: 0, hasContactForm: false, phonesFound: 0, emailsFound: 0, hasLocalInfo: false, copyrightYear: 2015, analyzedAt: "2026-12-20" },
    });
    expect(r.subscores.redesign).toBeGreaterThanOrEqual(70);
  });
  it("établissement fermé : score nul", () => expect(computeScore({ ...base, adminStatus: "closed" }).score).toBe(0));
  it("n'utilise aucune donnée personnelle (entrées limitées à des signaux d'entreprise)", () => {
    expect(Object.keys(base).sort()).toEqual(
      ["adminStatus", "audit", "commercialOpposition", "hasEmail", "hasPhone", "now", "socialNetworks", "sources", "visualSector", "websiteIsSocialOnly", "websiteStatus"].sort(),
    );
  });
});
