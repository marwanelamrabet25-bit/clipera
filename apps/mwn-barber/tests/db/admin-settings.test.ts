import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { DB_URL, TestDb, parisDate } from "./harness";

const d = describe.skipIf(!DB_URL);

d("Réglages administrateur : horaires, périodes bloquées, statistiques", () => {
  const db = new TestDb();
  let adminId: string;
  let strangerId: string;
  let svc: string;

  const admin = (sql: string, params: unknown[] = []) => db.as("authenticated", sql, params, adminId);
  const create = async (startsAt: string, over: Record<string, unknown> = {}) =>
    (await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: startsAt, first_name: "Test", last_name: "Réglages", phone: "+33610101010", ...over,
    }])).rows[0]!.r as { id: string };

  beforeAll(async () => {
    await db.setup();
    adminId = await db.createAdmin();
    strangerId = await db.createUser("inconnu@test.local");
    svc = await db.serviceId();
  }, 60_000);
  afterAll(() => db.teardown());
  beforeEach(async () => {
    await db.q("delete from public.bookings");
    await db.q("delete from public.clients");
  });

  it("horaires : remplacement complet, chevauchement refusé, réservé à l'administrateur", async () => {
    await admin("select public.admin_set_opening_hours($1)", [JSON.stringify([
      { weekday: 2, start: "09:00", end: "12:00" },
      { weekday: 2, start: "14:00", end: "19:00" },
    ])]);
    let rows = (await db.q("select weekday, start_time::text, end_time::text from public.opening_hours order by start_time")).rows;
    expect(rows).toEqual([
      { weekday: 2, start_time: "09:00:00", end_time: "12:00:00" },
      { weekday: 2, start_time: "14:00:00", end_time: "19:00:00" },
    ]);

    await expect(admin("select public.admin_set_opening_hours($1)", [JSON.stringify([
      { weekday: 3, start: "09:00", end: "13:00" },
      { weekday: 3, start: "12:00", end: "18:00" },
    ])])).rejects.toThrow(/overlapping_hours/);
    // Rien n'a changé après le refus.
    rows = (await db.q("select weekday from public.opening_hours")).rows;
    expect(rows).toHaveLength(2);

    await expect(db.as("authenticated", "select public.admin_set_opening_hours('[]'::jsonb)", [], strangerId)).rejects.toThrow(/forbidden/);
    await expect(db.as("anon", "select public.admin_set_opening_hours('[]'::jsonb)")).rejects.toThrow(/permission denied/);
  });

  it("compte les rendez-vous actifs qui chevauchent une période à bloquer", async () => {
    const a = await create(parisDate(10, "10:00"));
    await create(parisDate(10, "15:00"), { phone: "+33620202020" });
    const count = async (from: string, to: string) =>
      (await admin("select public.admin_bookings_in_range($1, $2) as n", [from, to])).rows[0]!.n;
    expect(await count(parisDate(10, "09:00"), parisDate(10, "12:00"))).toBe(1);
    expect(await count(parisDate(10, "00:00"), parisDate(11, "00:00"))).toBe(2);
    expect(await count(parisDate(10, "10:30"), parisDate(10, "11:00"))).toBe(0);
    await admin("select public.admin_cancel_booking($1, null, false)", [a.id]);
    expect(await count(parisDate(10, "00:00"), parisDate(11, "00:00"))).toBe(1);
    await expect(db.as("authenticated", "select public.admin_bookings_in_range(now(), now())", [], strangerId)).rejects.toThrow(/forbidden/);
  });

  it("statistiques : terminés et confirmés séparés, annulations, montant prévu, série par jour", async () => {
    const past = new Date(Date.now() - 3 * 3600_000).toISOString();
    await create(past, { status: "completed", price_cents: 500 });
    await create(parisDate(3, "10:00"), { price_cents: 1000, phone: "+33630303030" });
    const c = await create(parisDate(4, "10:00"), { price_cents: 1000, phone: "+33640404040" });
    await admin("select public.admin_cancel_booking($1, 'test', false)", [c.id]);

    const s = (await admin("select public.admin_stats(now() - interval '2 days', now() + interval '30 days', 'day') as s")).rows[0]!.s;
    expect(s).toMatchObject({
      completed: 1,
      confirmed: 1,
      cancelled: 1,
      revenue_cents: 500,
      expected_cents: 1000,
      manual: 3,
      requests: 0,
    });
    expect(s.series).toHaveLength(1);
    expect(s.series[0]).toMatchObject({ completed: 1, revenue_cents: 500 });
    expect(s.series[0].bucket).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await expect(admin("select public.admin_stats(now(), now(), 'hour')")).rejects.toThrow(/invalid_bucket/);
  });
});
