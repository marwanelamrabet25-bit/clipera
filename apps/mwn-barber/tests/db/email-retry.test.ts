import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DB_URL, TestDb, parisDate, publicPayload } from "./harness";

const d = describe.skipIf(!DB_URL);

d("Renvoi d'un e-mail en échec", () => {
  const db = new TestDb();
  let adminId: string;
  let svc: string;
  const admin = (sql: string, params: unknown[] = []) => db.as("authenticated", sql, params, adminId);

  beforeAll(async () => {
    await db.setup();
    await db.openEveryDay();
    adminId = await db.createAdmin();
    svc = await db.serviceId();
  }, 60_000);
  afterAll(() => db.teardown());

  it("e-mail « acceptée » en échec : un nouveau lien est créé, l'ancien ne fonctionne plus", async () => {
    const { rows } = await db.as("service_role", "select public.create_public_booking($1) as r", [publicPayload(svc, parisDate(6, "10:00"))]);
    const id = (rows[0]!.r as { id: string }).id;
    await admin("select public.admin_accept_booking($1)", [id]);
    const first = (await db.q("select id, payload->>'token' as token from public.email_outbox where booking_id = $1 and template = 'accepted'", [id])).rows[0]!;
    // Échec définitif simulé : jeton effacé, comme le fait l'envoi.
    await db.q("update public.email_outbox set status = 'failed', payload = '{}'::jsonb, last_error = '422' where id = $1", [first.id]);

    await admin("select public.admin_retry_email($1)", [first.id]);
    const mails = (await db.q("select id, status, payload from public.email_outbox where booking_id = $1 and template = 'accepted' order by created_at", [id])).rows;
    expect(mails).toHaveLength(2);
    expect(mails[0]).toMatchObject({ id: first.id, status: "skipped" });
    expect(mails[1]!.status).toBe("pending");
    const token = mails[1]!.payload.token as string;
    expect(token).toBeTruthy();
    await expect(db.as("service_role", "select public.confirm_booking($1)", [first.token])).rejects.toThrow(/invalid_token/);
    const r = await db.as("service_role", "select public.confirm_booking($1) as r", [token]);
    expect(r.rows[0]!.r.status).toBe("confirmed");
  });

  it("autre e-mail en échec : remis en file avec de nouvelles tentatives", async () => {
    const { rows } = await db.as("service_role", "select public.create_public_booking($1) as r", [publicPayload(svc, parisDate(7, "11:00"), { email: "autre@example.test", phone: "+33698765432" })]);
    const id = (rows[0]!.r as { id: string }).id;
    const m = (await db.q("select id from public.email_outbox where booking_id = $1 and template = 'admin_new_request'", [id])).rows[0]!;
    await db.q("update public.email_outbox set status = 'failed', attempts = 6, max_attempts = 6 where id = $1", [m.id]);
    await admin("select public.admin_retry_email($1)", [m.id]);
    const after = (await db.q("select status, max_attempts from public.email_outbox where id = $1", [m.id])).rows[0]!;
    expect(after).toMatchObject({ status: "pending", max_attempts: 9 });
  });

  it("réservé à l'administrateur", async () => {
    const m = (await db.q("select id from public.email_outbox limit 1")).rows[0]!;
    const user = await db.createUser("intrus@example.test");
    await expect(db.as("authenticated", "select public.admin_retry_email($1)", [m.id], user)).rejects.toThrow(/forbidden/);
    await expect(db.as("anon", "select public.admin_retry_email($1)", [m.id])).rejects.toThrow(/permission denied/);
  });
});
