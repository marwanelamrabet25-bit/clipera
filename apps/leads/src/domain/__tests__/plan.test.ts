import { describe, expect, it } from "vitest";
import { SearchParams } from "@/domain/search/params";
import { planSearch } from "@/domain/search/plan";

const parse = (o: unknown) => SearchParams.parse(o);
const besancon = { code: "25056", name: "Besançon", postalCodes: ["25000"], lat: 47.24, lon: 6.02 };

describe("validation des paramètres", () => {
  it("exige un secteur, un mot-clé ou « toutes activités »", () => {
    expect(SearchParams.safeParse({ area: { mode: "city", communes: [besancon] } }).success).toBe(false);
  });
  it("refuse un secteur inconnu", () => {
    expect(SearchParams.safeParse({ area: { mode: "city", communes: [besancon] }, categories: ["licornes"] }).success).toBe(false);
  });
  it("refuse « toutes activités » sur la France entière", () => {
    expect(SearchParams.safeParse({ area: { mode: "france" }, allActivities: true }).success).toBe(false);
  });
  it("refuse un mot-clé en forme de SIRET (recherche directe qui ignorerait la zone)", () => {
    expect(SearchParams.safeParse({ area: { mode: "city", communes: [besancon] }, keyword: "12345678900011" }).success).toBe(false);
  });
  it("refuse un mot-clé avec des caractères d'injection", () => {
    expect(SearchParams.safeParse({ area: { mode: "city", communes: [besancon] }, keyword: 'a"]; out;' }).success).toBe(false);
  });
});

describe("découpage des recherches", () => {
  it("ville : une tâche SIRENE (codes NAF) et une tâche OSM", () => {
    const { tasks } = planSearch(parse({ area: { mode: "city", communes: [besancon] }, categories: ["restaurant"] }));
    expect(tasks.map((t) => t.provider)).toEqual(["sirene", "osm"]);
    const s = tasks[0]!;
    if (s.provider !== "sirene") throw new Error();
    expect(s.params.query).toMatchObject({ code_commune: "25056", activite_principale: "56.10A", etat_administratif: "A" });
  });
  it("Paris : recherche SIRENE par arrondissements", () => {
    const { tasks } = planSearch(parse({ area: { mode: "city", communes: [{ code: "75056", name: "Paris" }] }, categories: ["coiffeur"] }));
    const codes = tasks.filter((t) => t.provider === "sirene").flatMap((t) => (t.provider === "sirene" ? t.params.query.code_commune!.split(",") : []));
    expect(codes).toHaveLength(20);
    expect(codes).toContain("75101");
    expect(codes).not.toContain("75056");
  });
  it("France entière : une tâche par département et par source", () => {
    const { tasks, limits } = planSearch(parse({ area: { mode: "france" }, categories: ["menuisier"] }));
    expect(tasks.filter((t) => t.provider === "sirene")).toHaveLength(96);
    expect(tasks.filter((t) => t.provider === "osm")).toHaveLength(96);
    expect(limits.some((l) => /96 départements/.test(l))).toBe(true);
  });
  it("France avec outre-mer : 101 départements", () => {
    const { tasks } = planSearch(parse({ area: { mode: "france", includeOverseas: true }, categories: ["menuisier"], providers: ["sirene"] }));
    expect(tasks).toHaveLength(101);
  });
  it("rayon de 80 km : couverture par plusieurs cercles de 50 km max et filtre à 80 km", () => {
    const { tasks, limits } = planSearch(parse({ area: { mode: "radius", center: { lat: 47.24, lon: 6.02, label: "Besançon" }, radiusKm: 80 }, categories: ["garage"], providers: ["sirene"] }));
    expect(tasks.length).toBeGreaterThan(1);
    for (const t of tasks) {
      if (t.provider !== "sirene") continue;
      expect(Number(t.params.query.radius)).toBeLessThanOrEqual(50);
      expect(t.params.filter.radius?.radiusKm).toBe(80);
    }
    expect(limits.length).toBeGreaterThan(0);
  });
  it("secteur absent d'OSM : limite annoncée", () => {
    const { limits } = planSearch(parse({ area: { mode: "city", communes: [besancon] }, categories: ["demenagement", "restaurant"] }));
    expect(limits.join(" ")).toMatch(/OpenStreetMap ne référence pas de manière fiable : Déménagement/);
  });
  it("exclusions : codes NAF des secteurs exclus retirés", () => {
    const { tasks } = planSearch(parse({ area: { mode: "city", communes: [besancon] }, categories: ["restaurant", "restauration_rapide"], excludedCategories: ["restauration_rapide"], providers: ["sirene"] }));
    const t = tasks[0]!;
    if (t.provider !== "sirene") throw new Error();
    expect(t.params.query.activite_principale).toBe("56.10A");
  });
  it("une seule source demandée : aucune tâche pour l'autre", () => {
    const { tasks } = planSearch(parse({ area: { mode: "department", departments: ["25"] }, categories: ["plombier"], providers: ["osm"] }));
    expect(tasks.every((t) => t.provider === "osm")).toBe(true);
  });
});
