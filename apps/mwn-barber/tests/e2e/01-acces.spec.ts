import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, ENV, createPublicBooking, freeSlots, ymdPlus } from "./support";

const ADMIN_ROUTES = [
  "/admin", "/admin/reservations", "/admin/calendrier", "/admin/clients", "/admin/disponibilites",
  "/admin/prestations", "/admin/notifications", "/admin/connexions", "/admin/parametres", "/admin/statistiques",
];

test.describe("accès", () => {
  test("01 · connexion administrateur", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("#email", ADMIN_EMAIL);
    await page.fill("#password", "mauvais-mot-de-passe");
    await page.click("button[type=submit]");
    await expect(page.getByRole("alert").filter({ hasText: /incorrect/i })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.fill("#password", ADMIN_PASSWORD);
    await page.click("button[type=submit]");
    await page.waitForURL((u) => u.pathname === "/admin");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aujourd'hui");
  });

  test("02 · espace administrateur protégé", async ({ page, request }) => {
    for (const route of ADMIN_ROUTES) {
      await page.goto(route);
      await expect(page, route).toHaveURL(/\/admin\/login/);
    }
    // Sans session, la base ne livre aucune réservation, aucune fiche client, aucune adresse.
    const rest = ENV.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "") + "/rest/v1";
    const headers = { apikey: ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, Authorization: `Bearer ${ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!}` };
    for (const table of ["bookings", "clients", "email_outbox", "settings?select=salon_address", "calendar_connections", "external_busy"]) {
      const r = await request.get(`${rest}/${table}`, { headers });
      const body = r.ok() ? await r.json() : [];
      expect(Array.isArray(body) ? body.length : 0, table).toBe(0);
    }
    expect((await request.get("/api/cron/tick")).status()).toBe(401);
    expect((await request.get("/api/calendar/feed/0000000000000000000000000000000000000000000000000000000000000000")).status()).toBe(404);

    // Le suivi d'une demande exige le lien signé : une référence seule ne suffit pas.
    const [slot] = await freeSlots(page, ymdPlus(9));
    const b = await createPublicBooking(slot!.start, { first: "Accès" });
    await page.goto(`/reservation/suivi?ref=${b.reference}&t=lien-falsifie-0000000000000000`);
    await expect(page.locator("body")).not.toContainText("Accès E2E");
    await expect(page.locator("body")).not.toContainText(b.email);
  });
});
