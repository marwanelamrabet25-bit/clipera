import { describe, expect, it } from "vitest";
import { deriveWebsiteStatus, emptyCompanyRow, finalizeRow, mergeRecordIntoRow } from "@/domain/companies/merge";
import type { NormalizedRecord } from "@/domain/companies/types";

const now = "2026-12-20T10:00:00.000Z";
const sirene: NormalizedRecord = {
  provider: "sirene", externalId: "12345678900011", sourceUrl: "", fetchedAt: now, siret: "12345678900011", siren: "123456789",
  name: "La Table du Marche", legalName: "Le Bon Gout", brandName: "La Table du Marche", nafCode: "56.10A", categorySlug: "restaurant", categoryLabel: "Restaurants",
  addressLine: "12 Rue de la Republique", postalCode: "25000", city: "Besancon", cityCode: "25056", departmentCode: "25", lat: 47.2378, lon: 6.0241,
  adminStatus: "active", phones: [], emails: [], socials: [], payload: {},
};
const osm: NormalizedRecord = {
  provider: "osm", externalId: "node/42", sourceUrl: "", fetchedAt: now, osmId: "node/42", name: "La Table du Marché",
  addressLine: "12 Rue de la République", postalCode: "25000", lat: 47.23795, lon: 6.02415, adminStatus: "unknown",
  phones: ["+33381123456"], emails: [], socials: [{ network: "instagram", url: "https://www.instagram.com/tdm", handle: "tdm" }],
  website: { url: "https://latabledumarche.fr", domain: "latabledumarche.fr" }, payload: {},
};

describe("fusion par champ", () => {
  it("SIRENE puis OSM : identité légale conservée, position et enseigne OSM, coordonnées ajoutées", () => {
    const a = mergeRecordIntoRow(emptyCompanyRow("x", now), sirene, now);
    const b = mergeRecordIntoRow(a, osm, now);
    expect(b).toMatchObject({ siret: "12345678900011", osm_id: "node/42", legal_name: "Le Bon Gout", naf_code: "56.10A", admin_status: "active", name: "La Table du Marché", latitude: 47.23795, address_line: "12 Rue de la Republique", phone: "+33381123456", website_domain: "latabledumarche.fr" });
  });
  it("OSM puis SIRENE : l'adresse officielle et l'état administratif sont repris, l'enseigne reste", () => {
    const a = mergeRecordIntoRow(emptyCompanyRow("x", now), osm, now);
    const b = mergeRecordIntoRow(a, sirene, now);
    expect(b).toMatchObject({ name: "La Table du Marché", address_line: "12 Rue de la Republique", admin_status: "active", latitude: 47.23795, siret: "12345678900011" });
  });
  it("une absence d'information n'efface jamais une valeur", () => {
    const a = mergeRecordIntoRow(emptyCompanyRow("x", now), osm, now);
    const b = mergeRecordIntoRow(a, { ...osm, phones: [], website: undefined }, now);
    expect(b.phone).toBe("+33381123456");
    expect(b.website_url).toBe("https://latabledumarche.fr");
  });
});

describe("statut du site", () => {
  it("SIRENE seul : inconnu (le registre ne publie pas les sites)", () => expect(deriveWebsiteStatus({ website_url: null, website_status: "unknown" }, ["sirene"])).toBe("unknown"));
  it("OSM consulté sans site : aucun site trouvé (pas une absence prouvée)", () => expect(deriveWebsiteStatus({ website_url: null, website_status: "unknown" }, ["sirene", "osm"])).toBe("none_found"));
  it("site connu non analysé : trouvé ; statut mesuré conservé", () => {
    expect(deriveWebsiteStatus({ website_url: "https://a.fr", website_status: "none_found" }, ["osm"])).toBe("found");
    expect(deriveWebsiteStatus({ website_url: "https://a.fr", website_status: "unreachable" }, ["osm"])).toBe("unreachable");
  });
  it("finalizeRow calcule compteurs et score", () => {
    const r = finalizeRow(mergeRecordIntoRow(emptyCompanyRow("x", now), osm, now), { sources: ["osm"], socialNetworks: ["instagram"], audit: null, websiteIsSocialOnly: false, now: new Date(now) });
    expect(r).toMatchObject({ website_status: "found", has_phone: true, social_count: 1 });
    expect(r.score).toBeGreaterThan(0);
    expect((r.score_details as { reasons: unknown[] }).reasons.length).toBeGreaterThan(0);
  });
});
