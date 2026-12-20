import { describe, expect, it } from "vitest";
import { formatPhone, normalizeAddress, normalizeEmail, normalizePhone, parseWebsite, socialHandle, isShareLink } from "@/domain/normalize/contact";
import { nameSimilarity, normalizeName, smartTitleCase } from "@/domain/normalize/text";

describe("téléphone", () => {
  it.each([
    ["03 81 12 34 56", "+33381123456"],
    ["+33 3 81 12 34 56", "+33381123456"],
    ["+33 (0)3 81 12 34 56", "+33381123456"],
    ["0033381123456", "+33381123456"],
    ["03.81.12.34.56", "+33381123456"],
    ["06-12-34-56-78", "+33612345678"],
  ])("%s → %s", (raw, e164) => expect(normalizePhone(raw)).toBe(e164));
  it("rejette les numéros inexploitables", () => {
    expect(normalizePhone("12 34")).toBeNull();
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("00 00 00 00 00")).toBeNull();
  });
  it("formate pour l'affichage", () => expect(formatPhone("+33381123456")).toBe("03 81 12 34 56"));
});

describe("e-mail", () => {
  it("normalise", () => expect(normalizeEmail(" Contact@Boulangerie.FR ")).toBe("contact@boulangerie.fr"));
  it("écarte les exemples, images et domaines techniques", () => {
    expect(normalizeEmail("email@example.com")).toBeNull();
    expect(normalizeEmail("logo@2x.png")).toBeNull();
    expect(normalizeEmail("abc@sentry.io")).toBeNull();
    expect(normalizeEmail("pas-un-email")).toBeNull();
  });
});

describe("sites et réseaux", () => {
  it("classe un site officiel", () => expect(parseWebsite("www.garage-martin.fr/?utm_source=x")).toEqual({ url: "https://www.garage-martin.fr", domain: "garage-martin.fr", kind: "site" }));
  it("reconnaît un réseau social publié comme site", () => expect(parseWebsite("https://www.facebook.com/garagemartin")?.kind).toBe("social"));
  it("reconnaît un annuaire", () => expect(parseWebsite("https://www.pagesjaunes.fr/pros/123")?.kind).toBe("directory"));
  it("refuse les hôtes locaux et IP", () => {
    expect(parseWebsite("http://localhost:3000")).toBeNull();
    expect(parseWebsite("http://192.168.1.1")).toBeNull();
  });
  it("extrait l'identifiant d'un profil", () => {
    expect(socialHandle("https://www.instagram.com/salon.lea/")).toBe("salon.lea");
    expect(socialHandle("https://www.facebook.com/sharer/sharer.php?u=x")).toBeNull();
    expect(isShareLink("https://www.facebook.com/sharer/sharer.php?u=x")).toBe(true);
  });
});

describe("noms et adresses", () => {
  it("retire formes juridiques, accents et ponctuation", () => expect(normalizeName("SARL Boulangerie L'Épi d'Or")).toBe("boulangerie l epi d or"));
  it("compare des noms proches", () => {
    expect(nameSimilarity("Boulangerie Dupont", "Dupont")).toBeGreaterThan(0.8);
    expect(nameSimilarity("Garage Martin", "Garage Petit")).toBeLessThan(0.6);
  });
  it("normalise une adresse", () => expect(normalizeAddress("12 bis Av. Jean-Jaurès", "25000")).toBe("12 bis avenue jean jaures 25000"));
  it("met en forme un nom en capitales", () => expect(smartTitleCase("BOULANGERIE DE LA GARE")).toBe("Boulangerie de la Gare"));
});
