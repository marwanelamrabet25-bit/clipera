import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DB_URL, TestDb, parisDate, publicPayload } from "./harness";

const d = describe.skipIf(!DB_URL);

d("Sécurité de la base (RLS et droits)", () => {
  const db = new TestDb();
  let adminId: string;
  let strangerId: string;
  let bookingId: string;

  beforeAll(async () => {
    await db.setup();
    await db.openEveryDay();
    adminId = await db.createAdmin();
    strangerId = await db.createUser("intrus@test.local");
    const svc = await db.serviceId();
    const { rows } = await db.as("service_role", "select public.create_public_booking($1) as r", [
      publicPayload(svc, parisDate(3, "10:00")),
    ]);
    bookingId = rows[0]!.r.id;
  }, 60_000);
  afterAll(() => db.teardown());

  const tables = [
    "settings", "opening_hours", "time_blocks", "services", "promotions", "clients", "bookings",
    "booking_events", "email_outbox", "email_attempts", "notifications", "calendar_connections",
    "calendar_event_links", "external_busy", "audit_log", "admins",
  ];

  it.each(tables)("le rôle anonyme ne peut pas lire %s", async (t) => {
    await expect(db.as("anon", `select * from public.${t} limit 1`)).rejects.toThrow(/permission denied/);
  });

  it("le rôle anonyme ne peut appeler aucune fonction (ni publique ni admin)", async () => {
    await expect(db.as("anon", "select public.create_public_booking('{}'::jsonb)")).rejects.toThrow(/permission denied/);
    await expect(db.as("anon", "select public.confirm_booking('x')")).rejects.toThrow(/permission denied/);
    await expect(db.as("anon", "select public.admin_accept_booking($1)", [bookingId])).rejects.toThrow(/permission denied/);
    await expect(db.as("anon", "select * from public.busy_ranges(now(), now() + interval '1 day')")).rejects.toThrow(/permission denied/);
  });

  it("un utilisateur connecté non administrateur ne voit rien et ne peut rien faire", async () => {
    const r = await db.as("authenticated", "select count(*)::int as n from public.bookings", [], strangerId);
    expect(r.rows[0]!.n).toBe(0);
    const c = await db.as("authenticated", "select count(*)::int as n from public.clients", [], strangerId);
    expect(c.rows[0]!.n).toBe(0);
    await expect(db.as("authenticated", "select public.admin_accept_booking($1)", [bookingId], strangerId)).rejects.toThrow(/forbidden/);
    await expect(db.as("authenticated", "select public.admin_stats(now() - interval '1 day', now())", [], strangerId)).rejects.toThrow(/forbidden/);
    // Impossible de se déclarer administrateur.
    await expect(
      db.as("authenticated", "insert into public.admins (user_id) values ($1)", [strangerId], strangerId),
    ).rejects.toThrow(/permission denied/);
    // Impossible de modifier les paramètres.
    const u = await db.as("authenticated", "update public.settings set booking_enabled = false returning id", [], strangerId);
    expect(u.rowCount).toBe(0);
  });

  it("un utilisateur connecté ne peut pas appeler les fonctions réservées au serveur", async () => {
    await expect(db.as("authenticated", "select public.create_public_booking('{}'::jsonb)", [], adminId)).rejects.toThrow(/permission denied/);
    await expect(db.as("authenticated", "select public.confirm_booking('x')", [], adminId)).rejects.toThrow(/permission denied/);
    await expect(db.as("authenticated", "select * from public.claim_emails(1)", [], adminId)).rejects.toThrow(/permission denied/);
  });

  it("l'administrateur lit les réservations mais ne peut pas les modifier en direct", async () => {
    const r = await db.as("authenticated", "select count(*)::int as n from public.bookings", [], adminId);
    expect(r.rows[0]!.n).toBe(1);
    await expect(
      db.as("authenticated", "update public.bookings set status = 'confirmed' where id = $1", [bookingId], adminId),
    ).rejects.toThrow(/permission denied/);
  });

  it("les secrets ne sont jamais lisibles depuis le navigateur, même par l'administrateur", async () => {
    await expect(
      db.as("authenticated", "select secret_encrypted from public.calendar_connections", [], adminId),
    ).rejects.toThrow(/permission denied/);
    await expect(
      db.as("authenticated", "select ics_feed_token_encrypted from public.settings", [], adminId),
    ).rejects.toThrow(/permission denied/);
    const ok = await db.as("authenticated", "select business_name from public.settings", [], adminId);
    expect(ok.rows[0]!.business_name).toBe("MWN BARBER");
  });

  it("les fonctions privées ne sont pas exécutables par les rôles de l'API", async () => {
    await expect(db.as("authenticated", "select private.expire_stale()", [], adminId)).rejects.toThrow(/permission denied/);
    await expect(db.as("anon", "select private.new_token()")).rejects.toThrow(/permission denied/);
  });

  it("la limitation des tentatives bloque au-delà du seuil", async () => {
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      const r = await db.as("service_role", "select public.check_rate_limit('test:ip', 3, 3600) as ok");
      results.push(r.rows[0]!.ok);
    }
    expect(results).toEqual([true, true, true, false]);
  });

  it("les modifications de configuration sont journalisées sans secret", async () => {
    await db.as("authenticated", "update public.settings set buffer_minutes = 5", [], adminId);
    const { rows } = await db.q("select actor_user_id, action from public.audit_log where action = 'settings.update' order by id desc limit 1");
    expect(rows[0]).toMatchObject({ actor_user_id: adminId, action: "settings.update" });
  });
});
