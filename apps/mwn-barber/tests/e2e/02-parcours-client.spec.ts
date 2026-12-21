import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  AUTH_FILE, asService, bookingRow, createPublicBooking, e2eEmail, freeSlots, linkIn, phone, q, settings, waitForMail, ymdPlus,
} from "./support";

test.describe.configure({ mode: "serial" });

/** L'adresse du salon n'apparaît sous aucune forme (texte, HTML échappé, données React). */
function expectNoAddress(html: string, address: string) {
  const street = address.split(",")[0]!.trim();
  for (const variant of [street, street.replace(/'/g, "&#x27;"), street.replace(/'/g, "&#39;"), street.replace(/'/g, "\\u0027")]) {
    expect(html.includes(variant), `adresse « ${street} » visible`).toBe(false);
  }
}

async function adminPage(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext({ storageState: AUTH_FILE, locale: "fr-FR", timezoneId: "Europe/Paris" });
  return ctx.newPage();
}

/** Parcours public jusqu'à l'étape des coordonnées. Renvoie l'horaire choisi (ISO). */
async function chooseSlot(page: Page, day?: RegExp): Promise<string> {
  await page.goto("/reserver");
  await page.getByRole("button", { name: /Chez MWN BARBER/ }).click();
  if (day) await page.getByRole("button", { name: day }).click();
  await page.locator("button[aria-pressed]").filter({ hasText: /^\d{2}h\d{2}$/ }).first().click();
  await page.getByRole("button", { name: "Continuer" }).click();
  return page.locator("input[name=starts_at]").inputValue();
}
async function fillContact(page: Page, who: { first: string; email: string; phone: string }) {
  await page.fill("#first_name", who.first);
  await page.fill("#last_name", "E2E");
  await page.fill("#email", who.email);
  await page.fill("#phone", who.phone);
  await page.fill("#comment", "Test automatisé, à ignorer");
  // Anti-robot : un formulaire envoyé moins de 2,5 s après son affichage est refusé.
  await page.waitForTimeout(2700);
}

const client = { first: "Hugo", email: e2eEmail("hugo"), phone: phone() };
let bookingId = "";
let address = "";

test.beforeAll(async () => {
  address = (await settings()).salon_address ?? "";
  expect(address, "adresse du salon renseignée dans la base locale").not.toBe("");
});

test("03 · demande publique : envoyée, en attente, jamais confirmée d'office", async ({ page }) => {
  const html = await (await page.request.get("/reserver")).text();
  expectNoAddress(html, address);

  await chooseSlot(page);
  await fillContact(page, client);
  await page.getByRole("button", { name: "ENVOYER MA DEMANDE" }).click();

  const done = page.getByRole("status").filter({ hasText: "Demande envoyée" });
  await expect(done).toBeVisible();
  await expect(done).toContainText("en attente de validation");
  await expect(done).not.toContainText(/rendez-vous (est )?confirmé/i);
  expectNoAddress(await page.content(), address);

  const [row] = await q<{ id: string }>("select b.id from bookings b join clients c on c.id = b.client_id where c.email = $1", [client.email]);
  bookingId = row!.id;
  const b = await bookingRow(bookingId);
  expect(b.status).toBe("pending");
  expect(b.source).toBe("public");

  // Suivi de la demande (lien signé) : statut visible, adresse toujours cachée.
  await done.getByRole("link", { name: "Suivre ma demande" }).click();
  await expect(page.locator("main")).toContainText(/en attente/i);
  expectNoAddress(await page.content(), address);
});

test("04 · e-mail « Nouvelle demande » reçu par l'administrateur", async ({ browser, baseURL }) => {
  const mail = await waitForMail((m) => m.subject === "Nouvelle demande de réservation — MWN BARBER" && m.html.includes(bookingId));
  expect(mail.to).toEqual(["admin@mwn-barber.test"]);
  expect(mail.html).toContain("Voir la réservation");
  expect(mail.text).toContain("Hugo E2E");

  const admin = await adminPage(browser);
  await admin.goto(linkIn(mail, /https?:\/\/[^"\s]+\/admin\/reservations\/[0-9a-f-]{36}/, baseURL!));
  await expect(admin.getByRole("heading", { level: 1 })).toContainText("Hugo E2E");
  await admin.context().close();
});

test("05 · acceptation par l'administrateur", async ({ browser }) => {
  const admin = await adminPage(browser);
  await admin.goto(`/admin/reservations/${bookingId}`);
  await admin.getByRole("button", { name: "Accepter", exact: true }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Accepter la demande" }).click();
  await expect(admin.locator("main")).toContainText("À confirmer par le client");
  expect((await bookingRow(bookingId)).status).toBe("accepted");

  const mail = await waitForMail((m) => m.to.includes(client.email) && m.subject === "Ta demande a été acceptée — MWN BARBER");
  expect(mail.html).toContain("Confirmer mon rendez-vous");
  expect(mail.text).not.toContain(address);
  // « Envoyé » n'apparaît qu'une fois l'envoi accepté par le fournisseur.
  await admin.reload();
  await expect(admin.getByText(/^Envoyé/).first()).toBeVisible();
  await admin.context().close();
});

test("07 · confirmation par le client (et 19 · adresse révélée seulement maintenant)", async ({ page, baseURL }) => {
  const accepted = await waitForMail((m) => m.to.includes(client.email) && m.subject.startsWith("Ta demande a été acceptée"));
  await page.goto(linkIn(accepted, /https?:\/\/[^"\s]+\/reservation\/confirmation\?token=[A-Za-z0-9_-]+/, baseURL!));
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Confirme ton rendez-vous, Hugo");
  expectNoAddress(await page.content(), address);

  await page.getByRole("button", { name: "Confirmer mon rendez-vous" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rendez-vous confirmé");
  await expect(page.locator("main")).toContainText(address);
  expect((await bookingRow(bookingId)).status).toBe("confirmed");

  const mail = await waitForMail((m) => m.to.includes(client.email) && m.subject === "Rendez-vous confirmé — MWN BARBER");
  expect(mail.text).toContain(address);
  expect(mail.attachments?.length).toBe(1);

  // Aucune mention « envoyé » tant que le fournisseur n'a rien accepté : la page parle d'un e-mail à venir.
  await expect(page.locator("main")).not.toContainText(/e-mail .*(a été|vient d'être) envoyé/);
  // Lien déjà utilisé : aucune nouvelle action.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rendez-vous confirmé");
  await expect(page.getByRole("button", { name: "Confirmer mon rendez-vous" })).toHaveCount(0);
});

test("06 · refus par l'administrateur, avec motif", async ({ browser, page }) => {
  const [slot] = await freeSlots(page, ymdPlus(10));
  const b = await createPublicBooking(slot!.start, { first: "Refus" });
  const admin = await adminPage(browser);
  await admin.goto(`/admin/reservations/${b.id}`);
  await admin.getByRole("button", { name: "Refuser", exact: true }).click();
  const dialog = admin.getByRole("dialog");
  await dialog.locator(`#refuse-${b.id}`).fill("Indisponible ce jour-là");
  await dialog.getByRole("button", { name: "Refuser la demande" }).click();
  await expect(admin.locator("main")).toContainText("Refusé");
  expect((await bookingRow(b.id)).status).toBe("refused");

  const mail = await waitForMail((m) => m.to.includes(b.email) && m.subject === "Mise à jour de ta demande — MWN BARBER");
  expect(mail.text).toContain("Indisponible ce jour-là");
  // Le créneau est libéré.
  expect((await freeSlots(admin, slot!.date, 1)).some((s) => s.start === slot!.start)).toBe(true);
  await admin.context().close();
});

test("15 · double réservation impossible", async ({ page }) => {
  // Deux demandes simultanées sur le même créneau : une seule passe.
  const [slot] = await freeSlots(page, ymdPlus(11));
  const results = await Promise.allSettled([
    createPublicBooking(slot!.start, { first: "Double" }),
    createPublicBooking(slot!.start, { first: "Double" }),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
  expect(String(rejected.reason)).toContain("slot_unavailable");

  // Créneau pris pendant que le client remplit le formulaire : refus clair, aucune réservation en double.
  const startsAt = await chooseSlot(page);
  await createPublicBooking(startsAt, { first: "Rapide" });
  const late = { first: "Lent", email: e2eEmail("lent"), phone: phone() };
  await fillContact(page, late);
  await page.getByRole("button", { name: "ENVOYER MA DEMANDE" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Ce créneau vient d'être pris" })).toBeVisible();
  expect(await q("select 1 from bookings b join clients c on c.id = b.client_id where c.email = $1", [late.email])).toHaveLength(0);
  const n = (await q<{ n: number }>("select count(*)::int n from bookings where starts_at = $1 and status in ('pending','accepted','confirmed')", [startsAt]))[0]!.n;
  expect(n).toBe(1);
});

test("18 · fin de l'offre : 5 € jusqu'au 4 janvier, 10 € ensuite, prix des réservations conservé", async ({ page }) => {
  test.skip(new Date() >= new Date("2027-01-04T00:00:00+01:00"), "Offre de lancement déjà terminée");
  await page.goto("/reserver");
  await page.getByRole("button", { name: /Chez MWN BARBER/ }).click();
  const bar = page.locator("div.sticky").filter({ has: page.getByRole("button", { name: "Continuer" }) });

  await page.getByRole("button", { name: /^mardi 5 janvier, \d+ créneaux/i }).click();
  await page.locator("button[aria-pressed]").filter({ hasText: /^\d{2}h\d{2}$/ }).first().click();
  await expect(bar).toContainText("10 €");
  await expect(bar).not.toContainText("offre");

  await page.getByRole("button", { name: /^samedi 2 janvier, \d+ créneaux/i }).click();
  await page.locator("button[aria-pressed]").filter({ hasText: /^\d{2}h\d{2}$/ }).first().click();
  await expect(bar).toContainText("5 €");
  await expect(bar).toContainText("offre (au lieu de 10 €)");

  // Côté serveur : même règle, et le prix enregistré ne change plus ensuite.
  const before = (await freeSlots(page, "2027-01-02", 1))[0]!;
  const after = (await freeSlots(page, "2027-01-06", 1))[0]!;
  const promo = await createPublicBooking(before.start, { first: "Promo" });
  const regular = await createPublicBooking(after.start, { first: "Normal" });
  expect(await bookingRow(promo.id)).toMatchObject({ price_cents: 500, price_kind: "promo" });
  expect(await bookingRow(regular.id)).toMatchObject({ price_cents: 1000, price_kind: "regular" });

  const [p] = await q<{ id: string; ends_at: Date }>("select id, ends_at from promotions where label = 'Offre de lancement'");
  try {
    await asService("update public.promotions set ends_at = now() where id = $1", [p!.id]);
    expect((await bookingRow(promo.id)).price_cents).toBe(500);
    const later = await createPublicBooking((await freeSlots(page, "2027-01-02", 1))[0]!.start, { first: "Apres" });
    expect((await bookingRow(later.id)).price_cents).toBe(1000);
  } finally {
    await asService("update public.promotions set ends_at = $2 where id = $1", [p!.id, p!.ends_at]);
  }
});
