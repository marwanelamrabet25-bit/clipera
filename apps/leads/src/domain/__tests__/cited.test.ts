import { describe, expect, it } from "vitest";
import { extractCitedContacts, phonesIn } from "@/domain/contact/cited";

const cite = (url: string, cited_text: string) => ({ type: "web_search_result_location", url, title: "Page", cited_text });

describe("coordonnées citées", () => {
  it("reconnaît les formats français courants", () => {
    expect(phonesIn("Tél. : 03 81 12 34 56 / +33 (0)6.12.34.56.78 / 0381123457")).toEqual(["+33381123456", "+33612345678", "+33381123457"]);
    expect(phonesIn("Numéro spécial 08 99 12 34 56")).toEqual([]);
  });
  it("retient un numéro présent dans la réponse ET dans l'extrait cité", () => {
    const r = extractCitedContacts([
      { type: "text", text: "TÉLÉPHONE : " },
      { type: "text", text: "03 81 12 34 56", citations: [cite("https://boulangerie-dupont.fr/contact", "Appelez-nous au 03.81.12.34.56 du mardi au samedi")] },
    ]);
    expect(r.phones).toEqual([{ value: "+33381123456", sourceUrl: "https://boulangerie-dupont.fr/contact", sourceTitle: "Page" }]);
  });
  it("rejette un numéro sans citation ou absent de l'extrait cité (pas d'invention)", () => {
    const r = extractCitedContacts([
      { type: "text", text: "TÉLÉPHONE : 03 81 99 99 99" },
      { type: "text", text: "probablement 03 81 12 34 56", citations: [cite("https://annuaire.example/fiche", "Boulangerie Dupont, 12 rue Haute, Ornans")] },
    ]);
    expect(r.phones).toEqual([]);
    expect(r.sources).toHaveLength(1);
  });
  it("e-mails : même règle", () => {
    const r = extractCitedContacts([{ type: "text", text: "E-MAIL : contact@dupont.fr", citations: [cite("https://dupont.fr", "écrivez à Contact@Dupont.fr")] }]);
    expect(r.emails.map((e) => e.value)).toEqual(["contact@dupont.fr"]);
  });
});
