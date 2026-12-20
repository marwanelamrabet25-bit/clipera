import { describe, expect, it } from "vitest";
import { isOffTargetLegalForm, isOffTargetNaf, LOCAL_CATEGORY_SLUGS, offTargetReason } from "@/domain/categories/target";
import { mapSireneResult, type SireneResult } from "@/domain/providers/sirene-map";

const etab = (siret: string, naf: string) => ({ siret, activite_principale: naf, etat_administratif: "A", code_postal: "25640", libelle_commune: "ROULANS", commune: "25505", latitude: "47.3", longitude: "6.2" });
const result = (siren: string, naf: string, nature: string, name: string): SireneResult => ({
  siren,
  nom_complet: name,
  activite_principale: naf,
  nature_juridique: nature,
  etat_administratif: "A",
  statut_diffusion: "O",
  matching_etablissements: [etab(`${siren}00011`, naf)],
});
const params = { endpoint: "near_point" as const, query: {}, filter: {}, categories: [], onlyActive: true };

describe("cible commerciale", () => {
  it("écarte administrations, associations, SCI et sociétés civiles agricoles", () => {
    for (const code of ["7210", "7346", "9220", "9110", "6540", "6533", "6598", "4110", "8210"]) expect(isOffTargetLegalForm(code)).toBe(true);
    for (const code of ["1000", "5499", "5710", "5720", "6585", "5485"]) expect(isOffTargetLegalForm(code)).toBe(false);
  });
  it("écarte les activités hors cible, sauf si un secteur choisi les demande", () => {
    for (const naf of ["68.20B", "85.20Z", "84.11Z", "94.99Z", "01.41Z", "64.20Z", "70.10Z", "35.11Z", "47.99A"]) expect(isOffTargetNaf(naf)).toBe(true);
    for (const naf of ["56.10A", "96.02A", "43.22A", "47.76Z", "68.31Z", "85.53Z"]) expect(isOffTargetNaf(naf)).toBe(false);
    expect(offTargetReason("01.41Z", "1000", [])).not.toBeNull();
    expect(offTargetReason("01.41Z", "1000", ["producteur"])).toBeNull();
  });
  it("l'univers local ne contient ni industrie ni restauration collective", () => {
    expect(LOCAL_CATEGORY_SLUGS).toContain("restaurant");
    expect(LOCAL_CATEGORY_SLUGS).toContain("plombier");
    expect(LOCAL_CATEGORY_SLUGS).not.toContain("industrie_metal");
    expect(LOCAL_CATEGORY_SLUGS).not.toContain("cafeteria");
  });
  it("SIRENE : école, mairie, association et SCI sont écartées, le coiffeur est gardé", () => {
    const out = mapSireneResult(
      [
        result("111111111", "85.20Z", "7210", "Ecole Elementaire"),
        result("222222222", "84.11Z", "7210", "Commune de Roulans"),
        result("333333333", "93.12Z", "9220", "Amicale Sportive"),
        result("444444444", "68.20B", "6540", "SCI du Lac"),
        result("555555555", "96.02A", "1000", "Au Salon de Laura"),
      ],
      params,
      "2026-12-20T00:00:00Z",
    );
    expect(out.records.map((r) => r.name)).toEqual(["Au Salon de Laura"]);
    expect(out.excluded.offTarget).toBe(4);
  });
});
