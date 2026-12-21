import { expect, test } from "@playwright/test";
import { AUTH_FILE, e2eEmail, expectNoHorizontalOverflow, phone, q } from "./support";

// Projet « iphone » : écran 393 × 659, tactile, densité 3.

test("20 · iPhone : réservation complète au doigt, sans débordement", async ({ page }) => {
  await page.goto("/reserver");
  await expectNoHorizontalOverflow(page);
  await page.getByRole("button", { name: /Chez MWN BARBER/ }).tap();
  await page.locator("button[aria-pressed]").filter({ hasText: /^\d{2}h\d{2}$/ }).first().tap();
  await expectNoHorizontalOverflow(page);
  const next = page.getByRole("button", { name: "Continuer" });
  await expect(next).toBeInViewport();
  await next.tap();

  const email = e2eEmail("iphone");
  await page.fill("#first_name", "Mobile");
  await page.fill("#last_name", "E2E");
  await page.fill("#email", email);
  await page.fill("#phone", phone());
  await expectNoHorizontalOverflow(page);
  // Champs assez grands pour éviter le zoom automatique de Safari (16 px minimum).
  const fontSize = await page.locator("#email").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(fontSize).toBeGreaterThanOrEqual(16);
  await page.waitForTimeout(2700);
  await page.getByRole("button", { name: "ENVOYER MA DEMANDE" }).tap();
  await expect(page.getByRole("status").filter({ hasText: "Demande envoyée" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  expect(await q("select 1 from bookings b join clients c on c.id = b.client_id where c.email = $1 and b.status = 'pending'", [email])).toHaveLength(1);
});

test.describe("administration sur iPhone", () => {
  test.use({ storageState: AUTH_FILE });

  const pages = ["/admin", "/admin/reservations", "/admin/calendrier", "/admin/clients", "/admin/disponibilites", "/admin/prestations",
    "/admin/notifications", "/admin/connexions", "/admin/parametres", "/admin/statistiques"];

  test("20 · iPhone : toutes les pages tiennent dans l'écran, navigation au pouce", async ({ page }) => {
    for (const p of pages) {
      await page.goto(p);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expect(page.getByRole("navigation", { name: "Navigation" })).toBeInViewport();
    }
    // Calendrier : vue « jour » d'office sur téléphone.
    await page.goto("/admin/calendrier");
    await expect(page.getByRole("navigation", { name: "Jours de la semaine" })).toBeVisible();

    // Bouton « + » permanent : formulaire d'ajout utilisable à l'écran.
    await page.goto("/admin");
    await page.getByRole("button", { name: "Ajouter un rendez-vous" }).tap();
    const dialog = page.getByRole("dialog", { name: "Ajouter un rendez-vous" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Ajouter le rendez-vous" })).toBeInViewport();
    await expectNoHorizontalOverflow(page);
  });
});
