import { expect, test, type Page } from "@playwright/test";
import {
  AUTH_FILE, asAdmin, bookingRow, createPublicBooking, e2eEmail, failNextMails, freeSlots, phone, q, tick, waitForMail, ymdPlus,
} from "./support";

test.use({ storageState: AUTH_FILE });

const hm = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

async function openNewBooking(page: Page) {
  await page.goto("/admin");
  await page.getByRole("button", { name: "AJOUTER UN RENDEZ-VOUS", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Ajouter un rendez-vous" })).toBeVisible();
}

test("09 · ajout manuel d'un rendez-vous (confirmé d'office, e-mail au choix)", async ({ page }) => {
  const slot = (await freeSlots(page, ymdPlus(15)))[3]!;
  const email = e2eEmail("manuel");
  await openNewBooking(page);
  await page.fill("#nb-first", "Karim");
  await page.fill("#nb-last", "E2E");
  await page.fill("#nb-phone", phone());
  await page.fill("#nb-email", email);
  await page.fill("#nb-date", slot.date);
  await page.fill("#nb-time", slot.label);
  await expect(page.locator("#nb-status")).toHaveValue("confirmed");
  await page.getByLabel("Envoyer un e-mail de confirmation au client").check();
  await page.getByRole("button", { name: "Ajouter le rendez-vous" }).click();

  await page.waitForURL(/\/admin\/reservations\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Karim E2E");
  await expect(page.locator("main")).toContainText("Ajouté manuellement");
  await expect(page.locator("main")).toContainText("Confirmé");
  const id = page.url().split("/").pop()!;
  expect(await bookingRow(id)).toMatchObject({ status: "confirmed", source: "manual" });
  expect((await bookingRow(id)).starts_at.toISOString()).toBe(slot.start);
  await waitForMail((m) => m.to.includes(email) && m.subject === "Rendez-vous confirmé — MWN BARBER");
  // Le créneau n'est plus proposé en ligne.
  expect((await freeSlots(page, slot.date, 1)).some((s) => s.start === slot.start)).toBe(false);
});

test("13 · rattachement à une fiche client existante, sans fusion automatique", async ({ page }) => {
  // Un créneau par jour, sur des jours différents : aucun chevauchement entre les réservations du scénario.
  const all = await freeSlots(page, ymdPlus(16));
  const slots = [...new Map(all.map((s) => [s.date, s])).values()];
  expect(slots.length).toBeGreaterThanOrEqual(4);
  const first = await createPublicBooking(slots[0]!.start, { first: "Nadia" });
  const clientId = (await q<{ client_id: string }>("select client_id from bookings where id = $1", [first.id]))[0]!.client_id;

  await openNewBooking(page);
  await page.fill("#nb-search", "Nadia E2E");
  await page.getByRole("option", { name: /Nadia E2E/ }).click();
  await expect(page.getByText("Fiche client : Nadia E2E")).toBeVisible();
  await expect(page.locator("#nb-email")).toHaveValue(first.email);
  const later = slots[1]!;
  await page.fill("#nb-date", later.date);
  await page.fill("#nb-time", later.label);
  await page.getByRole("button", { name: "Ajouter le rendez-vous" }).click();
  await page.waitForURL(/\/admin\/reservations\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").pop()!;
  expect((await bookingRow(id)).client_id).toBe(clientId);

  // Même téléphone mais autre nom : nouvelle fiche, jamais fusionnée sans décision de l'administrateur.
  const other = await createPublicBooking(slots[3]!.start, { first: "Sofiane", phone: first.phone });
  expect((await bookingRow(other.id)).client_id).not.toBe(clientId);
  // Nouvelle demande en ligne, mêmes nom et e-mail (autre téléphone) : même fiche.
  // (Deux demandes actives au plus par personne : la limite anti-abus compte aussi celle-ci.)
  const again = await createPublicBooking(slots[2]!.start, { first: "Nadia", email: first.email });
  expect((await bookingRow(again.id)).client_id).toBe(clientId);
  const n = (await q<{ n: number }>("select count(*)::int n from clients where email = $1", [first.email]))[0]!.n;
  expect(n).toBe(1);
});

test("11 · modification (déplacement) avec historique et e-mail au client", async ({ page }) => {
  const slots = await freeSlots(page, ymdPlus(17));
  const b = await createPublicBooking(slots[0]!.start, { first: "Modif" });
  await asAdmin("select public.admin_accept_booking($1)", [b.id]);
  const target = slots.find((s) => new Date(s.start).getTime() >= new Date(slots[0]!.start).getTime() + 2 * 3600_000)!;

  await page.goto(`/admin/reservations/${b.id}`);
  await page.getByRole("button", { name: "Modifier ou déplacer" }).click();
  const dialog = page.getByRole("dialog", { name: "Modifier le rendez-vous" });
  await dialog.locator("#ed-date").fill(target.date);
  await dialog.locator("#ed-time").fill(target.label);
  await expect(dialog.getByLabel(/Prévenir le client par e-mail/)).toBeChecked();
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();

  expect((await bookingRow(b.id)).starts_at.toISOString()).toBe(target.start);
  await page.reload();
  await expect(page.locator("main")).toContainText("Rendez-vous modifié");
  await expect(page.locator("main")).toContainText(hm(slots[0]!.start).replace(":", "h"));
  const mail = await waitForMail((m) => m.to.includes(b.email) && m.subject === "Ton rendez-vous a été modifié — MWN BARBER");
  expect(mail.text).toContain(target.label.replace(":", "h"));
});

test("12 · annulation par l'administrateur : créneau libéré, client prévenu", async ({ page }) => {
  const [slot] = await freeSlots(page, ymdPlus(18));
  const b = await createPublicBooking(slot!.start, { first: "Annul" });
  await asAdmin("select public.admin_accept_booking($1)", [b.id]);

  await page.goto(`/admin/reservations/${b.id}`);
  await page.getByRole("button", { name: "Annuler le rendez-vous" }).click();
  const dialog = page.getByRole("dialog", { name: "Annuler ce rendez-vous ?" });
  await dialog.locator(`#cancel-${b.id}`).fill("Fermeture exceptionnelle");
  await dialog.getByRole("button", { name: "Annuler le rendez-vous" }).click();
  await expect(page.locator("main")).toContainText("Annulé");
  await expect(page.locator("main")).toContainText("Fermeture exceptionnelle");

  expect((await bookingRow(b.id)).status).toBe("cancelled");
  expect((await freeSlots(page, slot!.date, 1)).some((s) => s.start === slot!.start)).toBe(true);
  await waitForMail((m) => m.to.includes(b.email) && m.subject === "Rendez-vous annulé — MWN BARBER");
});

test("08 · expiration : demande acceptée non confirmée à temps", async ({ page, request }) => {
  const [slot] = await freeSlots(page, ymdPlus(19));
  const b = await createPublicBooking(slot!.start, { first: "Expire" });
  await asAdmin("select public.admin_accept_booking($1)", [b.id]);
  await tick(request);
  await waitForMail((m) => m.to.includes(b.email) && m.subject.startsWith("Ta demande a été acceptée"));
  // Le délai de confirmation est dépassé (on avance l'échéance plutôt que d'attendre 24 h).
  await q("update bookings set expires_at = now() - interval '1 minute' where id = $1", [b.id]);

  expect((await tick(request)).maintenance.expired).toBeGreaterThanOrEqual(1);
  expect((await bookingRow(b.id)).status).toBe("expired");
  await waitForMail((m) => m.to.includes(b.email) && m.subject === "Rendez-vous non confirmé — MWN BARBER");

  await page.goto("/admin/reservations?statut=expirees");
  await expect(page.getByRole("link", { name: /Expire E2E/ })).toBeVisible();
  // Le créneau est de nouveau proposé.
  expect((await freeSlots(page, slot!.date, 1)).some((s) => s.start === slot!.start)).toBe(true);
});

test("17 · échec d'envoi d'un e-mail : réservation intacte, échec signalé, renvoi", async ({ page, request }) => {
  const [slot] = await freeSlots(page, ymdPlus(20));
  const b = await createPublicBooking(slot!.start, { first: "Echec" });
  await tick(request);
  await waitForMail((m) => m.subject.startsWith("Nouvelle demande") && m.html.includes(b.id));

  await failNextMails(1, 422);
  await page.goto(`/admin/reservations/${b.id}`);
  await page.getByRole("button", { name: "Accepter", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Accepter la demande" }).click();
  await expect(page.locator("main")).toContainText("À confirmer par le client");

  await expect(async () => {
    await page.reload();
    await expect(page.getByText("Échec", { exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  expect((await bookingRow(b.id)).status).toBe("accepted");
  const [row] = await q<{ status: string }>("select status from email_outbox where booking_id = $1 and template = 'accepted'", [b.id]);
  expect(row!.status).toBe("failed");

  await page.goto("/admin/notifications");
  await expect(page.locator("main")).toContainText("E-mail non envoyé");

  // Réessayer : le lien effacé après l'échec est remplacé par un nouveau lien, envoyé au client.
  await page.goto(`/admin/reservations/${b.id}`);
  await page.getByRole("button", { name: "Réessayer" }).click();
  const mail = await waitForMail((m) => m.to.includes(b.email) && m.subject === "Ta demande a été acceptée — MWN BARBER");
  expect(mail.html).toContain("/reservation/confirmation?token=");
  await expect(async () => {
    await page.reload();
    await expect(page.getByText(/^Envoyé/).first()).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
});
