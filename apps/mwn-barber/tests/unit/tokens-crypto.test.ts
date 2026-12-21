import { beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";

// Valeurs de test uniquement (jamais celles d'un déploiement).
beforeAll(() => {
  process.env.APP_SECRET = "test-secret-for-unit-tests-only-0123456789";
  process.env.APP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
});

describe("liens et jetons", async () => {
  const t = await import("@/lib/tokens");

  it("signe le lien de suivi par réservation, sans rien stocker", () => {
    const a = t.trackingToken("11111111-1111-4111-8111-111111111111");
    expect(a).toHaveLength(32);
    expect(t.verifyTrackingToken("11111111-1111-4111-8111-111111111111", a)).toBe(true);
    // Le lien d'une réservation n'ouvre jamais une autre réservation.
    expect(t.verifyTrackingToken("22222222-2222-4222-8222-222222222222", a)).toBe(false);
    expect(t.verifyTrackingToken("11111111-1111-4111-8111-111111111111", a.slice(0, -1) + (a.endsWith("A") ? "B" : "A"))).toBe(false);
    expect(t.verifyTrackingToken("11111111-1111-4111-8111-111111111111", "")).toBe(false);
  });

  it("rejette un formulaire envoyé trop vite, trop tard ou falsifié (anti-robot)", () => {
    const start = 1_800_000_000_000;
    const tok = t.formToken(start);
    expect(t.verifyFormToken(tok, 2500, start + 1000)).toBe(false);
    expect(t.verifyFormToken(tok, 2500, start + 5000)).toBe(true);
    expect(t.verifyFormToken(tok, 2500, start + 3 * 3600_000)).toBe(false);
    expect(t.verifyFormToken(`${start - 60_000}.${tok.split(".")[1]}`, 2500, start + 5000)).toBe(false);
    expect(t.verifyFormToken(null)).toBe(false);
  });

  it("produit des jetons aléatoires longs et des empreintes stables", () => {
    const a = t.randomToken();
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(a).not.toBe(t.randomToken());
    expect(t.sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(t.ipFingerprint("203.0.113.7")).toHaveLength(32);
    expect(t.ipFingerprint("203.0.113.7")).not.toContain("203");
  });
});

describe("chiffrement des secrets", async () => {
  const c = await import("@/lib/crypto");

  it("chiffre et déchiffre (AES-256-GCM), sans jamais laisser le texte en clair", () => {
    const secret = "abcd-efgh-ijkl-mnop";
    const enc = c.encryptSecret(secret);
    expect(enc.startsWith("v1.")).toBe(true);
    expect(enc).not.toContain(secret);
    expect(c.encryptSecret(secret)).not.toBe(enc); // vecteur d'initialisation aléatoire
    expect(c.decryptSecret(enc)).toBe(secret);
  });

  it("refuse un secret altéré ou chiffré avec une autre clé", () => {
    const enc = c.encryptSecret("https://p01-caldav.icloud.com/");
    const parts = enc.split(".");
    const tampered = [parts[0], parts[1], parts[2], (parts[3]![0] === "A" ? "B" : "A") + parts[3]!.slice(1)].join(".");
    expect(() => c.decryptSecret(tampered)).toThrow();
    expect(() => c.decryptSecret("n'importe quoi")).toThrow();

    const original = process.env.APP_ENCRYPTION_KEY;
    process.env.APP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
    try {
      expect(() => c.decryptSecret(enc)).toThrow();
    } finally {
      process.env.APP_ENCRYPTION_KEY = original;
    }
  });

  it("refuse une clé de chiffrement de mauvaise taille", () => {
    const original = process.env.APP_ENCRYPTION_KEY;
    process.env.APP_ENCRYPTION_KEY = Buffer.from("trop courte").toString("base64");
    try {
      expect(() => c.encryptSecret("x")).toThrow(/32 octets/);
    } finally {
      process.env.APP_ENCRYPTION_KEY = original;
    }
  });
});
