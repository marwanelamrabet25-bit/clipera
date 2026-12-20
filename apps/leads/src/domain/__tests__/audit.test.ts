import { describe, expect, it } from "vitest";
import { analyzeHtml, isAllowedByRobots, parseRobots, summarizeAudit } from "@/domain/providers/html-audit";

const MODERN = `<!doctype html><html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Garage Martin — Entretien et réparation à Besançon</title>
<meta name="description" content="Garage Martin à Besançon : entretien, réparation, carrosserie et pneus toutes marques. Devis gratuit et rapide.">
<script type="application/ld+json">{"@type":"AutoRepair"}</script>
</head><body><h1>Garage Martin</h1>
<a href="tel:+33381123456">03 81 12 34 56</a> <a href="mailto:contact@garage-martin.fr">Écrire</a>
<a href="/contact">Contact</a> <a href="https://www.instagram.com/garagemartin/">Instagram</a>
<a href="https://www.facebook.com/sharer/sharer.php?u=x">Partager</a>
<p>12 rue de la Gare, 25000 Besançon</p><footer>© 2026 Garage Martin</footer></body></html>`;

const OLD = `<html><head><title>Accueil</title></head><body><table><tr><td>Bienvenue</td></tr></table>
<p>Tél : 03.81.00.00.00</p><p>Copyright 2014</p></body></html>`;

describe("analyse HTML", () => {
  it("relève les signaux d'un site moderne", () => {
    const s = analyzeHtml(MODERN, "https://www.garage-martin.fr/");
    expect(s).toMatchObject({ hasViewport: true, h1Count: 1, hasLocalInfo: true, copyrightYear: 2026, lang: "fr", hasStructuredData: true });
    expect(s.title).toContain("Garage Martin");
    expect(s.phones).toContain("+33381123456");
    expect(s.emails).toContain("contact@garage-martin.fr");
    expect(s.socials).toEqual([{ network: "instagram", url: "https://www.instagram.com/garagemartin", handle: "garagemartin" }]);
    expect(s.contactPageUrl).toBe("https://www.garage-martin.fr/contact");
  });
  it("relève les faiblesses d'un site ancien", () => {
    const s = analyzeHtml(OLD, "http://vieux-site.fr/");
    expect(s).toMatchObject({ hasViewport: false, h1Count: 0, hasContactForm: false, copyrightYear: 2014 });
    expect(s.phones).toContain("+33381000000");
    const { issues } = summarizeAudit(s, { https: false, responseMs: 4100, pageBytes: 3000 }, new Date("2026-12-20"));
    const codes = issues.map((i) => i.code);
    expect(codes).toEqual(expect.arrayContaining(["no_https", "no_viewport", "slow", "no_meta", "old_copyright"]));
  });
  it("détecte un formulaire de contact mais pas un formulaire de recherche", () => {
    expect(analyzeHtml('<form><input type="email" name="e"><textarea></textarea></form>', "https://a.fr").hasContactForm).toBe(true);
    expect(analyzeHtml('<form role="search"><input type="search"></form>', "https://a.fr").hasContactForm).toBe(false);
  });
});

describe("robots.txt", () => {
  const txt = `User-agent: *\nDisallow: /admin\nAllow: /admin/public\n\nUser-agent: BadBot\nDisallow: /\n\nUser-agent: WebLeadsIntelligence\nDisallow: /prive`;
  const g = parseRobots(txt);
  it("applique le groupe propre à notre agent s'il existe", () => {
    expect(isAllowedByRobots(g, "WebLeadsIntelligence", "/")).toBe(true);
    expect(isAllowedByRobots(g, "WebLeadsIntelligence", "/prive/page")).toBe(false);
    expect(isAllowedByRobots(g, "WebLeadsIntelligence", "/admin")).toBe(true);
  });
  it("sinon le groupe générique, règle la plus longue gagnante", () => {
    expect(isAllowedByRobots(g, "AutreRobot", "/admin/x")).toBe(false);
    expect(isAllowedByRobots(g, "AutreRobot", "/admin/public/y")).toBe(true);
  });
  it("Disallow: / bloque tout", () => {
    expect(isAllowedByRobots(parseRobots("User-agent: *\nDisallow: /"), "WebLeadsIntelligence", "/")).toBe(false);
  });
  it("Disallow vide autorise tout ; jokers et ancre $", () => {
    expect(isAllowedByRobots(parseRobots("User-agent: *\nDisallow:"), "X", "/a")).toBe(true);
    const w = parseRobots("User-agent: *\nDisallow: /*.pdf$");
    expect(isAllowedByRobots(w, "X", "/doc/a.pdf")).toBe(false);
    expect(isAllowedByRobots(w, "X", "/doc/a.pdf?x=1")).toBe(true);
  });
});
