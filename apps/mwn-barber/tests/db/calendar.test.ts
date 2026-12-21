import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DB_URL, TestDb, parisDate, publicPayload } from "./harness";

const d = describe.skipIf(!DB_URL);

d("Agendas externes : périodes occupées et suivi de synchronisation", () => {
  const db = new TestDb();
  let adminId: string;
  let svc: string;
  let conn: string;

  beforeAll(async () => {
    await db.setup();
    await db.openEveryDay();
    adminId = await db.createAdmin();
    svc = await db.serviceId();
    const { rows } = await db.q(
      `insert into public.calendar_connections (provider, label, server_url, username, secret_encrypted, busy_enabled, push_enabled, status)
       values ('caldav', 'Test', 'https://caldav.example.test', 'test', 'v1.chiffré', true, true, 'connected') returning id`,
    );
    conn = rows[0]!.id;
  }, 60_000);
  afterAll(() => db.teardown());

  it("replace_external_busy remplace les périodes de la fenêtre et bloque les créneaux publics", async () => {
    const start = parisDate(4, "11:00");
    const end = parisDate(4, "12:00");
    const from = parisDate(0, "00:00");
    const to = parisDate(30, "00:00");
    const r = await db.as("service_role", "select public.replace_external_busy($1, $2, $3, $4) as n", [
      conn,
      JSON.stringify([{ start, end }, { start: end, end: start } /* invalide : ignorée */]),
      from,
      to,
    ]);
    expect(r.rows[0]!.n).toBe(1);
    await expect(
      db.as("service_role", "select public.create_public_booking($1)", [publicPayload(svc, parisDate(4, "11:15"))]),
    ).rejects.toThrow(/slot_unavailable/);

    // Un nouvel import sans cette période la libère.
    await db.as("service_role", "select public.replace_external_busy($1, '[]', $2, $3)", [conn, from, to]);
    const ok = await db.as("service_role", "select public.create_public_booking($1) as r", [publicPayload(svc, parisDate(4, "11:15"))]);
    expect(ok.rows[0]!.r.status).toBe("pending");
  });

  it("les périodes importées ne contiennent ni titre ni détail, et restent invisibles hors administration", async () => {
    const cols = await db.q(
      "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'external_busy' order by column_name",
    );
    expect(cols.rows.map((c) => c.column_name)).toEqual(["connection_id", "ends_at", "fetched_at", "id", "starts_at"]);
    await expect(db.as("anon", "select * from public.external_busy")).rejects.toThrow(/permission denied/);
  });

  it("seul le serveur peut importer des périodes ou marquer une synchronisation", async () => {
    await expect(
      db.as("authenticated", "select public.replace_external_busy($1, '[]', now(), now())", [conn], adminId),
    ).rejects.toThrow(/permission denied/);
    await expect(
      db.as("authenticated", "select public.mark_calendar_synced(gen_random_uuid(), now())", [], adminId),
    ).rejects.toThrow(/permission denied/);
  });

  it("mark_calendar_synced ne modifie pas la date de mise à jour et ignore une réservation modifiée entre-temps", async () => {
    const created = await db.as("authenticated", "select public.admin_create_booking($1) as r", [
      JSON.stringify({
        first_name: "Agenda",
        last_name: "Test",
        phone: "+33612121212",
        starts_at: parisDate(6, "15:00"),
        duration_minutes: 30,
        service_id: svc,
        location_type: "salon",
        send_email: false,
      }),
    ], adminId);
    const id = created.rows[0]!.r.id as string;
    // updated_at::text : précision à la microseconde, comme la renvoie l'API (une Date JS s'arrête à la milliseconde).
    const before = (await db.q("select updated_at::text as updated_at, calendar_sync_needed from public.bookings where id = $1", [id])).rows[0]!;
    expect(before.calendar_sync_needed).toBe(true);

    const stale = await db.as("service_role", "select public.mark_calendar_synced($1, $2) as ok", [id, new Date(0).toISOString()]);
    expect(stale.rows[0]!.ok).toBe(false);

    const ok = await db.as("service_role", "select public.mark_calendar_synced($1, $2) as ok", [id, before.updated_at]);
    expect(ok.rows[0]!.ok).toBe(true);
    const after = (await db.q("select updated_at::text as updated_at, calendar_sync_needed from public.bookings where id = $1", [id])).rows[0]!;
    expect(after.calendar_sync_needed).toBe(false);
    expect(after.updated_at).toBe(before.updated_at);

    // Une modification de l'heure redemande la synchronisation.
    await db.as("authenticated", "select public.admin_update_booking($1, $2, false, false)", [
      id,
      JSON.stringify({ starts_at: parisDate(6, "16:00") }),
    ], adminId);
    const moved = (await db.q("select calendar_sync_needed from public.bookings where id = $1", [id])).rows[0]!;
    expect(moved.calendar_sync_needed).toBe(true);
  });

  it("le secret chiffré n'est jamais lisible par la session administrateur", async () => {
    await expect(
      db.as("authenticated", "select secret_encrypted from public.calendar_connections", [], adminId),
    ).rejects.toThrow(/permission denied/);
    const ok = await db.as("authenticated", "select label, status, available_calendars from public.calendar_connections", [], adminId);
    expect(ok.rows[0]!.label).toBe("Test");
  });

  it("le journal d'audit ne retient pas les changements d'état de synchronisation ni le secret", async () => {
    await db.q("update public.calendar_connections set status = 'error', last_error = 'x', last_sync_at = now() where id = $1", [conn]);
    const audits = await db.q("select action, details from public.audit_log where action like 'calendar_connections.%' order by at");
    expect(audits.rows.map((a) => a.action)).toEqual(["calendar_connections.insert"]);
    expect(JSON.stringify(audits.rows)).not.toContain("chiffré");
  });
});
