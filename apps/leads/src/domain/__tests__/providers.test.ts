import { describe, expect, it } from "vitest";
import { buildOverpassQuery, mapOsmElements } from "@/domain/providers/osm-map";
import { mapSireneResult, stripPostalTail, type SireneResult } from "@/domain/providers/sirene-map";
import type { OsmTaskParams, SireneTaskParams } from "@/domain/search/plan";

const sp = (o: Partial<SireneTaskParams> = {}): SireneTaskParams => ({ endpoint: "search", query: { code_commune: "25056" }, filter: {}, categories: ["restaurant"], onlyActive: true, ...o });

const result = (o: Partial<SireneResult> = {}): SireneResult => ({
  siren: "123456789",
  nom_complet: "SARL LE BON GOUT (LBG)",
  nom_raison_sociale: "LE BON GOUT",
  activite_principale: "56.10A",
  nature_juridique: "5499",
  etat_administratif: "A",
  statut_diffusion: "O",
  opposition_diffusion_commerciale: false,
  complements: { est_entrepreneur_individuel: false },
  matching_etablissements: [
    {
      siret: "12345678900011",
      adresse: "12 RUE DE LA REPUBLIQUE 25000 BESANCON",
      code_postal: "25000",
      commune: "25056",
      libelle_commune: "BESANCON",
      region: "27",
      latitude: "47.2378",
      longitude: "6.0241",
      activite_principale: "56.10A",
      etat_administratif: "A",
      liste_enseignes: ["LA TABLE DU MARCHE"],
      est_siege: true,
      date_creation: "2015-03-01",
      statut_diffusion_etablissement: "O",
    },
  ],
  ...o,
});

describe("SIRENE → enregistrements normalisés", () => {
  it("transforme un établissement avec provenance et secteur", () => {
    const { records } = mapSireneResult([result()], sp(), "2026-12-20T00:00:00Z");
    expect(records).toHaveLength(1);
    const r = records[0]!;
    expect(r).toMatchObject({
      provider: "sirene",
      siret: "12345678900011",
      siren: "123456789",
      name: "La Table du Marche",
      legalName: "Le Bon Gout",
      nafCode: "56.10A",
      categorySlug: "restaurant",
      postalCode: "25000",
      cityCode: "25056",
      departmentCode: "25",
      adminStatus: "active",
      lat: 47.2378,
      sourceUrl: "https://annuaire-entreprises.data.gouv.fr/etablissement/12345678900011",
    });
    expect(r.addressLine).toBe("12 Rue de la Republique");
    expect(r.phones).toEqual([]); // SIRENE ne publie pas de coordonnées
  });
  it("exclut les unités en opposition à la prospection commerciale", () => {
    const out = mapSireneResult([result({ opposition_diffusion_commerciale: true })], sp(), "");
    expect(out.records).toHaveLength(0);
    expect(out.excluded.opposition).toBe(1);
  });
  it("exclut les unités et établissements à diffusion partielle", () => {
    expect(mapSireneResult([result({ statut_diffusion: "P" })], sp(), "").records).toHaveLength(0);
    const r = result();
    r.matching_etablissements![0]!.statut_diffusion_etablissement = "P";
    expect(mapSireneResult([r], sp(), "").records).toHaveLength(0);
  });
  it("exclut les établissements fermés si demandé", () => {
    const r = result();
    r.matching_etablissements![0]!.etat_administratif = "F";
    expect(mapSireneResult([r], sp(), "").excluded.closed).toBe(1);
    expect(mapSireneResult([r], sp({ onlyActive: false }), "").records[0]?.adminStatus).toBe("closed");
  });
  it("n'utilise le siège que s'il est dans la zone demandée", () => {
    const siege = { ...result().matching_etablissements![0]!, commune: "75101", code_postal: "75001" };
    expect(mapSireneResult([result({ matching_etablissements: [], siege })], sp(), "").records).toHaveLength(0);
  });
  it("filtre au rayon demandé (zone couverte par plusieurs cercles)", () => {
    const params = sp({ endpoint: "near_point", query: {}, filter: { radius: { center: { lat: 48.85, lon: 2.35 }, radiusKm: 10 } } });
    expect(mapSireneResult([result()], params, "").excluded.outside).toBe(1);
  });
  it("retire le code postal et la ville de l'adresse", () => expect(stripPostalTail("3 PLACE DU MARCHE 25000 BESANCON", "25000")).toBe("3 PLACE DU MARCHE"));
});

const op = (o: Partial<OsmTaskParams> = {}): OsmTaskParams => ({ area: { kind: "communes", codes: ["25056"] }, selectors: ['["amenity"="restaurant"]'], filter: {}, categories: ["restaurant"], ...o });

describe("OpenStreetMap", () => {
  it("construit une requête Overpass bornée à la zone", () => {
    const q = buildOverpassQuery(op());
    expect(q).toContain('area["ref:INSEE"="25056"]');
    expect(q).toContain('nwr["amenity"="restaurant"]["name"](area.zone);');
    expect(q).toMatch(/^\[out:json\]\[timeout:\d+\];/);
    expect(q).toContain("out tags center qt");
  });
  it("rayon : rectangle englobant global (index spatial), puis cercle exact à la transformation", () => {
    const area = { kind: "around" as const, lat: 47.2153, lon: 6.554, radiusM: 10000 };
    const q = buildOverpassQuery(op({ area, selectors: ['["shop"]', '["craft"]'] }));
    expect(q).toMatch(/^\[out:json\]\[timeout:\d+\]\[bbox:47\.125\d+,6\.421\d+,47\.305\d+,6\.686\d+\];\(nwr\["shop"\]\["name"\];nwr\["craft"\]\["name"\];\);/);
    expect(q).not.toContain("around");
    const out = mapOsmElements(
      [
        { type: "node", id: 1, lat: 47.22, lon: 6.56, tags: { shop: "bakery", name: "Dans le cercle" } },
        // Coin du rectangle : à ~14 km du centre, hors du cercle de 10 km.
        { type: "node", id: 2, lat: 47.3, lon: 6.68, tags: { shop: "bakery", name: "Coin du rectangle" } },
      ],
      op({ area, selectors: ['["shop"]'], categories: [] }),
      "",
    );
    expect(out.records.map((r) => r.name)).toEqual(["Dans le cercle"]);
    expect(out.excluded.outside).toBe(1);
  });
  it("ignore tout sélecteur qui ne vient pas du catalogue", () => {
    const q = buildOverpassQuery(op({ selectors: ['["amenity"="restaurant"]', '["name"](poly:"0 0");out;'] }));
    expect(q).not.toContain("out;\"");
    expect(q.match(/nwr/g)).toHaveLength(1);
  });
  it("transforme un lieu avec coordonnées, site, réseaux et provenance", () => {
    const { records } = mapOsmElements(
      [
        {
          type: "node",
          id: 42,
          lat: 47.2379,
          lon: 6.0242,
          tags: {
            amenity: "restaurant",
            name: "La Table du Marché",
            "addr:housenumber": "12",
            "addr:street": "Rue de la République",
            "addr:postcode": "25000",
            "addr:city": "Besançon",
            phone: "+33 3 81 12 34 56;03 81 65 43 21",
            website: "https://www.facebook.com/tabledumarche",
            "contact:instagram": "tabledumarche",
          },
        },
      ],
      op(),
      "2026-12-20T00:00:00Z",
    );
    const r = records[0]!;
    expect(r).toMatchObject({ provider: "osm", osmId: "node/42", categorySlug: "restaurant", postalCode: "25000", cityCode: "25056", departmentCode: "25", addressLine: "12 Rue de la République" });
    expect(r.phones).toEqual(["+33381123456", "+33381654321"]);
    expect(r.website).toBeUndefined();
    expect(r.websiteNotOfficial).toEqual({ url: "https://www.facebook.com/tabledumarche", kind: "social" });
    expect(r.socials.map((s) => s.network).sort()).toEqual(["facebook", "instagram"]);
    expect(r.sourceUrl).toBe("https://www.openstreetmap.org/node/42");
  });
  it("ignore les lieux sans nom ou désaffectés", () => {
    const out = mapOsmElements(
      [
        { type: "node", id: 1, lat: 47, lon: 6, tags: { amenity: "restaurant" } },
        { type: "node", id: 2, lat: 47, lon: 6, tags: { "disused:amenity": "restaurant", name: "Ancien" } },
      ],
      op(),
      "",
    );
    expect(out.records).toHaveLength(0);
    expect(out.excluded).toMatchObject({ unnamed: 1, closed: 1 });
  });
  it("utilise le centre des bâtiments (ways)", () => {
    const { records } = mapOsmElements([{ type: "way", id: 7, center: { lat: 47.1, lon: 6.1 }, tags: { amenity: "restaurant", name: "Chez Paul" } }], op(), "");
    expect(records[0]).toMatchObject({ osmId: "way/7", lat: 47.1, lon: 6.1 });
  });
});
