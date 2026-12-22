/**
 * File d'e-mails, de bout en bout, contre la pile locale et le faux Resend (scripts/local-stack).
 * Lancer : MWN_INTEGRATION=1 pnpm test tests/integration
 *
 * Vérifie : envoi réel des modèles, idempotence, nouvelle tentative après un échec temporaire,
 * échec définitif signalé (sans toucher à la réservation), renvoi manuel, confidentialité de l'adresse.
 * Données de test : client « Test Intégration », adresse @integration.test, supprimés à la fin.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { enabled, loadLocalEnv, LocalDb, mockEmails, mockFail, mockUrl, type MockEmail } from "./local-stack";

const run = describe.skipIf(!enabled);

run("file d'e-mails (Resend simulé)", () => {
  const db = new LocalDb();
  const tag = randomUUID().slice(0, 8);
  const email = `client-${tag}@integration.test`;
  const phone = `+3361${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  let adminId = "";
  let bookingId = "";
  let secondId = "";
  let serviceId = "";
  let freeSlots: string[] = [];
  let salonAddress = "";
  let receiptEnabled = true;
  let processOutbox: typeof import("@/lib/email/outbox").processOutbox;
  let sendViaResend: typeof import("@/lib/email/resend").sendViaResend;

  /** Fait tourner la file jusqu'à ce qu'il n'y ait plus rien à envoyer maintenant. */
  async function drain() {
    const total = { sent: 0, failed: 0, skipped: 0 };
    for (let i = 0; i < 10; i++) {
      const r = await processOutbox(25);
      total.sent += r.sent;
      total.failed += r.failed;
      total.skipped += r.skipped;
      if (r.sent + r.failed + r.skipped === 0) break;
    }
    return total;
  }
  const outbox = async (template: string) =>
    (await db.q<{ id: string; status: string; attempts: number; provider_message_id: string | null; idempotency_key: string; last_error: string | null; next_attempt_at: Date; payload: Record<string, unknown> }>(
      "select * from email_outbox where booking_id = $1 and template = $2 order by created_at", [bookingId, template],
    )).rows;
  const attempts = async (emailId: string) =>
    (await db.q<{ ok: boolean; http_status: number | null; error: string | null; provider_message_id: string | null }>(
      "select ok, http_status, error, provider_message_id from email_attempts where email_id = $1 order by at", [emailId],
    )).rows;
  const mine = async (): Promise<MockEmail[]> =>
    (await mockEmails()).filter((m) => m.to.includes(email) || m.html.includes(bookingId));
  const status = async () => (await db.q<{ status: string }>("select status from bookings where id = $1", [bookingId])).rows[0]!.status;

  beforeAll(async () => {
    loadLocalEnv();
    ({ processOutbox } = await import("@/lib/email/outbox"));
    ({ sendViaResend } = await import("@/lib/email/resend"));
    await fetch(`${mockUrl()}/__fail?count=0&status=500`, { method: "POST" });

    adminId = (await db.q<{ user_id: string }>("select user_id from admins limit 1")).rows[0]!.user_id;
    const cfg = (await db.q<{ salon_address: string | null; request_receipt_enabled: boolean }>(
      "select salon_address, request_receipt_enabled from settings where id = 1",
    )).rows[0]!;
    salonAddress = cfg.salon_address ?? "";
    receiptEnabled = cfg.request_receipt_enabled;
    serviceId = (await db.q<{ id: string }>("select id from services where active order by sort_order limit 1")).rows[0]!.id;

    // Premier créneau libre, à 10 jours au moins, un mardi–samedi matin (horaires de la base locale).
    const { rows } = await db.q<{ starts_at: string }>(`
      select (d::date + make_interval(mins => m)) at time zone 'Europe/Paris' as starts_at
      from generate_series(current_date + 10, current_date + 40, interval '1 day') d,
           generate_series(540, 690, 30) m
      where extract(isodow from d) between 2 and 6
      order by 1`);
    freeSlots = rows.map((r) => new Date(r.starts_at).toISOString());
    for (const r of rows) {
      try {
        const res = await db.asService<{ create_public_booking: { id: string } }>("select public.create_public_booking($1)", [
          JSON.stringify({
            service_id: serviceId,
            starts_at: new Date(r.starts_at).toISOString(),
            location_type: "salon",
            first_name: "Test",
            last_name: "Intégration",
            email,
            phone,
            comment: "Test automatisé — à ignorer",
          }),
        ]);
        bookingId = res.rows[0]!.create_public_booking.id;
        break;
      } catch (e) {
        if (!/slot_unavailable|closed/.test((e as Error).message)) throw e;
      }
    }
    expect(bookingId, "aucun créneau libre trouvé dans la base locale").not.toBe("");
  });

  afterAll(async () => {
    await fetch(`${mockUrl()}/__fail?count=0&status=500`, { method: "POST" });
    if (secondId) {
      await db.q("delete from notifications where booking_id = $1", [secondId]);
      await db.q("delete from bookings where id = $1", [secondId]);
    }
    if (bookingId) {
      await db.q("delete from notifications where booking_id = $1", [bookingId]);
      const client = (await db.q<{ client_id: string }>("select client_id from bookings where id = $1", [bookingId])).rows[0]?.client_id;
      await db.q("delete from bookings where id = $1", [bookingId]);
      if (client) await db.q("delete from clients where id = $1 and email like '%@integration.test'", [client]);
    }
    await db.end();
  });

  it("envoie la demande à l'administrateur (et l'accusé de réception) via Resend", async () => {
    await drain();
    const [admin] = await outbox("admin_new_request");
    expect(admin?.status).toBe("sent");
    expect(admin?.provider_message_id).toMatch(/^[0-9a-f-]{36}$/);

    const sent = await mine();
    const adminMail = sent.find((m) => m.subject === "Nouvelle demande de réservation — MWN BARBER");
    expect(adminMail, "e-mail administrateur reçu par Resend").toBeDefined();
    expect(adminMail!.id).toBe(admin!.provider_message_id);
    expect(adminMail!.to).toEqual(["admin@mwn-barber.test"]);
    expect(adminMail!.html).toContain("Voir la réservation");
    expect(adminMail!.html).toContain(`/admin/reservations/${bookingId}`);
    expect(adminMail!.idempotencyKey).toBe(`admin_new:${bookingId}`);

    const a = await attempts(admin!.id);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ ok: true, http_status: 200, provider_message_id: admin!.provider_message_id });

    if (receiptEnabled) {
      const [receipt] = await outbox("request_received");
      expect(receipt?.status).toBe("sent");
      const mail = sent.find((m) => m.subject === "Demande reçue — MWN BARBER");
      expect(mail?.to).toEqual([email]);
      // Aucune confirmation définitive avant validation, et pas d'adresse du salon.
      expect(mail!.text).not.toMatch(/rendez-vous (est )?confirmé/i);
      if (salonAddress) expect(mail!.text).not.toContain(salonAddress);
    }
    const events = await db.q("select 1 from booking_events where booking_id = $1 and action = 'email_sent'", [bookingId]);
    expect(events.rowCount).toBe(receiptEnabled ? 2 : 1);
  });

  it("n'envoie jamais deux fois le même e-mail (idempotence)", async () => {
    const before = (await mine()).length;
    const r = await drain();
    expect(r.sent).toBe(0);
    expect((await mine()).length).toBe(before);

    // Même clé renvoyée au fournisseur : même identifiant, aucun second e-mail.
    const [admin] = await outbox("admin_new_request");
    const again = await sendViaResend({
      from: process.env.EMAIL_FROM!, to: "admin@mwn-barber.test", subject: "x", html: "x", text: "x",
      idempotencyKey: admin!.idempotency_key,
    });
    expect(again).toEqual({ ok: true, id: admin!.provider_message_id });
    expect((await mine()).length).toBe(before);
  });

  it("réessaie après un échec temporaire, sans toucher à la réservation", async () => {
    await mockFail(1, 500);
    await db.asAdmin(adminId, "select public.admin_accept_booking($1)", [bookingId]);
    const r1 = await drain();
    expect(r1.failed).toBe(1);

    let [acc] = await outbox("accepted");
    expect(acc?.status).toBe("pending");
    expect(acc?.attempts).toBe(1);
    expect(acc?.last_error).toContain("500");
    expect(acc!.next_attempt_at.getTime()).toBeGreaterThan(Date.now());
    expect(await status()).toBe("accepted");
    expect((await mine()).some((m) => m.subject.startsWith("Ta demande a été acceptée"))).toBe(false);

    // Le délai d'attente est écoulé : nouvelle tentative.
    await db.q("update email_outbox set next_attempt_at = now() where id = $1", [acc!.id]);
    const r2 = await drain();
    expect(r2.sent).toBe(1);
    [acc] = await outbox("accepted");
    expect(acc?.status).toBe("sent");
    expect(acc?.payload).not.toHaveProperty("token");

    const a = await attempts(acc!.id);
    expect(a.map((x) => [x.ok, x.http_status])).toEqual([[false, 500], [true, 200]]);

    const mail = (await mine()).find((m) => m.subject === "Ta demande a été acceptée — MWN BARBER");
    expect(mail).toBeDefined();
    expect(mail!.html).toContain("Confirmer mon rendez-vous");
    if (salonAddress) expect(mail!.text).not.toContain(salonAddress);

    // Le lien reçu est bien celui qui confirme cette réservation.
    const token = mail!.html.match(/reservation\/confirmation\?token=([A-Za-z0-9_-]+)/)?.[1];
    expect(token).toBeTruthy();
    const hash = (await db.q<{ confirm_token_hash: string }>("select confirm_token_hash from bookings where id = $1", [bookingId])).rows[0]!.confirm_token_hash;
    expect(createHash("sha256").update(token!).digest("hex")).toBe(hash);

    // Confirmation par le client : e-mail définitif avec l'adresse et le fichier calendrier.
    await db.asService("select public.confirm_booking($1)", [token]);
    await drain();
    const confirmed = (await mine()).find((m) => m.subject === "Rendez-vous confirmé — MWN BARBER");
    expect(confirmed).toBeDefined();
    if (salonAddress) expect(confirmed!.text).toContain(salonAddress);
    expect(confirmed!.attachments).toHaveLength(1);
    const ics = Buffer.from((confirmed!.attachments![0] as { content: string }).content, "base64").toString("utf8");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("SUMMARY:Coupe homme — MWN BARBER");
  });

  it("signale un échec définitif, garde la réservation, puis renvoie à la demande", async () => {
    await mockFail(1, 422);
    await db.asAdmin(adminId, "select public.admin_cancel_booking($1, $2, true)", [bookingId, "Test automatisé"]);
    await drain();

    let [c] = await outbox("cancelled");
    expect(c?.status).toBe("failed");
    expect(c?.last_error).toContain("422");
    expect(await status()).toBe("cancelled");
    const notif = await db.q("select 1 from notifications where booking_id = $1 and type = 'email_failed'", [bookingId]);
    expect(notif.rowCount).toBe(1);
    const ev = await db.q("select details from booking_events where booking_id = $1 and action = 'email_failed'", [bookingId]);
    expect(ev.rowCount).toBe(1);
    expect((await mine()).some((m) => m.subject.startsWith("Rendez-vous annulé"))).toBe(false);

    await db.asAdmin(adminId, "select public.admin_retry_email($1)", [c!.id]);
    await drain();
    [c] = await outbox("cancelled");
    expect(c?.status).toBe("sent");
    expect((await mine()).filter((m) => m.subject === "Rendez-vous annulé — MWN BARBER")).toHaveLength(1);
  });

  it("n'envoie pas un e-mail devenu sans objet", async () => {
    // Un rappel mis en file pour une réservation annulée est écarté, jamais envoyé.
    await db.q(
      "insert into email_outbox (booking_id, template, to_email, payload, idempotency_key) values ($1, 'reminder', $2, '{}', $3)",
      [bookingId, email, `reminder:${bookingId}:test`],
    );
    const before = (await mine()).length;
    const r = await drain();
    expect(r.skipped).toBeGreaterThanOrEqual(1);
    const [rem] = await outbox("reminder");
    expect(rem?.status).toBe("skipped");
    expect((await mine()).length).toBe(before);
  });

  it("client déjà connu avec une nouvelle adresse : l'acceptation arrive à l'adresse saisie pour la demande", async () => {
    const email2 = `client2-${tag}@integration.test`;
    for (const startsAt of freeSlots) {
      try {
        const res = await db.asService<{ create_public_booking: { id: string } }>("select public.create_public_booking($1)", [
          JSON.stringify({ service_id: serviceId, starts_at: startsAt, location_type: "salon", first_name: "Test", last_name: "Intégration", email: email2, phone, comment: null }),
        ]);
        secondId = res.rows[0]!.create_public_booking.id;
        break;
      } catch (e) {
        if (!/slot_unavailable|closed/.test((e as Error).message)) throw e;
      }
    }
    expect(secondId, "aucun créneau libre trouvé dans la base locale").not.toBe("");
    const b = (await db.q<{ client_id: string; contact_email: string | null }>("select client_id, contact_email from bookings where id = $1", [secondId])).rows[0]!;
    const first = (await db.q<{ client_id: string }>("select client_id from bookings where id = $1", [bookingId])).rows[0]!;
    expect(b.client_id).toBe(first.client_id);
    expect(b.contact_email).toBe(email2);

    await drain();
    const forSecond = async () => (await mockEmails()).filter((m) => m.html.includes(secondId) || m.to.includes(email2));
    const adminMail = (await forSecond()).find((m) => m.subject === "Nouvelle demande de réservation — MWN BARBER");
    expect(adminMail?.html).toContain(email2);
    expect(adminMail?.html).not.toContain(email);

    await db.asAdmin(adminId, "select public.admin_accept_booking($1)", [secondId]);
    await drain();
    const accepted = (await forSecond()).filter((m) => m.subject === "Ta demande a été acceptée — MWN BARBER");
    expect(accepted).toHaveLength(1);
    expect(accepted[0]!.to).toEqual([email2]);
    const toOld = (await mockEmails()).filter((m) => m.to.includes(email) && m.html.includes(secondId));
    expect(toOld).toEqual([]);
  });
});
