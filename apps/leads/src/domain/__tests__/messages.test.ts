import { describe, expect, it } from "vitest";
import { buildCompanyFacts, factsToPrompt } from "@/domain/messages/facts";
import { MessageRequest, type Sender } from "@/domain/messages/options";
import { generateTemplateMessage, pickObservation } from "@/domain/messages/templates";
import { parseSearchText } from "@/domain/search/nl";

const baseCompany = {
  id: "c1",
  name: "Le Petit Bouchon",
  brand_name: "Le Petit Bouchon",
  legal_name: "SARL BOUCHON",
  siret: "12345678900011",
  siren: "123456789",
  naf_code: "56.10A",
  naf_label: "Restauration traditionnelle",
  category_slug: "restaurant",
  category_label: "Restaurants",
  address_line: "3 rue Mercière",
  postal_code: "69002",
  city: "Lyon",
  department_code: "69",
  admin_status: "active",
  creation_date: "2015-03-01",
  is_headquarters: true,
  employee_range: null,
  website_url: null,
  website_domain: null,
  website_status: "none_found",
  commercial_opposition: false,
  score: 72,
  score_site_creation: 75,
  score_redesign: 0,
  score_social: 40,
  score_seo: 30,
  score_details: { reasons: [{ code: "no_website_found", label: "Aucun site officiel identifié", effect: "plus" }] },
};

const sender: Sender = { agencyName: "Web Pro Agency", senderName: "Alex Martin", senderRole: "Consultant", senderPhone: "", senderEmail: "", signature: "" };

describe("faits vérifiés", () => {
  it("liste les faits avec leur source et les inconnues, sans valeurs de contact", () => {
    const f = buildCompanyFacts({
      company: baseCompany,
      sources: [{ provider: "sirene", last_verified_at: "2026-12-01T10:00:00Z" }],
      contacts: [{ kind: "phone", source: "osm", status: "unverified", last_verified_at: "2026-12-01T10:00:00Z" }],
    });
    expect(f.hasPhone).toBe(true);
    expect(f.hasEmail).toBe(false);
    expect(f.unknowns).toContain("E-mail");
    expect(f.facts.find((x) => x.key === "naf")?.source).toBe("SIRENE");
    const prompt = factsToPrompt(f);
    expect(prompt).toContain("Téléphone : Disponible");
    expect(prompt).not.toMatch(/0[1-9]\d{8}/);
    expect(prompt).toContain("DONNÉES NON TROUVÉES");
  });

  it("marque l'opposition à la prospection", () => {
    const f = buildCompanyFacts({ company: { ...baseCompany, commercial_opposition: true } });
    expect(f.doNotContact).toBe(true);
  });
});

describe("générateur de messages (modèles)", () => {
  const req = (over: Partial<MessageRequest>) => MessageRequest.parse({ channel: "email", service: "site_vitrine", ...over });

  it("s'appuie sur l'absence de site réellement constatée", () => {
    const f = buildCompanyFacts({ company: baseCompany });
    const m = generateTemplateMessage(f, req({}), sender);
    expect(m.subject).toContain("Le Petit Bouchon");
    expect(m.body).toContain("je n'ai pas trouvé de site internet".replace(/^j/, "J"));
    expect(m.body).toContain("STOP");
    expect(m.body).toContain("Alex Martin");
    expect(m.factsUsed.length).toBe(1);
  });

  it("utilise les constats de l'analyse du site pour une refonte", () => {
    const f = buildCompanyFacts({
      company: { ...baseCompany, website_url: "http://bouchon.fr", website_domain: "bouchon.fr", website_status: "reachable" },
      audit: {
        analyzed_at: "2026-12-10T10:00:00Z",
        outcome: "ok",
        positives: [],
        issues: [{ code: "no_viewport", label: "Pas de balise viewport", severity: "high" }],
        copyright_year: null,
        response_ms: 800,
      },
    });
    expect(pickObservation(f, "refonte")?.factKey).toBe("audit_no_viewport");
    const m = generateTemplateMessage(f, req({ service: "refonte", length: "long" }), sender);
    expect(m.body).toContain("smartphone");
    expect(m.body).toContain("Concrètement");
    expect(m.warnings.some((w) => w.includes("e-mail"))).toBe(true);
  });

  it("n'invente aucun constat quand rien n'est connu", () => {
    const f = buildCompanyFacts({ company: { ...baseCompany, website_status: "unknown" } });
    expect(pickObservation(f, "site_vitrine")).toBeNull();
    const m = generateTemplateMessage(f, req({}), sender);
    expect(m.factsUsed).toEqual([]);
    expect(m.body).not.toContain("je n'ai pas trouvé de site");
  });

  it("produit un script d'appel structuré avec objections", () => {
    const f = buildCompanyFacts({ company: baseCompany });
    const m = generateTemplateMessage(f, req({ channel: "phone" }), sender);
    expect(m.subject).toBeNull();
    expect(m.body).toContain("SCRIPT D'APPEL");
    expect(m.body).toContain("Objections");
    expect(m.warnings.some((w) => w.includes("téléphone"))).toBe(true);
  });

  it("propose de ne plus relancer dans une relance", () => {
    const f = buildCompanyFacts({ company: baseCompany, prospect: { last_contact_at: "2026-12-01T10:00:00Z", contact_count: 1, notes: null } });
    const m = generateTemplateMessage(f, req({ purpose: "follow_up" }), sender);
    expect(m.body).toContain("je ne vous relancerai pas");
    expect(m.subject).toContain("Suite à mon message");
  });

  it("avertit si l'entreprise est opposée à la prospection", () => {
    const f = buildCompanyFacts({ company: baseCompany, prospect: { last_contact_at: null, contact_count: 0, notes: null, do_not_contact: true } });
    expect(generateTemplateMessage(f, req({}), sender).warnings[0]).toContain("Ne plus contacter");
  });

  it("respecte la limite d'une note LinkedIn courte", () => {
    const f = buildCompanyFacts({ company: baseCompany });
    const m = generateTemplateMessage(f, req({ channel: "linkedin", length: "court" }), sender);
    expect(m.body.length).toBeLessThanOrEqual(300);
  });
});

describe("recherche en langage naturel (sans IA)", () => {
  it("comprend secteur, ville et filtre site", () => {
    const p = parseSearchText("Restaurants sans site internet à Lyon");
    expect(p.categories).toEqual(["restaurant"]);
    expect(p.location).toEqual({ kind: "city", names: ["lyon"], radiusKm: undefined });
    expect(p.filters.website).toBe("without");
    expect(p.clarification).toBeNull();
  });

  it("comprend un département par numéro et un téléphone requis", () => {
    const p = parseSearchText("garages dans le 69 avec téléphone");
    expect(p.categories).toContain("garage");
    expect(p.location).toEqual({ kind: "department", codes: ["69"] });
    expect(p.filters.phone).toBe(true);
  });

  it("comprend une région et un code postal", () => {
    expect(parseSearchText("coiffeurs en Bretagne").location).toEqual({ kind: "region", codes: ["53"] });
    expect(parseSearchText("boulangeries 75011").location).toEqual({ kind: "postal_code", codes: ["75011"] });
  });

  it("comprend un rayon autour d'une ville", () => {
    const p = parseSearchText("plombiers dans un rayon de 20 km autour de Nantes");
    expect(p.location).toMatchObject({ kind: "city", names: ["nantes"], radiusKm: 20 });
  });

  it("ne confond pas un secteur composé avec un lieu", () => {
    const p = parseSearchText("pizza à emporter à Marseille");
    expect(p.location).toMatchObject({ kind: "city", names: ["marseille"] });
  });

  it("demande une précision quand il manque le secteur ou la zone", () => {
    expect(parseSearchText("à Lille").clarification).toContain("type d'entreprise");
    expect(parseSearchText("restaurants").clarification).toContain("zone");
    expect(parseSearchText("bonjour").clarification).not.toBeNull();
  });

  it("n'interprète pas un nom de département isolé sans préposition", () => {
    const p = parseSearchText("restaurants nord");
    expect(p.location.kind).toBe("none");
  });
});

import { EXPORT_COLUMNS, resolveColumns, safeCell, toCsv, type ExportRow } from "@/domain/export/columns";

describe("export CSV", () => {
  const row = { id: "1", name: '=HYPERLINK("x")', legal_name: null, siret: "12345678900011", phone: null, website_status: "none_found", sources: [{ provider: "sirene", last_verified_at: "2026-12-01T00:00:00Z", source_url: null }] } as unknown as ExportRow;

  it("neutralise les formules et échappe les guillemets", () => {
    expect(safeCell("=1+1")).toBe("'=1+1");
    expect(safeCell("-2")).toBe("'-2");
    expect(safeCell(42)).toBe(42);
    const csv = toCsv([row], resolveColumns(["name", "siret"]));
    expect(csv.startsWith("\uFEFFNom;SIRET")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it("indique « Non trouvé » et les sources avec dates de vérification", () => {
    const csv = toCsv([row], resolveColumns(["phone", "website_status", "sources", "verified_at"]));
    expect(csv).toContain("Non trouvé;Non trouvé;SIRENE;SIRENE : 2026-12-01");
  });

  it("ignore les colonnes inconnues et revient aux colonnes par défaut", () => {
    expect(resolveColumns(["inconnue"]).length).toBeGreaterThan(5);
    expect(new Set(EXPORT_COLUMNS.map((c) => c.key)).size).toBe(EXPORT_COLUMNS.length);
  });
});
