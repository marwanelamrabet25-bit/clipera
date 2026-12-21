import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DB_URL, TestDb, parisDate } from "./harness";

const d = describe.skipIf(!DB_URL);

d("Calendriers connectés : opérations d'administration", () => {
  const db = new TestDb();
  let adminId: string;
  let strangerId: string;
  let svc: string;
  const admin = (sql: string, params: unknown[] = []) => db.as("authenticated", sql, params, adminId);
  const caldav = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ provider: "caldav", label: "iCloud", server_url: "https://caldav.example.test", username: "test@example.test", secret_encrypted: "v1.chiffré", ...over });

  beforeAll(async () => {
    await db.setup();
    adminId = await db.createAdmin();
    strangerId = await db.createUser("inconnu@test.local");
    svc = await db.serviceId();
  }, 60_000);
  afterAll(() => db.teardown());

  it("crée une connexion « en attente », un seul calendrier Apple, auteur enregistré, secret absent du journal", async () => {
    const id = (await admin("select public.admin_create_calendar_connection($1) as id", [caldav()])).rows[0]!.id;
    const row = (await db.q("select status, push_enabled, busy_enabled from public.calendar_connections where id = $1", [id])).rows[0];
    expect(row).toEqual({ status: "pending", push_enabled: true, busy_enabled: true });
    await expect(admin("select public.admin_create_calendar_connection($1)", [caldav()])).rejects.toThrow(/caldav_exists/);
    // Un abonnement ICS reste possible en plus.
    const ics = (await admin("select public.admin_create_calendar_connection($1) as id", [
      JSON.stringify({ provider: "ics", label: "Perso", secret_encrypted: "v1.lien" }),
    ])).rows[0]!.id;
    expect((await db.q("select push_enabled from public.calendar_connections where id = $1", [ics])).rows[0]!.push_enabled).toBe(false);

    const audit = (await db.q("select actor_user_id, details from public.audit_log where action = 'calendar_connections.insert' order by at")).rows;
    expect(audit).toHaveLength(2);
    expect(audit[0]!.actor_user_id).toBe(adminId);
    expect(JSON.stringify(audit)).not.toContain("chiffré");
    expect(JSON.stringify(audit)).not.toContain("v1.lien");

    await expect(admin("select public.admin_create_calendar_connection($1)", [JSON.stringify({ provider: "ics", secret_encrypted: "" })])).rejects.toThrow(/invalid_input/);
    await expect(db.as("authenticated", "select public.admin_create_calendar_connection($1)", [caldav()], strangerId)).rejects.toThrow(/forbidden/);
    await expect(db.as("anon", "select public.admin_create_calendar_connection($1)", [caldav()])).rejects.toThrow(/permission denied/);
  });

  it("supprime une connexion avec ses périodes occupées", async () => {
    const id = (await db.q("select id from public.calendar_connections where provider = 'ics'")).rows[0]!.id;
    await db.as("service_role", "select public.replace_external_busy($1, $2, now(), now() + interval '10 days')", [
      id, JSON.stringify([{ start: parisDate(2, "10:00"), end: parisDate(2, "11:00") }]),
    ]);
    expect((await db.q("select count(*)::int as n from public.external_busy where connection_id = $1", [id])).rows[0]!.n).toBe(1);
    await expect(db.as("authenticated", "select public.admin_delete_calendar_connection($1)", [id], strangerId)).rejects.toThrow(/forbidden/);
    expect((await admin("select public.admin_delete_calendar_connection($1) as ok", [id])).rows[0]!.ok).toBe(true);
    expect((await db.q("select count(*)::int as n from public.external_busy where connection_id = $1", [id])).rows[0]!.n).toBe(0);
    expect((await admin("select public.admin_delete_calendar_connection($1) as ok", [id])).rows[0]!.ok).toBe(false);
  });

  it("lien d'abonnement : empreinte au format attendu, révocation, jamais lisible par le navigateur", async () => {
    const hash = "a".repeat(64);
    await admin("select public.admin_set_ics_feed($1, $2)", [hash, "v1.jeton"]);
    expect((await db.q("select ics_feed_token_hash from public.settings")).rows[0]!.ics_feed_token_hash).toBe(hash);
    await expect(admin("select public.admin_set_ics_feed($1, $2)", ["pas-une-empreinte", "x"])).rejects.toThrow(/invalid_input/);
    await expect(admin("select public.admin_set_ics_feed($1, null)", [hash])).rejects.toThrow(/invalid_input/);
    await expect(admin("select ics_feed_token_encrypted from public.settings")).rejects.toThrow(/permission denied/);
    await admin("select public.admin_set_ics_feed(null, null)");
    expect((await db.q("select ics_feed_token_hash, ics_feed_token_encrypted from public.settings")).rows[0]).toEqual({
      ics_feed_token_hash: null, ics_feed_token_encrypted: null,
    });
    const audit = JSON.stringify((await db.q("select details from public.audit_log where action = 'settings.update'")).rows);
    expect(audit).not.toContain(hash);
    expect(audit).not.toContain("v1.jeton");
  });

  it("re-synchronisation : marque les rendez-vous confirmés récents et à venir, sans changer leur date de modification", async () => {
    const mk = async (startsAt: string, status = "confirmed", phone = "+33650505050") =>
      (await admin("select public.admin_create_booking($1) as r", [{
        service_id: svc, starts_at: startsAt, first_name: "Sync", last_name: "Test", phone, status, force: true,
      }])).rows[0]!.r.id as string;
    const future = await mk(parisDate(3, "10:00"));
    const old = await mk(new Date(Date.now() - 60 * 86400_000).toISOString(), "completed", "+33651515151");
    await db.q("update public.bookings set calendar_sync_needed = false");
    const before = (await db.q("select updated_at::text from public.bookings where id = $1", [future])).rows[0]!.updated_at;
    expect((await admin("select public.admin_flag_calendar_resync() as n")).rows[0]!.n).toBe(1);
    const rows = (await db.q("select id, calendar_sync_needed, updated_at::text from public.bookings")).rows;
    expect(rows.find((r) => r.id === future)).toMatchObject({ calendar_sync_needed: true, updated_at: before });
    expect(rows.find((r) => r.id === old)!.calendar_sync_needed).toBe(false);
  });
});
