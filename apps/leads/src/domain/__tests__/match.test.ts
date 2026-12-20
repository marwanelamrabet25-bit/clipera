import { describe, expect, it } from "vitest";
import { matchRecord } from "@/domain/companies/match";
import type { MatchCandidate, NormalizedRecord } from "@/domain/companies/types";

const rec = (o: Partial<NormalizedRecord>): NormalizedRecord => ({
  provider: "osm",
  externalId: "node/1",
  sourceUrl: "",
  fetchedAt: "",
  name: "Boulangerie Dupont",
  adminStatus: "unknown",
  phones: [],
  emails: [],
  socials: [],
  payload: {},
  ...o,
});
const cand = (o: Partial<MatchCandidate>): MatchCandidate => ({
  id: "c1",
  siret: null,
  osm_id: null,
  name: "Boulangerie Dupont",
  legal_name: null,
  brand_name: null,
  address_normalized: "",
  postal_code: null,
  city_code: null,
  latitude: null,
  longitude: null,
  website_domain: null,
  phone: null,
  ...o,
});

describe("résolution d'identité", () => {
  it("SIRET identique : fusion", () => {
    expect(matchRecord(rec({ provider: "sirene", siret: "12345678900011" }), [cand({ siret: "12345678900011" })])).toMatchObject({ type: "match", rule: "siret" });
  });
  it("identifiant OSM identique : fusion", () => {
    expect(matchRecord(rec({ osmId: "node/1" }), [cand({ osm_id: "node/1" })])).toMatchObject({ type: "match", rule: "osm_id" });
  });
  it("deux SIRET différents ne sont jamais fusionnés, même nom et même lieu", () => {
    const r = matchRecord(rec({ provider: "sirene", siret: "11111111100011", lat: 47.24, lon: 6.02 }), [cand({ siret: "22222222200022", latitude: 47.24, longitude: 6.02 })]);
    expect(r.type).toBe("none");
  });
  it("même téléphone et même code postal : fusion", () => {
    const r = matchRecord(rec({ phones: ["+33381123456"], postalCode: "25000" }), [cand({ phone: "+33381123456", postal_code: "25000" })]);
    expect(r).toMatchObject({ type: "match", rule: "phone" });
  });
  it("même domaine et même lieu : fusion ; domaine d'hébergement partagé : non", () => {
    const site = { url: "https://dupont.fr", domain: "dupont.fr" };
    expect(matchRecord(rec({ website: site, lat: 47.24, lon: 6.02 }), [cand({ website_domain: "dupont.fr", latitude: 47.2401, longitude: 6.0201 })])).toMatchObject({ rule: "domain" });
    const shared = { url: "https://x.wixsite.com/dupont", domain: "x.wixsite.com" };
    expect(matchRecord(rec({ name: "Autre", website: shared, lat: 47.24, lon: 6.02 }), [cand({ website_domain: "x.wixsite.com", latitude: 47.25, longitude: 6.03 })]).type).toBe("none");
  });
  it("même adresse avec numéro et noms compatibles : fusion", () => {
    const r = matchRecord(rec({ addressLine: "12 rue de la Gare", postalCode: "25000" }), [cand({ address_normalized: "12 rue de la gare 25000" })]);
    expect(r).toMatchObject({ type: "match", rule: "address" });
  });
  it("nom très proche à quelques mètres : fusion", () => {
    const r = matchRecord(rec({ lat: 47.2378, lon: 6.0241 }), [cand({ name: "BOULANGERIE DUPONT", latitude: 47.2379, longitude: 6.0242 })]);
    expect(r).toMatchObject({ type: "match", rule: "name_location" });
  });
  it("nom proche à 300 m : jamais fusionné, signalé comme doublon possible", () => {
    const r = matchRecord(rec({ lat: 47.2378, lon: 6.0241 }), [cand({ name: "Boulangerie Dupont Fils", latitude: 47.2405, longitude: 6.0241 })]);
    expect(r.type).toBe("uncertain");
  });
  it("nom proche seul, sans localisation commune : aucune fusion", () => {
    const r = matchRecord(rec({ lat: 47.2378, lon: 6.0241 }), [cand({ latitude: 48.85, longitude: 2.35 })]);
    expect(r.type).toBe("none");
  });
});
