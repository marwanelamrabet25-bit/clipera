import { expect, test, type Page } from "@playwright/test";
import { AUTH_FILE, bookingRow, createPublicBooking, freeSlots, phone, q, ymdPlus, type FreeSlot } from "./support";

test.use({ storageState: AUTH_FILE });
test.describe.configure({ mode: "serial" });

const PX_PER_MIN = 64 / 60;
const isoWeekday = (ymd: string) => ((new Date(`${ymd}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;

/** Point de la grille de la semaine correspondant à un jour et une heure locale. */
async function gridPoint(page: Page, ymd: string, hhmm: string) {
  const col = await page.locator("[role=presentation].cursor-cell").nth(isoWeekday(ymd) - 1).boundingBox();
  const ten = await page.locator("span.tnum", { hasText: /^10h$/ }).first().boundingBox();
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return { x: col!.x + col!.width / 2, y: ten!.y + ten!.height / 2 + ((h - 10) * 60 + m) * PX_PER_MIN + 4 };
}

let created = "";

test("10 · rendez-vous créé depuis une heure libre du calendrier", async ({ page }) => {
  const slot = (await freeSlots(page, ymdPlus(22), 10)).find((s) => /^1[0-7]:00$/.test(s.label) && isoWeekday(s.date) <= 6)!;
  await page.goto(`/admin/calendrier?vue=semaine&d=${slot.date}`);
  const p = await gridPoint(page, slot.date, slot.label);
  await page.mouse.click(p.x, p.y);

  const dialog = page.getByRole("dialog", { name: "Ajouter un rendez-vous" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("#nb-date")).toHaveValue(slot.date);
  await expect(dialog.locator("#nb-time")).toHaveValue(slot.label);
  await dialog.locator("#nb-first").fill("Calendrier");
  await dialog.locator("#nb-last").fill("E2E");
  await dialog.locator("#nb-phone").fill(phone());
  await dialog.getByRole("button", { name: "Ajouter le rendez-vous" }).click();

  await page.waitForURL(/\/admin\/reservations\/[0-9a-f-]{36}$/);
  created = page.url().split("/").pop()!;
  const b = await bookingRow(created);
  expect(b).toMatchObject({ status: "confirmed", source: "manual" });
  expect(b.starts_at.toISOString()).toBe(slot.start);

  // Visible dans le calendrier, à sa place.
  await page.goto(`/admin/calendrier?vue=semaine&d=${slot.date}`);
  await expect(page.getByRole("button", { name: /Calendrier E2E, Confirmé/ })).toBeVisible();
});

test("14 · blocage d'une période : plus aucun créneau proposé dessus", async ({ page }) => {
  const all = await freeSlots(page, ymdPlus(24), 10);
  const day = [...new Set(all.map((s) => s.date))].find((d) => ["15:00", "15:30", "16:00"].every((l) => all.some((s) => s.date === d && s.label === l)))!;
  const at = (label: string) => all.find((s) => s.date === day && s.label === label) as FreeSlot;

  await page.goto(`/admin/calendrier?vue=semaine&d=${day}`);
  await page.getByRole("button", { name: "Bloquer", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Bloquer une période" });
  await dialog.getByLabel("Journées entières").uncheck();
  await dialog.locator("#bl-from").fill(day);
  await dialog.locator("#bl-to").fill(day);
  await dialog.locator("#bl-from-t").fill("15:00");
  await dialog.locator("#bl-to-t").fill("16:00");
  await dialog.locator("#bl-label").fill("E2E blocage");
  await dialog.getByRole("button", { name: "Bloquer", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Indisponible : E2E blocage" })).toBeVisible();

  const after = (await freeSlots(page, day, 1)).map((s) => s.label);
  expect(after).not.toContain("15:00");
  expect(after).not.toContain("15:30");
  expect(after).not.toContain("14:45"); // finirait à 15h15, dans la période bloquée
  expect(after).toContain("16:00");
  // Même une demande envoyée directement au serveur est refusée.
  await expect(createPublicBooking(at("15:30").start, { first: "Bloque" })).rejects.toThrow(/slot_unavailable/);

  // Débloquer depuis le calendrier rouvre les créneaux.
  await page.getByRole("button", { name: "Indisponible : E2E blocage" }).click();
  await page.getByRole("button", { name: "Débloquer" }).click();
  await expect(page.getByRole("button", { name: "Indisponible : E2E blocage" })).toHaveCount(0);
  expect((await freeSlots(page, day, 1)).map((s) => s.label)).toContain("15:30");
});

test("16 · synchronisation des calendriers : lien d'abonnement, iCloud/CalDAV, périodes occupées", async ({ page, request, baseURL }) => {
  expect(created, "dépend du scénario 10").not.toBe("");
  await page.goto("/admin/connexions");

  // a) Lien d'abonnement (Apple Calendrier) : contient le rendez-vous confirmé.
  const feed = page.getByRole("textbox", { name: "Lien d'abonnement" });
  await expect(feed).toBeVisible();
  const url = new URL(await feed.inputValue());
  const ics = await (await request.get(new URL(url.pathname, baseURL!).toString())).text();
  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics).toContain(`UID:${created}@mwn-barber`);

  // b) CalDAV (serveur local Radicale, mêmes échanges qu'iCloud) : rendez-vous recopié dans l'agenda choisi.
  const [conn] = await q<{ id: string; username: string; target_calendar_url: string | null }>(
    "select id, username, target_calendar_url from calendar_connections where provider = 'caldav' and server_url like 'http://127.0.0.1:5232%'",
  );
  test.skip(!conn, "Aucune connexion CalDAV locale configurée (voir docs/TESTS.md)");
  await page.getByRole("button", { name: "Synchroniser" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: /Synchronisé/ }).first()).toBeVisible({ timeout: 30_000 });
  const [link] = await q<{ object_url: string }>("select object_url from calendar_event_links where booking_id = $1 and connection_id = $2", [created, conn!.id]);
  expect(link, "événement créé sur le serveur CalDAV").toBeTruthy();
  const res = await fetch(new URL(link!.object_url, "http://127.0.0.1:5232").toString(), {
    headers: { Authorization: `Basic ${Buffer.from(`${conn!.username}:test-app-password`).toString("base64")}` },
  });
  expect(res.status).toBe(200);
  const event = await res.text();
  expect(event).toContain(`UID:${created}@mwn-barber`);
  const start = (await bookingRow(created)).starts_at.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  expect(event).toContain(`DTSTART:${start}`);

  // c) Périodes occupées importées : aucun créneau proposé dessus, aucun détail stocké.
  const busy = await q<{ starts_at: Date; ends_at: Date }>(
    "select starts_at, ends_at from external_busy where starts_at > now() + interval '2 hours' and starts_at < now() + interval '50 days' order by starts_at limit 5",
  );
  expect(busy.length, "périodes importées de l'agenda de test").toBeGreaterThan(0);
  const cols = await q<{ column_name: string }>("select column_name from information_schema.columns where table_name = 'external_busy'");
  expect(cols.map((c) => c.column_name).some((c) => /summary|title|description|location/.test(c))).toBe(false);
  for (const b of busy) {
    const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(b.starts_at);
    for (const s of await freeSlots(page, ymd, 1)) {
      const st = new Date(s.start).getTime();
      expect(st < b.ends_at.getTime() && st + 30 * 60_000 > b.starts_at.getTime(), `créneau ${s.start} sur une période occupée`).toBe(false);
    }
  }
});

test("10 bis · déplacement par glisser-déposer, validé avant d'être enregistré", async ({ page }) => {
  expect(created, "dépend du scénario 10").not.toBe("");
  const start = (await bookingRow(created)).starts_at;
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(start);
  const hhmm = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(start);
  // Cible : un autre jour de la même semaine, horaire libre en heure pleine.
  const monday = new Date(`${ymd}T12:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - (isoWeekday(ymd) - 1));
  const week = (await freeSlots(page, monday.toISOString().slice(0, 10), 6)).filter((s) => s.date !== ymd && /^1[0-7]:00$/.test(s.label));
  const target = week[0]!;

  await page.goto(`/admin/calendrier?vue=semaine&d=${ymd}`);
  const event = page.getByRole("button", { name: /Calendrier E2E, Confirmé/ });
  const box = (await event.boundingBox())!;
  const to = await gridPoint(page, target.date, target.label);
  await page.mouse.move(box.x + box.width / 2, box.y + 6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 10, box.y + 30, { steps: 4 });
  await page.mouse.move(to.x, to.y + 2, { steps: 10 });
  await page.mouse.up();

  const dialog = page.getByRole("dialog", { name: "Déplacer le rendez-vous ?" });
  await expect(dialog).toBeVisible();
  // Rien n'est encore modifié tant que le déplacement n'est pas validé.
  expect((await bookingRow(created)).starts_at.getTime()).toBe(start.getTime());
  await expect(dialog).toContainText(hhmm.replace(":", "h"));
  await expect(dialog).toContainText(target.label.replace(":", "h"));
  await dialog.getByRole("button", { name: "Déplacer", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await bookingRow(created)).starts_at.toISOString()).toBe(target.start);
  const [ev] = await q<{ details: { changes: { field: string; before: string; after: string }[] } }>(
    "select details from booking_events where booking_id = $1 and action = 'updated' order by id desc limit 1", [created],
  );
  // Ancien et nouvel horaire gardés dans l'historique.
  const change = ev!.details.changes.find((c) => c.field === "starts_at")!;
  expect(new Date(change.before).getTime()).toBe(start.getTime());
  expect(new Date(change.after).toISOString()).toBe(target.start);
});
