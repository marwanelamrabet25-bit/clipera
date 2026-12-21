import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout : application lancée sur la pile locale (scripts/local-stack/start.sh + pnpm dev).
 * MWN_E2E=1 E2E_BASE_URL=http://localhost:3100 pnpm test:e2e
 * Jamais contre un déploiement réel : la préparation refuse toute base qui n'est pas locale.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const fr = { locale: "fr-FR", timezoneId: "Europe/Paris" };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1, // une seule base partagée : scénarios exécutés l'un après l'autre
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/e2e.json" }]],
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  use: {
    baseURL,
    trace: "off",
    screenshot: "only-on-failure",
    launchOptions: { args: ["--lang=fr-FR"] },
  },
  projects: [
    {
      name: "bureau",
      testIgnore: /iphone\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 }, ...fr },
    },
    {
      name: "iphone",
      testMatch: /iphone\.spec\.ts/,
      // Gabarit iPhone (écran, densité, tactile, agent) rendu par Chromium : WebKit n'est pas installé ici.
      use: { ...devices["iPhone 15"], browserName: "chromium", ...fr },
    },
  ],
});
