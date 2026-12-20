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
  it("ville : une tâche OSM (en premier, elle apporte les téléphones) et une tâche SIRENE (codes NAF)", () => {
    const { tasks } = planSearch(parse({ area: { mode: "city", communes: [besancon] }, categories: ["restaurant"] }));
    expect(tasks.map((t) => t.provider)).toEqual(["osm", "sirene"]);
    const s = tasks[1]!;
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

describe("« Tous les commerces & artisans locaux »", () => {
  const local = () => planSearch(parse({ area: { mode: "radius", center: { lat: 47.2153, lon: 6.554, label: "Pierrefontaine-les-Varans" }, radiusKm: 10 }, allActivities: true }));
  const nafOf = (tasks: ReturnType<typeof local>["tasks"]) => tasks.flatMap((t) => (t.provider === "sirene" ? (t.params.query.activite_principale ?? "").split(",") : []));

  it("n'interroge jamais tout le registre : chaque tâche SIRENE porte des codes NAF", () => {
    const { tasks } = local();
    const sirene = tasks.filter((t) => t.provider === "sirene");
    expect(sirene.length).toBeGreaterThan(1);
    for (const t of sirene) if (t.provider === "sirene") expect(t.params.query.activite_principale).toMatch(/^\d{2}\.\d{2}[A-Z](,\d{2}\.\d{2}[A-Z])*$/);
  });
  it("couvre commerces et artisans, sans SCI, écoles, administrations ni agriculture", () => {
    const codes = nafOf(local().tasks);
    for (const c of ["56.10A", "96.02A", "47.76Z", "43.22A", "45.20A", "10.71C"]) expect(codes).toContain(c);
    for (const c of ["68.20B", "68.20A", "85.20Z", "84.11Z", "94.99Z", "01.41Z", "64.20Z", "70.10Z", "35.11Z"]) expect(codes).not.toContain(c);
  });
  it("retire du périmètre les secteurs exclus", () => {
    const { tasks } = planSearch(parse({ area: { mode: "city", communes: [besancon] }, allActivities: true, excludedCategories: ["coiffeur"] }));
    expect(nafOf(tasks)).not.toContain("96.02A");
    const osm = tasks.find((t) => t.provider === "osm");
    if (osm?.provider !== "osm") throw new Error();
    expect(osm.params.excludedCategories).toEqual(["coiffeur"]);
  });
  it("OSM : pas de bureaux administratifs ni d'équipements publics dans les sélecteurs génériques", () => {
    const osm = local().tasks.find((t) => t.provider === "osm");
    if (osm?.provider !== "osm") throw new Error();
    expect(osm.params.selectors).not.toContain('["office"]');
    expect(osm.params.selectors.join(" ")).not.toMatch(/\b(school|kindergarten|townhall|government|childcare)\b/);
  });
});
