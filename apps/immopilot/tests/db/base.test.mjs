// Tests de la base réelle (Supabase local démarré). Chaque test tourne dans une transaction annulée à la fin.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.IMMOPILOT_TEST_DB ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres", max: 4 });
after(() => pool.end());

/** Transaction annulée + bascule d'identité (rôle authenticated + jeton) comme le fait l'API Supabase. */
async function sandbox(fn) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const db = {
      admin: async (sql, p) => { await c.query("reset role"); return (await c.query(sql, p)).rows; },
      as: async (uid, sql, p) => {
        await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid, role: "authenticated" })]);
        await c.query("set local role authenticated");
        try { return (await c.query(sql, p)).rows; } finally { await c.query("reset role").catch(() => {}); await c.query("select set_config('request.jwt.claims', '', true)").catch(() => {}); }
      },
      fails: async (uid, sql, p, re) => {
        await c.query("savepoint s");
        await assert.rejects(() => db.as(uid, sql, p), re ?? /./);
        await c.query("rollback to savepoint s");
      },
      /** Un compte et son espace, ouvert comme s'il était abonné. `ferme` : jamais activé. */
      user: async (first, last, ferme = false) => {
        const id = randomUUID();
        await db.admin("insert into auth.users(id, email, email_confirmed_at, raw_user_meta_data, aud, role) values ($1,$2,now(),$3,'authenticated','authenticated')",
          [id, `${id}@exemple.test`, { first_name: first, last_name: last }]);
        const [{ active_organization_id: org }] = await db.admin("select active_organization_id from profiles where id=$1", [id]);
        if (!ferme) await db.ouvrir(org);
        return { id, org };
      },
      ouvrir: (org, jusqua = "infinity", offert = true) => db.admin("insert into subscriptions(organization_id, offered, access_until) values ($1,$3,$2) on conflict (organization_id) do update set offered=excluded.offered, access_until=excluded.access_until", [org, jusqua, offert]),
      join: (org, uid, role) => db.admin("insert into organization_members(organization_id,user_id,role) values ($1,$2,$3)", [org, uid, role]),
      contact: async (u, last, extra = {}) => {
        const f = { organization_id: u.org, last_name: last, assigned_to: u.id, ...extra }; const k = Object.keys(f);
        return (await db.as(u.id, `insert into contacts(${k}) values (${k.map((_, i) => "$" + (i + 1))}) returning *`, Object.values(f)))[0];
      },
      property: async (u, extra = {}, status = "Commercialisation") => {
        const [s] = await db.admin("select id from property_statuses where organization_id=$1 and label=$2", [u.org, status]);
        const f = { organization_id: u.org, reference: randomUUID().slice(0, 8), type: "maison", city: "Valdahon", price: 240000, status_id: s.id, assigned_to: u.id, ...extra }; const k = Object.keys(f);
        return (await db.as(u.id, `insert into properties(${k}) values (${k.map((_, i) => "$" + (i + 1))}) returning *`, Object.values(f)))[0];
      },
      stage: async (org, label) => (await db.admin("select id from pipeline_stages where organization_id=$1 and label=$2", [org, label]))[0].id,
    };
    await fn(db);
  } finally { await c.query("rollback").catch(() => {}); c.release(); }
}

test("inscription : profil, espace personnel, rôle propriétaire et réglages créés", () => sandbox(async (db) => {
  const a = await db.user("Alice", "Durand");
  const [o] = await db.as(a.id, "select o.name, m.role from organizations o join organization_members m on m.organization_id=o.id");
  assert.deepEqual(o, { name: "Espace de Alice Durand", role: "proprietaire" });
  assert.equal((await db.as(a.id, "select * from pipeline_stages")).length, 11);
  assert.equal((await db.as(a.id, "select * from property_statuses")).length, 9);
  assert.equal((await db.as(a.id, "select * from automation_rules")).length, 8);
}));

test("isolation : aucune table d'une autre organisation n'est lisible ni modifiable", () => sandbox(async (db) => {
  const a = await db.user("A", "A"), b = await db.user("B", "B");
  const c = await db.contact(a, "Secret"); const p = await db.property(a, { owner_id: c.id });
  await db.as(a.id, "insert into tasks(organization_id,title) values ($1,'x')", [a.org]);
  const tables = await db.admin(`select table_name t from information_schema.columns where table_schema='public' and column_name='organization_id'
    and table_name in (select tablename from pg_tables where schemaname='public')`);
  assert.ok(tables.length >= 30);
  // Fermées à tous depuis l'application : compteur des mandats, anciennes conversations conservées, essais et emails de l'abonnement.
  const closed = ["mandate_counters", "ai_conversations", "ai_messages", "ai_action_proposals", "trial_uses", "sent_emails"];
  for (const { t } of tables) if (!closed.includes(t)) assert.equal((await db.as(b.id, `select 1 from ${t} where organization_id=$1`, [a.org])).length, 0, t);
  for (const t of closed.slice(1)) await db.fails(a.id, `select 1 from ${t}`, [], /permission denied/);
  assert.equal((await db.as(b.id, "update contacts set last_name='pirate' where id=$1 returning id", [c.id])).length, 0);
  assert.equal((await db.as(b.id, "delete from properties where id=$1 returning id", [p.id])).length, 0);
  await db.fails(b.id, "insert into contacts(organization_id,last_name) values ($1,'x')", [a.org], /row-level security/);
  // Lien croisé : B ne peut pas rattacher sa tâche au client de A.
  await db.fails(b.id, "insert into tasks(organization_id,title,contact_id) values ($1,'x',$2)", [b.org, c.id], /foreign key/);
  assert.equal((await db.as(b.id, "select * from profiles where id=$1", [a.id])).length, 0);
  for (const fn of ["get_alerts($1)", "global_search($1,'secret')", "match_buyers($1)", "missing_documents($1)"]) assert.equal((await db.as(b.id, `select * from ${fn}`, [a.org])).length, 0, fn);
}));

test("toutes les tables publiques ont la RLS et rien n'est accessible aux anonymes", () => sandbox(async (db) => {
  assert.deepEqual(await db.admin("select relname from pg_class where relnamespace='public'::regnamespace and relkind='r' and not relrowsecurity"), []);
  assert.deepEqual(await db.admin("select table_name from information_schema.role_table_grants where grantee='anon' and table_schema='public'"), []);
}));

test("rôles : l'assistant ne touche ni aux biens ni aux mandats ; l'agent ne règle pas l'agence", () => sandbox(async (db) => {
  const o = await db.user("Olga", "O"), as = await db.user("As", "S"), ag = await db.user("Ag", "T");
  await db.join(o.org, as.id, "assistant"); await db.join(o.org, ag.id, "agent");
  const p = await db.property(o);
  assert.equal((await db.as(as.id, "update properties set price=1 where id=$1 returning id", [p.id])).length, 0);
  assert.equal((await db.as(ag.id, "update properties set price=230000 where id=$1 returning id", [p.id])).length, 1);
  assert.equal((await db.as(ag.id, "delete from properties where id=$1 returning id", [p.id])).length, 0);
  await db.as(as.id, "insert into contacts(organization_id,last_name) values ($1,'ok')", [o.org]);
  assert.equal((await db.as(ag.id, "update automation_rules set enabled=false where organization_id=$1 returning rule", [o.org])).length, 0);
  assert.equal((await db.as(ag.id, "select * from audit_logs where organization_id=$1", [o.org])).length, 0);
  assert.ok((await db.as(o.id, "select * from audit_logs where action='bien.prix'")).length === 1);
}));

test("rôles : pas d'auto-promotion, un administrateur ne touche pas au propriétaire, il en reste toujours un", () => sandbox(async (db) => {
  const o = await db.user("O", "O"), ad = await db.user("A", "D"), ag = await db.user("A", "G");
  await db.join(o.org, ad.id, "administrateur"); await db.join(o.org, ag.id, "agent");
  assert.equal((await db.as(ag.id, "update organization_members set role='administrateur' where user_id=$1 and organization_id=$2 returning role", [ag.id, o.org])).length, 0);
  await db.fails(ad.id, "update organization_members set role='proprietaire' where user_id=$1 and organization_id=$2", [ad.id, o.org], /owner_only/);
  await db.fails(ad.id, "delete from organization_members where user_id=$1 and organization_id=$2", [o.id, o.org], /owner_only/);
  await db.fails(o.id, "update organization_members set role='agent' where user_id=$1 and organization_id=$2", [o.id, o.org], /last_owner/);
  await db.fails(ag.id, "insert into organization_members(organization_id,user_id,role) values ($1,$2,'agent')", [ad.org, ag.id], /permission denied/);
  await db.fails(ag.id, "update profiles set active_organization_id=$1 where id=$2", [ad.org, ag.id], /row-level security/);
}));

test("invitation : bon destinataire uniquement, une seule fois, expiration respectée", () => sandbox(async (db) => {
  const o = await db.user("O", "O"), i = await db.user("I", "I"), x = await db.user("X", "X");
  const mk = (tok, exp = "7 days") => db.as(o.id, "insert into invitations(organization_id,email,role,token_hash,expires_at) values ($1,$2,'agent',$3,now()+$4::interval)", [o.org, `${i.id}@exemple.test`, createHash("sha256").update(tok).digest("hex"), exp]);
  await mk("jeton-1"); await mk("jeton-2", "-1 day");
  await db.fails(x.id, "select accept_invitation('jeton-1')", [], /invitation_other_email/);
  await db.fails(i.id, "select accept_invitation('jeton-2')", [], /invitation_invalid/);
  await db.as(i.id, "select accept_invitation('jeton-1')");
  assert.equal((await db.as(i.id, "select role from organization_members where organization_id=$1 and user_id=$2", [o.org, i.id]))[0].role, "agent");
  await db.fails(i.id, "select accept_invitation('jeton-1')", [], /invitation_invalid/);
}));

test("registre des mandats : numéros continus, inscription définitive", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); const c = await db.contact(a, "Vendeur", { city: "Vercel" }); const p = await db.property(a);
  const add = (st) => db.as(a.id, `insert into mandates(organization_id,type,status,property_id,contact_id,signed_at,ends_at,number) values ($1,'exclusif',$2,$3,$4,current_date-1,current_date+90,999) returning *`, [a.org, st, p.id, c.id]);
  const [m1] = await add("actif"), [d] = await add("brouillon"), [m2] = await add("actif");
  assert.deepEqual([m1.number, d.number, m2.number], [1, null, 2]);
  assert.equal(m1.register_snapshot.mandant, "Vendeur");
  const [d2] = await db.as(a.id, "update mandates set status='actif' where id=$1 returning number", [d.id]);
  assert.equal(d2.number, 3);
  await db.fails(a.id, "delete from mandates where id=$1", [m1.id], /mandate_registered/);
  await db.fails(a.id, "update mandates set number=12 where id=$1", [m1.id], /mandate_registered/);
  await db.fails(a.id, "update mandates set signed_at=current_date-5 where id=$1", [m1.id], /mandate_registered/);
  await db.fails(a.id, "update mandates set status='brouillon' where id=$1", [m1.id], /mandate_registered/);
  await db.as(a.id, "update mandates set ends_at=current_date+120 where id=$1", [m1.id]);
  await db.fails(a.id, "insert into mandates(organization_id,type,status,property_id,contact_id) values ($1,'simple','actif',$2,$3)", [a.org, p.id, c.id], /mandate_incomplete/);
}));

test("RGPD : effacement complet, ou anonymisation si un mandat est au registre", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); const c1 = await db.contact(a, "Simple"), c2 = await db.contact(a, "Mandant", { email: "m@exemple.test" }); const p = await db.property(a);
  await db.as(a.id, "insert into communications(organization_id,contact_id,channel,body) values ($1,$2,'note','privé')", [a.org, c2.id]);
  await db.as(a.id, "insert into mandates(organization_id,type,status,property_id,contact_id,signed_at,ends_at) values ($1,'simple','actif',$2,$3,current_date,current_date+90)", [a.org, p.id, c2.id]);
  assert.equal((await db.as(a.id, "select erase_contact($1) r", [c1.id]))[0].r, "supprime");
  assert.equal((await db.as(a.id, "select erase_contact($1) r", [c2.id]))[0].r, "anonymise");
  const [r] = await db.as(a.id, "select * from contacts where id=$1", [c2.id]);
  assert.equal(r.email, null); assert.equal(r.display_name, "Contact anonymisé");
  assert.equal((await db.as(a.id, "select * from communications where contact_id=$1", [c2.id])).length, 0);
  assert.equal((await db.as(a.id, "select register_snapshot->>'mandant' m from mandates where contact_id=$1", [c2.id]))[0].m, "Mandant");
}));

test("visite : rendez-vous → visite → compte rendu → timeline, date de contact et statut", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); const c = await db.contact(a, "Dupont"); const p = await db.property(a);
  const [ap] = await db.as(a.id, "insert into appointments(organization_id,type,title,starts_at,ends_at,contact_id,property_id,assigned_to) values ($1,'visite','Visite',now()-interval '3 hours',now()-interval '2 hours',$2,$3,$4) returning id", [a.org, c.id, p.id, a.id]);
  const [v] = await db.as(a.id, "select * from visits where appointment_id=$1", [ap.id]);
  assert.equal(v.status, "planifiee");
  const al = () => db.as(a.id, "select rule, reason from get_alerts($1,$2)", [a.org, a.id]);
  assert.ok((await al()).some((x) => x.rule === "visite_sans_compte_rendu" && /Dupont/.test(x.reason)));
  await db.as(a.id, "insert into visit_reports(organization_id,visit_id,interest,positives,negatives) values ($1,$2,'moyen','{jardin,luminosité}','{prix}')", [a.org, v.id]);
  assert.equal((await db.as(a.id, "select status from visits where id=$1", [v.id]))[0].status, "terminee");
  assert.equal((await db.as(a.id, "select status from appointments where id=$1", [ap.id]))[0].status, "termine");
  assert.ok(!(await al()).some((x) => x.rule === "visite_sans_compte_rendu"));
  const tl = await db.as(a.id, "select kind from activity_logs where contact_id=$1 order by occurred_at", [c.id]);
  assert.deepEqual(tl.map((x) => x.kind), ["contact", "visite", "compte_rendu"]);
  assert.ok((await db.as(a.id, "select last_contact_at l from contacts where id=$1", [c.id]))[0].l);
  await db.fails(a.id, "delete from activity_logs", [], /permission denied/);
}));

test("rapprochement : budget, secteur et type éliminatoires, critères inconnus « à vérifier »", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); const c = await db.contact(a, "Martin");
  await db.as(a.id, "insert into buyer_criteria(contact_id,organization_id,budget_max,property_types,cities,surface_min,must_have) values ($1,$2,160000,'{appartement}','{Besançon}',50,'{balcon}')", [c.id, a.org]);
  const ok = await db.property(a, { type: "appartement", city: "BESANCON", price: 155000, surface: 62, features: ["balcon"] });
  const limite = await db.property(a, { type: "appartement", city: "Besançon", price: 168000, surface: 62 });
  await db.property(a, { type: "appartement", city: "Besançon", price: 200000, surface: 62 });
  await db.property(a, { type: "maison", city: "Besançon", price: 150000, surface: 80 });
  await db.property(a, { type: "appartement", city: "Dole", price: 150000, surface: 62 });
  await db.property(a, { type: "appartement", city: "Besançon", price: 150000, surface: 62 }, "Vendu");
  const m = await db.as(a.id, "select property_id, score, reasons from match_buyers($1,$2)", [a.org, c.id]);
  assert.deepEqual(m.map((x) => x.property_id), [ok.id, limite.id]);
  assert.equal(m[0].score, 100);
  assert.equal(m[1].reasons.find((r) => r.label === "Budget").etat, "a_verifier");
}));

test("recherche globale : accents, prénom-nom inversés, téléphone, référence", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); await db.contact(a, "Bérénger", { first_name: "Hélène", phone: "06 12 34 56 78" }); await db.property(a, { reference: "IP-0042" });
  for (const [q, cat] of [["berenger hel", "client"], ["helene beren", "client"], ["0612345678", "client"], ["+33 6 12 34", "client"], ["ip-0042", "bien"], ["valdahon", "bien"]])
    assert.ok((await db.as(a.id, "select category from global_search($1,$2)", [a.org, q])).some((r) => r.category === cat), q);
  assert.equal((await db.as(a.id, "select * from find_duplicate_contacts($1,'helene','berenger',null,null)", [a.org])).length, 1);
  assert.equal((await db.as(a.id, "select reason from find_duplicate_contacts($1,'X','Y',null,'+33612345678')", [a.org]))[0].reason, "même téléphone");
}));

test("transactions, conflits d'agenda et statistiques calculées sur les vraies données", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); const p = await db.property(a);
  const [t] = await db.as(a.id, "insert into transactions(organization_id,title,stage_id,property_id,price,fee_amount,status,assigned_to) values ($1,'Vente',$2,$3,240000,9000,'gagne',$4) returning id,status", [a.org, await db.stage(a.org, "Offre"), p.id, a.id]);
  assert.equal(t.status, "ouvert"); // le statut découle de l'étape, jamais de la saisie
  assert.ok((await db.as(a.id, "select rule from get_alerts($1)", [a.org])).some((x) => x.rule === "dossier_sans_action"));
  await db.as(a.id, "update transactions set stage_id=$1 where id=$2", [await db.stage(a.org, "Vente définitive"), t.id]);
  const [{ s }] = await db.as(a.id, "select org_stats($1,current_date-30,current_date+1) s", [a.org]);
  assert.deepEqual([s.ventes, s.honoraires, s.volume, s.mandats, s.agents.length], [1, 9000, 240000, 0, 1]);
  const ventes = async (deed) => { await db.as(a.id, `update transactions set deed_date=${deed} where id=$1`, [t.id]); return (await db.as(a.id, "select org_stats($1,current_date-30,current_date+1) s", [a.org]))[0].s.ventes; };
  assert.deepEqual([await ventes("current_date+60"), await ventes("current_date-60"), await ventes("current_date-3")], [1, 0, 1]); // acte prévu plus tard : compté à la clôture ; acte ancien : à sa date
  await db.as(a.id, "insert into appointments(organization_id,type,title,starts_at,ends_at,assigned_to) values ($1,'reunion','R','2030-01-07 10:00+01','2030-01-07 11:00+01',$2)", [a.org, a.id]);
  const conf = (f, u) => db.as(a.id, "select id from appointment_conflicts($1,$2,$3,$4)", [a.org, a.id, f, u]);
  assert.equal((await conf("2030-01-07 10:30+01", "2030-01-07 11:30+01")).length, 1);
  assert.equal((await conf("2030-01-07 11:00+01", "2030-01-07 12:00+01")).length, 0);
}));

test("documents manquants et documents restreints", () => sandbox(async (db) => {
  const a = await db.user("A", "A"), g = await db.user("G", "G"); await db.join(a.org, g.id, "agent");
  const c = await db.contact(a, "V"); const p = await db.property(a);
  const [m] = await db.as(a.id, "insert into mandates(organization_id,type,status,property_id,contact_id,signed_at,ends_at) values ($1,'simple','actif',$2,$3,current_date,current_date+90) returning id", [a.org, p.id, c.id]);
  const miss = () => db.as(a.id, "select category from missing_documents($1,$2)", [a.org, m.id]);
  assert.equal((await miss()).length, 5);
  await db.as(a.id, "insert into documents(organization_id,name,category,storage_path,mime_type,size_bytes,property_id,visibility) values ($1,'DPE','dpe',$3,'application/pdf',10,$2,'restreint')", [a.org, p.id, `${a.org}/x`]);
  assert.equal((await miss()).length, 4);
  assert.equal((await db.as(g.id, "select * from documents")).length, 0);
  await db.fails(g.id, "insert into documents(organization_id,name,storage_path,mime_type,size_bytes) values ($1,'x','autre-org/x','application/pdf',1)", [a.org], /check constraint/);
}));

test("rappels : un seul par rendez-vous, jamais pour un rendez-vous annulé", () => sandbox(async (db) => {
  const a = await db.user("A", "A");
  const ins = (st) => db.as(a.id, "insert into appointments(organization_id,type,title,starts_at,ends_at,assigned_to,reminder_minutes,status) values ($1,'appel',$3,now()+interval '10 min',now()+interval '30 min',$2,30,$3)", [a.org, a.id, st]);
  await ins("planifie"); await ins("annule");
  await db.as(a.id, "select refresh_notifications()"); await db.as(a.id, "select refresh_notifications()");
  assert.deepEqual((await db.as(a.id, "select title from notifications where type='rappel'")).map((n) => n.title), ["planifie"]);
}));

test("suppression d'une organisation : propriétaire uniquement, tout disparaît, registre compris", () => sandbox(async (db) => {
  const a = await db.user("A", "A"), g = await db.user("G", "G"); await db.join(a.org, g.id, "directeur");
  const c = await db.contact(a, "V"); const p = await db.property(a);
  await db.as(a.id, "insert into mandates(organization_id,type,status,property_id,contact_id,signed_at,ends_at) values ($1,'simple','actif',$2,$3,current_date,current_date+90)", [a.org, p.id, c.id]);
  await db.fails(g.id, "select delete_organization($1)", [a.org], /forbidden/);
  await db.as(a.id, "select delete_organization($1)", [a.org]);
  assert.equal((await db.admin("select 1 from contacts where organization_id=$1", [a.org])).length, 0);
}));

// ───────── Abonnement ─────────
const sync = (db, org, lu, p) => db.admin("select sync_subscription($1,$2,$3) r", [org, lu, JSON.stringify({ status: "trialing", plan: "mensuel", amount_cents: 1990, livemode: false, customer: "cus_x", subscription: "sub_x", ...p })]).then((r) => r[0].r);

test("abonnement : un espace jamais activé ou terminé se lit et se vide, mais ne s'enrichit plus", () => sandbox(async (db) => {
  const a = await db.user("A", "A", true), g = await db.user("G", "G"); await db.join(a.org, g.id, "agent"); const ajout = ["insert into contacts(organization_id,last_name) values ($1,'x')", [a.org]];
  await db.fails(a.id, ...ajout, /row-level security/); await db.fails(g.id, ...ajout, /row-level security/); // un autre espace ouvert n'aide pas
  await db.ouvrir(a.org, new Date(Date.now() + 6e4).toISOString(), false); const c = await db.contact(a, "Client"), d = await db.contact(a, "Départ"); const p = await db.property(a);
  await db.ouvrir(a.org, new Date(Date.now() - 1e3).toISOString(), false);
  await db.fails(a.id, ...ajout, /row-level security/); await db.fails(a.id, "insert into tasks(organization_id,title) values ($1,'x')", [a.org], /row-level security/);
  await db.fails(a.id, "insert into storage.objects(bucket_id,name,owner_id) values ('documents',$1,$2)", [`${a.org}/x.pdf`, a.id], /row-level security/);
  assert.equal((await db.as(a.id, "update contacts set last_name='y' where id=$1 returning id", [c.id])).length, 0);
  assert.equal((await db.as(a.id, "update properties set price=1 where id=$1 returning id", [p.id])).length, 0);
  assert.equal((await db.as(g.id, "select * from contacts where organization_id=$1", [a.org])).length, 2, "la lecture reste ouverte à l'équipe");
  assert.equal((await db.as(a.id, "delete from contacts where id=$1 returning id", [d.id])).length, 1, "une personne peut toujours être effacée");
  await db.as(a.id, "select delete_organization($1)", [a.org]);
}));

test("abonnement : toutes les tables métier sont protégées en écriture", () => sandbox(async (db) => {
  const manquent = await db.admin(`select table_name t from information_schema.columns c where table_schema='public' and column_name='organization_id'
    and exists (select 1 from information_schema.role_table_grants g where g.table_schema='public' and g.table_name=c.table_name and g.grantee='authenticated' and g.privilege_type='INSERT')
    and not exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.table_name and p.policyname='abonnement_ajout' and p.permissive='RESTRICTIVE')`);
  assert.deepEqual(manquent.map((x) => x.t), ["alert_dismissals"], "seul geste permis en lecture seule : masquer une alerte");
}));

test("abonnement : personne ne s'ouvre l'accès depuis le navigateur, et chacun ne voit que le sien", () => sandbox(async (db) => {
  const a = await db.user("A", "A", true), b = await db.user("B", "B"); await db.admin("insert into subscriptions(organization_id,status,stripe_customer_id,stripe_subscription_id) values ($1,'canceled','cus_a','sub_a')", [a.org]);
  for (const q of ["insert into subscriptions(organization_id,offered,access_until) values ($1,true,'infinity')", "update subscriptions set access_until='infinity' where organization_id=$1", "update subscriptions set offered=true where organization_id=$1", "delete from subscriptions where organization_id=$1"]) await db.fails(a.id, q, [a.org], /permission denied/);
  await db.fails(a.id, "select stripe_customer_id from subscriptions", [], /permission denied/); await db.fails(a.id, "select * from subscriptions", [], /permission denied/);
  assert.deepEqual((await db.as(a.id, "select organization_id, status from subscriptions")), [{ organization_id: a.org, status: "canceled" }]);
  assert.equal((await db.as(b.id, "select status from subscriptions where organization_id=$1", [a.org])).length, 0);
  for (const f of ["sync_subscription($1,now(),'{}')", "claim_email('x',$1,'essai')"]) await db.fails(a.id, `select ${f}`, [a.org], /permission denied/);
  await db.fails(a.id, "select claim_stripe_event('x','y')", [], /permission denied/);
  for (const t of ["trial_uses", "stripe_events", "sent_emails", "events"]) { await db.fails(a.id, `select 1 from ${t}`, [], /permission denied/); await db.fails(a.id, `insert into ${t} default values`, [], /permission denied/); }
  await db.fails(a.id, "insert into platform_admins(user_id) values ($1)", [a.id], /permission denied/); await db.admin("insert into platform_admins(user_id) values ($1)", [b.id]);
  assert.equal((await db.as(a.id, "select 1 from platform_admins")).length, 0); assert.equal((await db.as(b.id, "select 1 from platform_admins")).length, 1);
}));

test("abonnement : seule la lecture la plus récente compte, un espace offert le reste, l'essai laisse une trace", () => sandbox(async (db) => {
  const a = await db.user("A", "A", true), t0 = Date.now(), h = (m) => new Date(t0 + m * 6e4).toISOString();
  assert.deepEqual(await sync(db, a.org, h(0), { access_until: h(60), trial_end: h(60), user_id: a.id }).then((r) => [r.applied, r.previous.status]), [true, null]); await db.contact(a, "Pendant l'essai");
  assert.equal((await sync(db, a.org, h(-5), { status: "canceled", access_until: h(-5) })).applied, false, "une lecture plus ancienne arrivée en retard est ignorée"); await db.contact(a, "Toujours ouvert");
  const r = await sync(db, a.org, h(5), { status: "canceled", access_until: h(-1), ended_at: h(-1), next_plan: null }); assert.deepEqual([r.applied, r.previous.status], [true, "trialing"]); await db.fails(a.id, "insert into contacts(organization_id,last_name) values ($1,'x')", [a.org], /row-level security/);
  await db.as(a.id, "select delete_organization($1)", [a.org]); assert.equal((await db.admin("select 1 from trial_uses where user_id=$1", [a.id])).length, 1, "supprimer l'espace ne rend pas un second essai");
  assert.equal(await sync(db, a.org, h(9), {}), null, "l'espace supprimé ne renaît pas");
  const o = await db.user("O", "O"); await sync(db, o.org, h(0), { status: "canceled", access_until: h(-60), customer: "cus_o", subscription: "sub_o" }); await db.contact(o, "Offert");
}));

test("abonnement : un message de Stripe et un email ne comptent qu'une fois", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); const ev = async () => (await db.admin("select claim_stripe_event('evt_1','invoice.paid') r"))[0].r, em = async () => (await db.admin("select claim_email('rappel:sub:1',$1,'rappel') r", [a.org]))[0].r;
  assert.deepEqual([await ev(), await ev()], [true, true], "tant qu'il n'est pas traité, il peut être rejoué"); await db.admin("update stripe_events set processed_at=now()"); assert.equal(await ev(), false);
  assert.deepEqual([await em(), await em()], [true, false]); await db.admin("update sent_emails set claimed_at=now()-interval '3 minutes'"); assert.equal(await em(), true, "un envoi interrompu est repris"); await db.admin("update sent_emails set sent_at=now(), claimed_at=now()-interval '1 day'"); assert.equal(await em(), false);
}));

test("abonnement : pas de rappel pour un espace fermé", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); await db.as(a.id, "insert into appointments(organization_id,type,title,starts_at,ends_at,assigned_to,reminder_minutes,status) values ($1,'appel','R',now()+interval '10 min',now()+interval '30 min',$2,30,'planifie')", [a.org, a.id]);
  await db.ouvrir(a.org, new Date(Date.now() - 1e3).toISOString(), false); await db.as(a.id, "select refresh_notifications()"); assert.equal((await db.as(a.id, "select 1 from notifications")).length, 0);
  await db.ouvrir(a.org); await db.as(a.id, "select refresh_notifications()"); assert.equal((await db.as(a.id, "select 1 from notifications")).length, 1);
}));

test("mesure : totaux exacts sur un jeu connu, vrais chiffres et essais séparés, réservés au serveur", () => sandbox(async (db) => {
  const a = await db.user("A", "A"); await db.fails(a.id, "select measure_summary(now() - interval '30 days')", [], /permission denied/); await db.admin("delete from events"); await db.admin("delete from subscriptions where not offered");
  const [v1, v2, v3, vieux] = [1, 2, 3, 4].map(() => randomUUID()); const nav = (visite, event, extra = {}) => { const f = { visit: visite, event, path: "/", ...extra }, k = Object.keys(f); return db.admin(`insert into events(${k}) values (${k.map((_, i) => "$" + (i + 1))})`, Object.values(f)); };
  for (const v of [v1, v1, v2, v3]) await nav(v, "page_vue"); await nav(v1, "page_vue", { path: "/blog" }); await nav(vieux, "page_vue", { at: new Date(Date.now() - 40 * 864e5) }); await nav(v1, "cta", { place: "hero" }); await nav(v1, "cta", { place: "hero" }); await nav(v2, "cta", { place: "tarifs" }); await nav(v1, "inscription_commencee", { path: "/inscription" });
  const srv = (event, sujet, jours, extra = {}) => db.admin("insert into events(event, subject, at, test, plan, key) values ($1,$2,now() - make_interval(hours => $3),$4,$5,$6)", [event, sujet, Math.round(jours * 24), extra.test ?? false, extra.plan ?? null, `${event}:${sujet}:${extra.test ?? false}`]);
  // s1 : converti puis toujours là ; s2 : converti puis parti au bout de deux mois ; s3 : essai fini sans suite ; s4 : essai en cours ; t1 : fait avec une carte de test.
  await srv("essai_commence", "s1", 130); await srv("abonnement_converti", "s1", 100); await srv("essai_commence", "s2", 135); await srv("abonnement_converti", "s2", 104); await srv("abonnement_termine", "s2", 40); await srv("essai_commence", "s3", 45); await srv("essai_commence", "s4", 2); await srv("inscription_terminee", "u4", 2); await srv("essai_commence", "t1", 3, { test: true });
  const lire = async (jours, essai = false) => (await db.admin("select measure_summary(now() - make_interval(days => $1), $2) r", [jours, essai]))[0].r; const m = await lire(30);
  assert.deepEqual(m.visites, { page_vue: 3, cta: 2, inscription_commencee: 1 }, "des visites, pas des affichages"); assert.deepEqual(m.serveur, { essai_commence: 1, inscription_terminee: 1 }); assert.deepEqual(m.essais, { finis: 1, convertis: 0 }, "s3 s'est terminé il y a quatorze jours"); assert.deepEqual((await lire(365)).essais, { finis: 3, convertis: 2 });
  assert.deepEqual(m.retention, [{ mois: 1, abonnes: 2, restes: 2 }, { mois: 3, abonnes: 2, restes: 1 }, { mois: 6, abonnes: 0, restes: 0 }, { mois: 12, abonnes: 0, restes: 0 }]); assert.deepEqual(m.lieux, [{ nom: "hero", nombre: 1 }, { nom: "tarifs", nombre: 1 }]); assert.deepEqual(m.pages, [{ nom: "/", nombre: 3 }, { nom: "/blog", nombre: 1 }]); assert.deepEqual((await lire(30, true)).serveur, { essai_commence: 1 }, "les essais de test restent à part"); assert.deepEqual(m.versions, []);
  await sync(db, a.org, new Date().toISOString(), { status: "active", plan: "annuel", customer: "cus_m", subscription: "sub_m" }); await db.admin("update subscriptions set offered=false, livemode=true where organization_id=$1", [a.org]); assert.deepEqual((await lire(30)).abonnements, [{ etat: "active", formule: "annuel", nombre: 1 }]); assert.deepEqual((await lire(30, true)).abonnements, []);
  await nav(v1, "page_vue", { variant: "reference" }); await nav(v2, "page_vue", { variant: "b" }); await nav(v2, "cta", { variant: "b", place: "hero" }); const [{ r: x }] = await db.admin("select measure_summary(now() - interval '30 days', false, now() - interval '1 day') r"); assert.deepEqual(x.versions, [{ id: "b", visites: 1, clics: 1, comptes: 0 }, { id: "reference", visites: 1, clics: 0, comptes: 0 }]);
}));
