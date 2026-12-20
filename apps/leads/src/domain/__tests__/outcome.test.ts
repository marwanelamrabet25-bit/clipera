import { describe, expect, it } from "vitest";
import { jobOutcome } from "@/domain/search/outcome";
import { SearchParams } from "@/domain/search/params";
import { planSearch } from "@/domain/search/plan";

const ok = (provider: string) => ({ provider, status: "done", last_error: null });
const ko = (provider: string, err = "Service indisponible") => ({ provider, status: "error", last_error: err });
const LABELS = { sirene: "SIRENE", osm: "OpenStreetMap" };
const base = { capped: false, limits: [] as string[] };

describe("statut final d'une recherche", () => {
  it("toutes les tâches réussies → terminée", () => {
    const r = jobOutcome([ok("sirene"), ok("osm")], base, LABELS);
    expect(r.status).toBe("completed");
    expect(r.notes).toEqual([]);
    expect(r.errorMessage).toBeNull();
  });

  it("une source en échec, l'autre réussie → partielle, erreur signalée et résultats conservés", () => {
    const r = jobOutcome([ok("sirene"), ok("sirene"), ko("osm", "HTTP 504")], base, LABELS);
    expect(r.status).toBe("partial");
    expect(r.notes).toHaveLength(1);
    expect(r.notes[0]).toContain("OpenStreetMap : 1 zone(s)");
    expect(r.notes[0]).toContain("HTTP 504");
    expect(r.notes[0]).toContain("Les résultats des autres sources sont conservés.");
    expect(r.errorMessage).toBeNull();
  });

  it("toutes les sources en échec → en erreur, sans prétendre conserver des résultats", () => {
    const r = jobOutcome([ko("sirene"), ko("osm")], base, LABELS);
    expect(r.status).toBe("error");
    expect(r.notes).toHaveLength(2);
    expect(r.notes.join(" ")).not.toContain("conservés");
    expect(r.errorMessage).toMatch(/Toutes les sources ont échoué/);
  });

  it("plafond de résultats atteint → partielle", () => {
    expect(jobOutcome([ok("sirene")], { capped: true, limits: [] }).status).toBe("partial");
  });

  it("pagination tronquée signalée → partielle", () => {
    expect(jobOutcome([ok("sirene")], { capped: false, limits: ["Seules les 400 premières ont été parcourues."] }).status).toBe("partial");
  });

  it("les échecs d'analyse de site ne changent pas le statut mais sont signalés", () => {
    const r = jobOutcome([ok("sirene"), ko("website"), ko("website")], base, LABELS);
    expect(r.status).toBe("completed");
    expect(r.notes).toEqual(["Analyse des sites : 2 analyse(s) n'ont pas abouti."]);
  });

  it("aucune tâche de collecte (cas limite) → terminée sans erreur", () => {
    expect(jobOutcome([], base).status).toBe("completed");
  });

  it("source demandée non interrogée (communes du code postal non résolues) → partielle", () => {
    const plan = planSearch(SearchParams.parse({ area: { mode: "postal_code", postalCodes: ["42600"], communes: [] }, categories: ["restaurant"] }));
    expect(plan.tasks.map((t) => t.provider)).toEqual(["sirene"]);
    expect(jobOutcome([ok("sirene")], { capped: false, limits: plan.limits }).status).toBe("partial");
  });

  it("référentiel des communes injoignable (message du moteur) → partielle", () => {
    const limits = ["Référentiel des communes indisponible (Fournisseur injoignable.) : OpenStreetMap n'a pas été interrogé pour ces codes postaux."];
    expect(jobOutcome([ok("sirene")], { capped: false, limits }).status).toBe("partial");
  });

  it("limite purement informative → reste terminée", () => {
    expect(jobOutcome([ok("sirene")], { capped: false, limits: ["Les exclusions de secteurs sont appliquées après récupération des résultats."] }).status).toBe("completed");
  });
});
