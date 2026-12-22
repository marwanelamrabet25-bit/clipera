import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { DB_URL, TestDb, parisAt, parisDate, publicPayload } from "./harness";

const d = describe.skipIf(!DB_URL);

d("Réservations : règles métier en base", () => {
  const db = new TestDb();
  let adminId: string;
  let svc: string;

  const book = async (startsAt: string, over: Record<string, unknown> = {}) => {
    const { rows } = await db.as("service_role", "select public.create_public_booking($1) as r", [
      publicPayload(svc, startsAt, over),
    ]);
    return rows[0]!.r as { id: string; reference: string; status: string; price_cents: number };
  };
  const admin = (sql: string, params: unknown[] = []) => db.as("authenticated", sql, params, adminId);
  const booking = async (id: string) => (await db.q("select * from public.bookings where id = $1", [id])).rows[0]!;
  const outbox = async (id: string) =>
    (await db.q("select template, to_email, payload from public.email_outbox where booking_id = $1 order by created_at", [id])).rows;

  beforeAll(async () => {
    await db.setup();
    await db.openEveryDay();
    adminId = await db.createAdmin();
    svc = await db.serviceId();
  }, 60_000);
  afterAll(() => db.teardown());
  beforeEach(async () => {
    await db.q("delete from public.bookings");
    await db.q("delete from public.time_blocks");
    await db.q("delete from public.clients");
    await db.q("delete from private.rate_limits");
  });

  it("demande publique : statut en attente, référence, historique, notification, e-mails en file", async () => {
    const r = await book(parisDate(5, "14:00"));
    expect(r.status).toBe("pending");
    expect(r.reference).toMatch(/^MWN-[A-Z2-9]{6}$/);
    const b = await booking(r.id);
    expect(b.source).toBe("public");
    expect(b.expires_at).not.toBeNull();
    const emails = await outbox(r.id);
    expect(emails.map((e) => e.template).sort()).toEqual(["admin_new_request", "request_received"]);
    expect(emails.find((e) => e.template === "admin_new_request")!.to_email).toBe("@admin");
    const n = await db.q("select type, read_at from public.notifications where booking_id = $1", [r.id]);
    expect(n.rows).toEqual([{ type: "booking_requested", read_at: null }]);
    const ev = await db.q("select actor, action from public.booking_events where booking_id = $1", [r.id]);
    expect(ev.rows).toEqual([{ actor: "client", action: "requested" }]);
  });

  it("refuse un créneau déjà pris, et un créneau qui empiète sur le temps entre clients", async () => {
    await book(parisDate(6, "10:00"));
    await expect(book(parisDate(6, "10:00"), { email: "autre@example.test", phone: "+33698765432" })).rejects.toThrow(/slot_unavailable/);
    // 10:00-10:30 + 10 min de battement : 10:30 est encore occupé, 10:45 est libre.
    await expect(book(parisDate(6, "10:30"), { email: "b@example.test", phone: "+33611111111" })).rejects.toThrow(/slot_unavailable/);
    await expect(book(parisDate(6, "09:45"), { email: "c@example.test", phone: "+33622222222" })).rejects.toThrow(/slot_unavailable/);
    const ok = await book(parisDate(6, "10:45"), { email: "d@example.test", phone: "+33633333333" });
    expect(ok.status).toBe("pending");
  });

  it("double réservation simultanée : 8 demandes en parallèle sur le même créneau, une seule passe", async () => {
    const slot = parisDate(7, "15:00");
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) =>
        book(slot, { email: `p${i}@example.test`, phone: `+3361000000${i}`, first_name: `P${i}` }),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const { rows } = await db.q("select count(*)::int as n from public.bookings where status = 'pending'");
    expect(rows[0]!.n).toBe(1);
  });

  it("la contrainte d'exclusion protège même en écriture directe", async () => {
    const r = await book(parisDate(8, "11:00"));
    const b = await booking(r.id);
    await expect(
      db.q(
        `insert into public.bookings (reference, service_name, duration_minutes, starts_at, ends_at, blocked_from, blocked_until,
           location_type, price_cents, regular_price_cents, price_kind, status, source)
         values ('MWN-TEST01', 'Coupe homme', 30, $1, $2, $1, $2, 'salon', 500, 1000, 'promo', 'confirmed', 'manual')`,
        [b.starts_at, b.ends_at],
      ),
    ).rejects.toThrow(/bookings_no_overlap/);
  });

  it("une période bloquée n'est jamais réservable", async () => {
    await db.q("insert into public.time_blocks (starts_at, ends_at, kind) values ($1, $2, 'block')", [
      parisDate(9, "12:00"), parisDate(9, "18:00"),
    ]);
    await expect(book(parisDate(9, "13:00"))).rejects.toThrow(/slot_unavailable/);
    await expect(book(parisDate(9, "11:45"))).rejects.toThrow(/slot_unavailable/); // finirait à 12h15
    const ok = await book(parisDate(9, "11:30"));
    expect(ok.status).toBe("pending");
  });

  it("une période occupée importée d'un agenda externe bloque le créneau", async () => {
    const { rows } = await db.q<{ id: string }>(
      "insert into public.calendar_connections (provider, secret_encrypted, status) values ('ics', 'x', 'connected') returning id",
    );
    await db.q("insert into public.external_busy (connection_id, starts_at, ends_at) values ($1, $2, $3)", [
      rows[0]!.id, parisDate(10, "16:00"), parisDate(10, "17:00"),
    ]);
    await expect(book(parisDate(10, "16:30"))).rejects.toThrow(/slot_unavailable/);
    await db.q("update public.calendar_connections set busy_enabled = false");
    expect((await book(parisDate(10, "16:30"))).status).toBe("pending");
    await db.q("delete from public.calendar_connections");
  });

  it("respecte les horaires d'ouverture, le délai minimum et l'alignement des créneaux", async () => {
    await expect(book(parisDate(11, "08:30"))).rejects.toThrow(/slot_unavailable/);
    await expect(book(parisDate(11, "18:45"))).rejects.toThrow(/slot_unavailable/); // finirait à 19h15
    await expect(book(parisDate(11, "10:07"))).rejects.toThrow(/slot_unavailable/);
    await expect(book(new Date(Date.now() + 10 * 60_000).toISOString())).rejects.toThrow(/slot_too_soon/);
    expect((await book(parisDate(11, "18:30"))).status).toBe("pending");
  });

  it("changement d'heure : les horaires restent en heure de Paris (28 mars et 31 octobre 2027)", async () => {
    const spring = await book(parisAt("2027-03-28", "09:00"));
    expect((await booking(spring.id)).starts_at.toISOString()).toBe("2027-03-28T07:00:00.000Z");
    await expect(book(parisAt("2027-03-28", "08:45"), { email: "x@example.test", phone: "+33644444444" })).rejects.toThrow(/slot_unavailable/);
    const autumn = await book(parisAt("2027-10-31", "09:00"), { email: "y@example.test", phone: "+33655555555" });
    expect((await booking(autumn.id)).starts_at.toISOString()).toBe("2027-10-31T08:00:00.000Z");
  });

  it("prix : 5 € pendant la promotion, 10 € après sa fin, et le prix enregistré ne change plus", async () => {
    const during = await book(parisAt("2027-01-04", "10:00"));
    const after = await book(parisAt("2027-01-05", "10:00"), { email: "z@example.test", phone: "+33666666666" });
    expect(during.price_cents).toBe(500);
    expect(after.price_cents).toBe(1000);
    expect((await booking(during.id)).price_kind).toBe("promo");
    expect((await booking(after.id)).price_kind).toBe("regular");
    // Changement de tarif ultérieur : les réservations existantes gardent leur prix.
    await db.q("update public.services set price_cents = 1500");
    await db.q("update public.promotions set price_cents = 700");
    expect((await booking(during.id)).price_cents).toBe(500);
    expect((await booking(after.id)).price_cents).toBe(1000);
    await db.q("update public.services set price_cents = 1000");
    await db.q("update public.promotions set price_cents = 500");
  });

  it("promotion « date de la demande » : s'applique selon le jour où la demande est faite", async () => {
    await db.q("update public.promotions set applies_on = 'request', ends_at = now() - interval '1 minute'");
    const r = await book(parisAt("2027-01-03", "10:00"));
    expect(r.price_cents).toBe(1000);
    await db.q("update public.promotions set applies_on = 'appointment', ends_at = '2027-01-05 00:00 Europe/Paris'");
  });

  it("acceptation puis confirmation par le client avec le lien sécurisé", async () => {
    const r = await book(parisDate(12, "10:00"));
    await admin("select public.admin_accept_booking($1)", [r.id]);
    let b = await booking(r.id);
    expect(b.status).toBe("accepted");
    expect(b.confirm_token_hash).toMatch(/^[0-9a-f]{64}$/);
    const accepted = (await outbox(r.id)).find((e) => e.template === "accepted")!;
    const token = accepted.payload.token as string;
    expect(token).toHaveLength(64);
    expect(accepted.to_email).toBe("lucas.martin@example.test");

    await expect(db.as("service_role", "select public.confirm_booking($1)", ["f".repeat(64)])).rejects.toThrow(/invalid_token/);
    const c = await db.as("service_role", "select public.confirm_booking($1) as r", [token]);
    expect(c.rows[0]!.r).toMatchObject({ status: "confirmed", already: false });
    b = await booking(r.id);
    expect(b.status).toBe("confirmed");
    expect(b.expires_at).toBeNull();
    // Deuxième clic : sans effet, sans second e-mail.
    const again = await db.as("service_role", "select public.confirm_booking($1) as r", [token]);
    expect(again.rows[0]!.r.already).toBe(true);
    expect((await outbox(r.id)).filter((e) => e.template === "confirmed")).toHaveLength(1);
    // On ne peut pas accepter deux fois.
    await expect(admin("select public.admin_accept_booking($1)", [r.id])).rejects.toThrow(/invalid_status:confirmed/);
  });

  it("refus : créneau libéré, motif transmis, historique", async () => {
    const slot = parisDate(13, "10:00");
    const r = await book(slot);
    await admin("select public.admin_refuse_booking($1, $2)", [r.id, "Indisponible ce jour-là"]);
    const b = await booking(r.id);
    expect(b.status).toBe("refused");
    expect(b.refusal_reason).toBe("Indisponible ce jour-là");
    const refused = (await outbox(r.id)).find((e) => e.template === "refused")!;
    expect(refused.payload.reason).toBe("Indisponible ce jour-l\u00e0");
    expect((await book(slot, { email: "n@example.test", phone: "+33677777777" })).status).toBe("pending");
  });

  it("expiration d'une demande sans réponse et d'une acceptation non confirmée", async () => {
    const slot = parisDate(14, "10:00");
    const p = await book(slot);
    const a = await book(parisDate(14, "12:00"), { email: "a2@example.test", phone: "+33688888888" });
    await admin("select public.admin_accept_booking($1)", [a.id]);
    const token = (await outbox(a.id)).find((e) => e.template === "accepted")!.payload.token;

    await db.q("update public.bookings set expires_at = now() - interval '1 minute' where id = any($1)", [[p.id, a.id]]);
    // Tant que la maintenance n'est pas passée, le créneau est déjà considéré libre pour l'affichage.
    const busy = await db.as("service_role", "select count(*)::int as n from public.busy_ranges(now(), now() + interval '30 days')");
    expect(busy.rows[0]!.n).toBe(0);
    await expect(db.as("service_role", "select public.confirm_booking($1)", [token])).rejects.toThrow(/expired/);

    const m = await db.as("service_role", "select public.run_maintenance() as r");
    expect(m.rows[0]!.r.expired).toBeGreaterThanOrEqual(1);
    expect((await booking(p.id)).status).toBe("expired");
    expect((await booking(a.id)).status).toBe("expired");
    expect((await outbox(p.id)).map((e) => e.template)).toContain("expired");
    expect((await book(slot, { email: "n2@example.test", phone: "+33699999999" })).status).toBe("pending");
  });

  it("rendez-vous manuel : confirmé par défaut, client créé, conflits refusés, forçage possible sur un blocage", async () => {
    const slot = parisDate(15, "10:00");
    const r = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: slot, first_name: "Yanis", last_name: "Durand", phone: "+33600000001",
      location_type: "home", address_line: "3 rue des Lilas", postal_code: "25510", city: "Pierrefontaine-les-Varans",
    }]);
    const id = r.rows[0]!.r.id;
    const b = await booking(id);
    expect(b).toMatchObject({ status: "confirmed", source: "manual", location_type: "home" });
    // Trajet de 15 min avant et après : la plage occupée commence 15 min plus tôt.
    expect(new Date(b.starts_at).getTime() - new Date(b.blocked_from).getTime()).toBe(15 * 60_000);
    expect((await outbox(id))).toHaveLength(0); // aucun e-mail sans le demander

    await expect(admin("select public.admin_create_booking($1)", [{
      service_id: svc, starts_at: slot, first_name: "Autre", last_name: "Client", phone: "+33600000002",
    }])).rejects.toThrow(/conflict:booking/);

    await db.q("insert into public.time_blocks (starts_at, ends_at) values ($1, $2)", [parisDate(15, "14:00"), parisDate(15, "15:00")]);
    await expect(admin("select public.admin_create_booking($1)", [{
      service_id: svc, starts_at: parisDate(15, "14:00"), first_name: "Ami", last_name: "Proche", phone: "+33600000003",
    }])).rejects.toThrow(/conflict:block/);
    const forced = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: parisDate(15, "14:00"), first_name: "Ami", last_name: "Proche", phone: "+33600000003", force: true,
    }]);
    expect(forced.rows[0]!.r.status).toBe("confirmed");
  });

  it("rendez-vous manuel « en attente du client » : exige un e-mail et envoie le lien de confirmation", async () => {
    await expect(admin("select public.admin_create_booking($1)", [{
      service_id: svc, starts_at: parisDate(16, "10:00"), first_name: "Sans", last_name: "Mail", phone: "+33600000004", status: "accepted",
    }])).rejects.toThrow(/email_required/);
    const r = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: parisDate(16, "10:00"), first_name: "Avec", last_name: "Mail", phone: "+33600000005",
      email: "avec.mail@example.test", status: "accepted",
    }]);
    const emails = await outbox(r.rows[0]!.r.id);
    expect(emails.map((e) => e.template)).toEqual(["accepted"]);
  });

  it("clients : même nom + même téléphone = même fiche ; même téléphone mais autre nom = nouvelle fiche", async () => {
    const a = await book(parisDate(17, "10:00"));
    await admin("select public.admin_cancel_booking($1, null, false)", [a.id]);
    const b = await book(parisDate(17, "12:00"), { email: "autre.mail@example.test" });
    const c = await book(parisDate(17, "14:00"), { first_name: "Hugo", email: "hugo@example.test" });
    const ids = await Promise.all([a, b, c].map(async (x) => (await booking(x.id)).client_id));
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it("client déjà connu avec une nouvelle adresse : tous les e-mails de la demande partent à l'adresse saisie", async () => {
    // Première demande : la fiche est créée avec lucas.martin@example.test.
    const a = await book(parisDate(17, "10:00"));
    await admin("select public.admin_cancel_booking($1, null, false)", [a.id]);
    // Même nom, même téléphone, autre adresse : même fiche, mais la fiche n'est pas modifiée.
    const b = await book(parisDate(17, "12:00"), { email: "Nouvelle.Adresse@example.test" });
    const rb = await booking(b.id);
    expect(rb.client_id).toBe((await booking(a.id)).client_id);
    expect(rb.contact_email).toBe("nouvelle.adresse@example.test");
    expect(rb.contact_phone).toBeNull();
    const fiche = await db.q("select email from public.clients where id = $1", [rb.client_id]);
    expect(fiche.rows[0]!.email).toBe("lucas.martin@example.test");
    // Une demande avec la même adresse que la fiche ne stocke rien de plus.
    expect((await booking(a.id)).contact_email).toBeNull();

    await admin("select public.admin_accept_booking($1)", [b.id]);
    const accepted = (await outbox(b.id)).find((e) => e.template === "accepted")!;
    expect(accepted.to_email).toBe("nouvelle.adresse@example.test");
    await admin("select public.admin_resend_confirmation($1)", [b.id]);
    const resent = (await outbox(b.id)).filter((e) => e.template === "accepted");
    expect(resent.map((e) => e.to_email)).toEqual(["nouvelle.adresse@example.test", "nouvelle.adresse@example.test"]);

    await db.as("service_role", "select public.confirm_booking($1)", [resent[1]!.payload.token]);
    await admin("select public.admin_cancel_booking($1, null, true)", [b.id]);
    const sent = (await outbox(b.id)).map((e) => [e.template, e.to_email]);
    expect(sent).toEqual(expect.arrayContaining([
      ["request_received", "nouvelle.adresse@example.test"],
      ["confirmed", "nouvelle.adresse@example.test"],
      ["cancelled", "nouvelle.adresse@example.test"],
    ]));
    expect(sent.filter(([, to]) => to === "lucas.martin@example.test")).toEqual([]);

    // Effacement du client : les coordonnées saisies sur ses réservations sont effacées aussi.
    await admin("select public.admin_delete_client($1)", [rb.client_id]);
    const after = await booking(b.id);
    expect(after.contact_email).toBeNull();
    expect(after.contact_phone).toBeNull();
  });

  it("client déjà connu avec un nouveau numéro (même e-mail) : le numéro saisi est conservé sur la demande", async () => {
    const a = await book(parisDate(19, "10:00"));
    await admin("select public.admin_cancel_booking($1, null, false)", [a.id]);
    const b = await book(parisDate(19, "12:00"), { phone: "+33611112222" });
    const rb = await booking(b.id);
    expect(rb.client_id).toBe((await booking(a.id)).client_id);
    expect(rb.contact_phone).toBe("+33611112222");
    expect(rb.contact_email).toBeNull();
    // La limite de demandes actives tient compte du numéro saisi.
    await book(parisDate(19, "14:00"), { first_name: "Autre", email: "autre@example.test", phone: "+33611112222" });
    await expect(book(parisDate(19, "16:00"), { first_name: "Encore", email: "encore@example.test", phone: "+33611112222" }))
      .rejects.toThrow(/too_many_requests/);
  });

  it("rendez-vous manuel pour un client existant avec une autre adresse : l'adresse saisie par le barbier est utilisée", async () => {
    const a = await book(parisDate(20, "10:00"));
    const clientId = (await booking(a.id)).client_id;
    const r = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: parisDate(20, "15:00"), client_id: clientId,
      email: "manuel@example.test", status: "accepted",
    }]);
    const id = r.rows[0]!.r.id as string;
    expect((await booking(id)).contact_email).toBe("manuel@example.test");
    expect((await outbox(id)).map((e) => [e.template, e.to_email])).toEqual([["accepted", "manuel@example.test"]]);
    // Sans adresse saisie : l'adresse de la fiche.
    const r2 = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: parisDate(20, "17:00"), client_id: clientId, status: "accepted",
    }]);
    const id2 = r2.rows[0]!.r.id as string;
    expect((await booking(id2)).contact_email).toBeNull();
    expect((await outbox(id2)).map((e) => e.to_email)).toEqual(["lucas.martin@example.test"]);
  });

  it("limite de demandes actives par personne", async () => {
    await book(parisDate(18, "10:00"));
    await book(parisDate(18, "11:00"));
    await expect(book(parisDate(18, "12:00"))).rejects.toThrow(/too_many_requests/);
  });

  it("modification : nouvel horaire contrôlé, changements tracés, client prévenu, rappel réinitialisé", async () => {
    const r = await book(parisDate(19, "10:00"));
    await admin("select public.admin_accept_booking($1)", [r.id]);
    await db.q("update public.bookings set reminder_sent_at = now() where id = $1", [r.id]);
    const other = await book(parisDate(19, "15:00"), { email: "o@example.test", phone: "+33612121212" });

    await expect(admin("select public.admin_update_booking($1, $2)", [r.id, { starts_at: parisDate(19, "15:00") }])).rejects.toThrow(/conflict:booking/);
    const u = await admin("select public.admin_update_booking($1, $2) as r", [r.id, { starts_at: parisDate(19, "16:30"), price_cents: 800 }]);
    expect(u.rows[0]!.r.changed).toBe(true);
    const b = await booking(r.id);
    expect(new Date(b.starts_at).toISOString()).toBe(parisDate(19, "16:30"));
    expect(b.price_kind).toBe("custom");
    expect(b.reminder_sent_at).toBeNull();
    expect(b.calendar_sync_needed).toBe(true);
    const modified = (await outbox(r.id)).find((e) => e.template === "modified")!;
    expect((modified.payload.changes as { field: string }[]).map((c) => c.field).sort()).toEqual(["price", "starts_at"]);
    const ev = await db.q("select action from public.booking_events where booking_id = $1 order by id", [r.id]);
    expect(ev.rows.map((e) => e.action)).toEqual(["requested", "accepted", "updated"]);
    expect(other.status).toBe("pending");
  });

  it("annulation par le client : possible en attente, refusée trop près du rendez-vous", async () => {
    const r = await book(parisDate(20, "10:00"));
    await db.as("service_role", "select public.client_cancel_booking($1)", [r.id]);
    expect((await booking(r.id)).status).toBe("cancelled");
    expect((await outbox(r.id)).map((e) => e.template)).toEqual(expect.arrayContaining(["admin_client_cancelled", "cancelled"]));

    // Rendez-vous dans 3 h, délai d'annulation de 12 h : trop tard.
    const soon = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: new Date(Date.now() + 3 * 3600_000).toISOString(), first_name: "Bientôt", last_name: "Client",
      phone: "+33613131313", email: "soon@example.test", status: "accepted",
    }]);
    await expect(
      db.as("service_role", "select public.client_cancel_booking($1)", [soon.rows[0]!.r.id]),
    ).rejects.toThrow(/too_late/);
  });

  it("terminé : seulement après le début, réversible, compté dans les statistiques", async () => {
    const future = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: parisDate(21, "10:00"), first_name: "Futur", last_name: "Client", phone: "+33614141414",
    }]);
    await expect(admin("select public.admin_complete_booking($1)", [future.rows[0]!.r.id])).rejects.toThrow(/not_started/);

    const past = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: new Date(Date.now() - 2 * 3600_000).toISOString(), first_name: "Passé", last_name: "Client",
      phone: "+33615151515", status: "completed", price_cents: 500,
    }]);
    const stats = await admin("select public.admin_stats(now() - interval '1 day', now() + interval '60 days') as s");
    expect(stats.rows[0]!.s).toMatchObject({ completed: 1, confirmed: 1, revenue_cents: 500 });
    await admin("select public.admin_reopen_booking($1)", [past.rows[0]!.r.id]);
    const s2 = await admin("select public.admin_stats(now() - interval '1 day', now() + interval '60 days') as s");
    expect(s2.rows[0]!.s).toMatchObject({ completed: 0, confirmed: 2, revenue_cents: 0 });
  });

  it("file d'e-mails : deux traitements simultanés ne prennent jamais le même e-mail ; clé d'idempotence unique", async () => {
    for (let i = 0; i < 3; i++) await book(parisDate(22, `1${i}:00`), { email: `q${i}@example.test`, phone: `+3362000000${i}` });
    await db.q("update public.email_outbox set status = 'pending', locked_at = null");
    const [x, y] = await Promise.all([
      db.as("service_role", "select id from public.claim_emails(4)"),
      db.as("service_role", "select id from public.claim_emails(4)"),
    ]);
    const ids = [...x.rows, ...y.rows].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(6);
    await expect(db.q("insert into public.email_outbox (template, to_email, idempotency_key) select template, to_email, idempotency_key from public.email_outbox limit 1"))
      .rejects.toThrow(/duplicate key/);
  });

  it("effacement d'un client : fiche supprimée, réservations anonymisées mais conservées pour les comptes", async () => {
    const r = await admin("select public.admin_create_booking($1) as r", [{
      service_id: svc, starts_at: new Date(Date.now() - 26 * 3600_000).toISOString(), first_name: "Effacé", last_name: "Client",
      phone: "+33616161616", status: "completed", location_type: "home", address_line: "1 rue X", postal_code: "25000", city: "Besançon",
    }]);
    const b0 = await booking(r.rows[0]!.r.id);
    await admin("select public.admin_delete_client($1)", [b0.client_id]);
    const b = await booking(r.rows[0]!.r.id);
    expect(b.client_id).toBeNull();
    expect(b.address_line).toBeNull();
    expect(b.anonymized_at).not.toBeNull();
    expect(b.price_cents).toBe(500);
  });
});
