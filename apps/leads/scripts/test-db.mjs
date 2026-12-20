#!/usr/bin/env node
/**
 * Tests d'intégration de la base (migrations + RLS + logique CRM) sur un Postgres LOCAL jetable.
 *
 * Usage : node scripts/test-db.mjs
 *   - LEADS_TEST_DB_ADMIN_URL : connexion superutilisateur à un Postgres de test (jamais la production).
 *     Absent : le script démarre lui-même un Postgres temporaire (binaires /usr/lib/postgresql/16/bin).
 */
import { execFileSync, spawn } from "node:child_process";
import { chownSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const PG_BIN = process.env.PG_BIN ?? "/usr/lib/postgresql/16/bin";

let tempDir = null;
let server = null;

/** initdb refuse de tourner en root : dans un conteneur root, on passe par l'utilisateur système « postgres ». */
function pgCommand(bin, args) {
  const exe = path.join(PG_BIN, bin);
  return process.getuid?.() === 0 ? ["runuser", ["-u", "postgres", "--", exe, ...args]] : [exe, args];
}

async function startTempPostgres() {
  tempDir = mkdtempSync(path.join(tmpdir(), "leads-pg-"));
  if (process.getuid?.() === 0) {
    const uid = Number(execFileSync("id", ["-u", "postgres"]).toString().trim());
    const gid = Number(execFileSync("id", ["-g", "postgres"]).toString().trim());
    chownSync(tempDir, uid, gid);
  }
  const dataDir = path.join(tempDir, "data");
  const [initCmd, initArgs] = pgCommand("initdb", ["-D", dataDir, "-U", "postgres", "--auth=trust", "-E", "UTF8"]);
  execFileSync(initCmd, initArgs, { stdio: "ignore" });
  const port = 55432 + Math.floor(Math.random() * 1000);
  const [pgCmd, pgArgs] = pgCommand("postgres", ["-D", dataDir, "-p", String(port), "-k", tempDir, "-c", "listen_addresses=127.0.0.1"]);
  server = spawn(pgCmd, pgArgs, { stdio: "ignore" });
  const url = `postgresql://postgres@127.0.0.1:${port}/postgres`;
  for (let i = 0; i < 50; i++) {
    try {
      const c = new pg.Client({ connectionString: url });
      await c.connect();
      await c.end();
      return url;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error("postgres_did_not_start");
}

function stop() {
  if (server) server.kill("SIGINT");
  if (tempDir) setTimeout(() => rmSync(tempDir, { recursive: true, force: true }), 500);
}

let passed = 0;
let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ ${name}\n      ${e.message}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  const adminUrl = process.env.LEADS_TEST_DB_ADMIN_URL ?? (await startTempPostgres());
  const db = new pg.Client({ connectionString: adminUrl });
  await db.connect();

  // Base neuve
  const dbName = `leads_test_${Date.now()}`;
  await db.query(`create database ${dbName}`);
  const url = new URL(adminUrl);
  url.pathname = `/${dbName}`;
  const c = new pg.Client({ connectionString: url.toString() });
  await c.connect();

  console.log("Migrations");
  await c.query(readFileSync(path.join(root, "supabase/tests/supabase_stub.sql"), "utf8"));
  const migrations = readdirSync(path.join(root, "supabase/migrations")).filter((f) => f.endsWith(".sql")).sort();
  for (const f of migrations) {
    await c.query(readFileSync(path.join(root, "supabase/migrations", f), "utf8"));
    console.log(`  ✓ ${f}`);
  }

  // Utilisateurs : A et C autorisés, B dont l'accès a été retiré après création du compte, D autorisé mais e-mail non confirmé.
  // (Un compte ne peut être créé que pour une adresse autorisée : voir le test « inscription fermée ».)
  await c.query(`insert into private.allowed_emails (email) values ('a@test.fr'), ('b@test.fr'), ('c@test.fr'), ('d@test.fr')`);
  const users = {};
  for (const [k, email, confirmed] of [["A", "a@test.fr", true], ["B", "b@test.fr", true], ["C", "c@test.fr", true], ["D", "d@test.fr", false]]) {
    const { rows } = await c.query(`insert into auth.users (email, email_confirmed_at) values ($1, $2) returning id`, [email, confirmed ? new Date() : null]);
    users[k] = rows[0].id;
  }
  await c.query(`delete from private.allowed_emails where email = 'b@test.fr'`);

  /** Exécute une requête sous l'identité d'un utilisateur (rôle authenticated + jwt sub), comme PostgREST. */
  async function as(user, sql, params = []) {
    await c.query("begin");
    try {
      if (user === "anon") {
        await c.query("set local role anon");
      } else {
        await c.query("set local role authenticated");
        await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [users[user]]);
      }
      const res = await c.query(sql, params);
      await c.query("commit");
      return res;
    } catch (e) {
      await c.query("rollback");
      throw e;
    }
  }
  async function rejects(user, sql, params = []) {
    try {
      await as(user, sql, params);
    } catch (e) {
      return e;
    }
    throw new Error(`expected rejection: ${sql}`);
  }

  console.log("\nAccès et appartenance");
  await test("un e-mail autorisé et confirmé rejoint l'espace", async () => {
    const { rows } = await as("A", "select public.ensure_membership() as ok");
    assert(rows[0].ok === true, "A should be member");
  });
  await test("les 15 statuts par défaut sont créés", async () => {
    const { rows } = await as("A", "select count(*)::int as n from prospect_statuses");
    assert(rows[0].n === 15, `got ${rows[0].n}`);
  });
  await test("un compte dont l'adresse n'est plus autorisée est refusé", async () => {
    const { rows } = await as("B", "select public.ensure_membership() as ok");
    assert(rows[0].ok === false, "B must not be member");
  });
  await test("inscription fermée : création d'un compte refusée pour une adresse non autorisée", async () => {
    let err = null;
    try {
      await c.query(`insert into auth.users (email, email_confirmed_at) values ('inconnu@test.fr', now())`);
    } catch (e) {
      err = e;
    }
    assert(err && /signup_closed/.test(err.message), `expected signup_closed, got ${err?.message}`);
    const { rows } = await c.query(`select count(*)::int as n from auth.users where email = 'inconnu@test.fr'`);
    assert(rows[0].n === 0, "user created");
  });
  await test("inscription : création autorisée pour une adresse de la liste (casse ignorée)", async () => {
    await c.query(`insert into private.allowed_emails (email) values ('nouveau@test.fr')`);
    const { rows } = await c.query(`insert into auth.users (email, email_confirmed_at) values ('Nouveau@Test.fr', now()) returning id`);
    assert(rows.length === 1, "user not created");
    await c.query(`delete from auth.users where id = $1`, [rows[0].id]);
    await c.query(`delete from private.allowed_emails where email = 'nouveau@test.fr'`);
  });
  await test("un e-mail autorisé mais non confirmé est refusé", async () => {
    const { rows } = await as("D", "select public.ensure_membership() as ok");
    assert(rows[0].ok === false, "D must not be member");
  });
  await test("un non-membre ne peut ni lire ni écrire le catalogue", async () => {
    await as("A", `insert into companies (name, siret) values ('Boulangerie Test', '12345678900011')`);
    const { rows } = await as("B", "select count(*)::int as n from companies");
    assert(rows[0].n === 0, "B sees companies");
    await rejects("B", `insert into companies (name) values ('Intrus')`);
  });
  await test("un non-membre ne peut pas s'ajouter lui-même aux membres", async () => {
    await rejects("B", `insert into workspace_members (user_id) values ('${users.B}')`);
  });
  await test("anon n'a accès à rien", async () => {
    await rejects("anon", "select count(*) from companies");
    await rejects("anon", "select public.ensure_membership()");
  });

  console.log("\nCRM");
  let companyId, prospectId, listId;
  await test("création d'un prospect avec statut par défaut et historique", async () => {
    companyId = (await as("A", `select id from companies where siret = '12345678900011'`)).rows[0].id;
    const st = (await as("A", `select id from prospect_statuses where key = 'nouveau'`)).rows[0].id;
    prospectId = (await as("A", `insert into prospects (company_id, status_id) values ($1, $2) returning id`, [companyId, st])).rows[0].id;
    const { rows } = await as("A", `select count(*)::int as n from prospect_status_history where prospect_id = $1`, [prospectId]);
    assert(rows[0].n === 1, `history rows ${rows[0].n}`);
  });
  await test("changement de statut enregistré dans l'historique", async () => {
    await as("A", `update prospects set status_id = (select id from prospect_statuses where key = 'contacte') where id = $1`, [prospectId]);
    const { rows } = await as("A", `select from_label, to_label from prospect_status_history where prospect_id = $1 order by changed_at desc, to_label limit 1`, [prospectId]);
    assert(rows[0].to_label === "Contacté" && rows[0].from_label === "Nouveau", JSON.stringify(rows[0]));
  });
  await test("une interaction met à jour le dernier contact et le compteur", async () => {
    await as("A", `insert into prospect_interactions (prospect_id, type, direction, summary, outcome) values ($1, 'call', 'outbound', 'Appel effectué', 'reached')`, [prospectId]);
    const { rows } = await as("A", `select contact_count, last_contact_at from prospects where id = $1`, [prospectId]);
    assert(rows[0].contact_count === 1 && rows[0].last_contact_at, JSON.stringify(rows[0]));
  });
  await test("une relance met à jour la prochaine échéance", async () => {
    await as("A", `insert into follow_up_tasks (prospect_id, type, title, due_at) values ($1, 'call', 'Rappeler', now() + interval '2 days')`, [prospectId]);
    const { rows } = await as("A", `select next_follow_up_at from prospects where id = $1`, [prospectId]);
    assert(rows[0].next_follow_up_at, "next_follow_up_at not set");
  });
  await test("listes : ajout sans doublon, retrait sans supprimer le prospect", async () => {
    listId = (await as("A", `insert into prospect_lists (name) values ('Prospects Doubs') returning id`)).rows[0].id;
    await as("A", `insert into prospect_list_items (list_id, prospect_id) values ($1, $2)`, [listId, prospectId]);
    await rejects("A", `insert into prospect_list_items (list_id, prospect_id) values ($1, $2)`, [listId, prospectId]);
    const ov = await as("A", `select total from list_overview where id = $1`, [listId]);
    assert(ov.rows[0].total === 1, "list total");
    await as("A", `delete from prospect_list_items where list_id = $1 and prospect_id = $2`, [listId, prospectId]);
    const { rows } = await as("A", `select count(*)::int as n from prospects where id = $1`, [prospectId]);
    assert(rows[0].n === 1, "prospect deleted with list item");
  });
  await test("statut « Ne plus contacter » : opposition + relances annulées + nouvelle relance refusée", async () => {
    await as("A", `update prospects set status_id = (select id from prospect_statuses where key = 'ne_plus_contacter') where id = $1`, [prospectId]);
    const p = await as("A", `select do_not_contact, next_follow_up_at from prospects where id = $1`, [prospectId]);
    assert(p.rows[0].do_not_contact === true, "do_not_contact");
    assert(p.rows[0].next_follow_up_at === null, "follow-up still scheduled");
    const e = await rejects("A", `insert into follow_up_tasks (prospect_id, type, title, due_at) values ($1, 'call', 'Interdit', now())`, [prospectId]);
    assert(/prospect_do_not_contact/.test(e.message), e.message);
  });
  await test("vue company_overview : données de suivi visibles par le propriétaire uniquement", async () => {
    const { rows } = await as("A", `select prospect_id, do_not_contact from company_overview where id = $1`, [companyId]);
    assert(rows[0].prospect_id === prospectId && rows[0].do_not_contact === true, JSON.stringify(rows[0]));
  });

  console.log("\nIsolation entre membres");
  await test("un autre membre ne voit pas les prospects, listes et notes de A", async () => {
    await as("C", "select public.ensure_membership()");
    const p = await as("C", "select count(*)::int as n from prospects");
    const l = await as("C", "select count(*)::int as n from prospect_lists");
    const i = await as("C", "select count(*)::int as n from prospect_interactions");
    assert(p.rows[0].n === 0 && l.rows[0].n === 0 && i.rows[0].n === 0, "C sees A's data");
    const { rows } = await as("C", `select prospect_id from company_overview where id = $1`, [companyId]);
    assert(rows[0].prospect_id === null, "C sees A's prospect in overview");
  });
  await test("un membre ne peut pas rattacher une interaction au prospect d'un autre", async () => {
    await rejects("C", `insert into prospect_interactions (prospect_id, type, summary) values ($1, 'note', 'x')`, [prospectId]);
  });
  await test("un membre ne peut pas usurper le user_id d'un autre", async () => {
    await rejects("C", `insert into prospect_lists (user_id, name) values ($1, 'Pirate')`, [users.A]);
  });

  console.log("\nRecherches");
  await test("file de tâches : réservation sans double traitement, reprise après verrou expiré", async () => {
    const job = (await as("A", `insert into search_jobs (name, params) values ('Test', '{}'::jsonb) returning id`)).rows[0].id;
    for (let i = 0; i < 3; i++) {
      await as("A", `insert into search_job_tasks (job_id, provider, label, params, position) values ($1, 'sirene', $2, '{}'::jsonb, $3)`, [job, `t${i}`, i]);
    }
    const first = await as("A", `select label from claim_search_tasks($1, 2)`, [job]);
    const second = await as("A", `select label from claim_search_tasks($1, 2)`, [job]);
    assert(first.rows.length === 2 && second.rows.length === 1, `${first.rows.length}/${second.rows.length}`);
    await as("A", `update search_job_tasks set locked_until = now() - interval '1 second' where job_id = $1 and label = 't0'`, [job]);
    const third = await as("A", `select label from claim_search_tasks($1, 5)`, [job]);
    assert(third.rows.length === 1 && third.rows[0].label === "t0", JSON.stringify(third.rows));
    await as("A", `insert into search_results (job_id, company_id, providers) values ($1, $2, '{sirene}')`, [job, companyId]);
    const r = await as("A", `select results_count, total_tasks from refresh_search_job($1)`, [job]);
    assert(r.rows[0].results_count === 1 && r.rows[0].total_tasks === 3, JSON.stringify(r.rows[0]));
  });
  await test("C ne peut pas réserver les tâches de A", async () => {
    const job = (await as("A", `select id from search_jobs limit 1`)).rows[0].id;
    const { rows } = await as("C", `select * from claim_search_tasks($1, 5)`, [job]);
    assert(rows.length === 0, "C claimed A's tasks");
  });

  console.log("\nMoteur de recherche");
  await test("match_candidates : SIRET, téléphone et proximité géographique", async () => {
    const a = (await as("A", `insert into companies (name, name_normalized, siret, phone, latitude, longitude, postal_code)
      values ('Boulangerie Dupont', 'boulangerie dupont', '22222222200022', '+33140000000', 48.8566, 2.3522, '75004') returning id`)).rows[0].id;
    const items = [
      { i: 0, siret: "22222222200022" },
      { i: 1, phone: "+33140000000" },
      { i: 2, lat: 48.8570, lon: 2.3525 },
      { i: 3, lat: 43.6, lon: 1.44 },
      { i: 4, postal: "75004", name: "boulangerie dupond" },
    ];
    const { rows } = await as("A", `select item, id from match_candidates($1::jsonb)`, [JSON.stringify(items)]);
    const by = (i) => rows.filter((r) => r.item === i).map((r) => r.id);
    assert(by(0).includes(a) && by(1).includes(a) && by(2).includes(a), JSON.stringify(rows));
    assert(by(3).length === 0, "far point matched");
    assert(by(4).includes(a), "postal+name candidate missing");
  });
  await test("match_candidates refusé aux non-membres", async () => {
    const { rows } = await as("B", `select * from match_candidates('[{"i":0,"siret":"22222222200022"}]'::jsonb)`);
    assert(rows.length === 0, "B saw candidates");
  });
  await test("add_search_results fusionne les fournisseurs sans doublon", async () => {
    const job = (await as("A", `insert into search_jobs (name, params) values ('engine', '{}') returning id`)).rows[0].id;
    const comp = (await as("A", `select id from companies where siret = '22222222200022'`)).rows[0].id;
    await as("A", `select add_search_results($1, $2::jsonb)`, [job, JSON.stringify([{ company_id: comp, provider: "sirene", distance_km: 2.5 }, { company_id: comp, provider: "sirene", distance_km: 3 }])]);
    await as("A", `select add_search_results($1, $2::jsonb)`, [job, JSON.stringify([{ company_id: comp, provider: "osm", distance_km: 1.2 }])]);
    const { rows } = await as("A", `select providers, distance_km from search_results where job_id = $1`, [job]);
    assert(rows.length === 1 && rows[0].providers.join(",") === "osm,sirene" && Math.abs(rows[0].distance_km - 1.2) < 0.01, JSON.stringify(rows));
  });
  await test("add_search_results refusé sur le job d'un autre membre", async () => {
    const job = (await as("A", `select id from search_jobs where name = 'engine'`)).rows[0].id;
    const comp = (await as("A", `select id from companies where siret = '22222222200022'`)).rows[0].id;
    await rejects("C", `select add_search_results('${job}', '[{"company_id":"${comp}","provider":"osm"}]'::jsonb)`);
  });
  await test("bump_job_stats incrémente les compteurs par fournisseur", async () => {
    const job = (await as("A", `select id from search_jobs where name = 'engine'`)).rows[0].id;
    await as("A", `select bump_job_stats($1, 'sirene', '{"requests":2,"results":40}'::jsonb)`, [job]);
    await as("A", `select bump_job_stats($1, 'sirene', '{"requests":1,"errors":1}'::jsonb)`, [job]);
    await as("A", `select bump_job_stats($1, 'osm', '{"requests":1}'::jsonb)`, [job]);
    const { rows } = await as("A", `select provider_stats as s from search_jobs where id = $1`, [job]);
    const s = rows[0].s;
    assert(s.sirene.requests === 3 && s.sirene.results === 40 && s.sirene.errors === 1 && s.osm.requests === 1, JSON.stringify(s));
  });
  await test("record_provider_call suit succès et échecs consécutifs", async () => {
    await as("A", `select record_provider_call('overpass', false, 'timeout', 'Délai dépassé')`);
    await as("A", `select record_provider_call('overpass', false, 'http_429', 'Quota')`);
    let { rows } = await as("A", `select consecutive_failures, last_error_code, calls_today from provider_health where provider = 'overpass'`);
    assert(rows[0].consecutive_failures === 2 && rows[0].last_error_code === "http_429" && rows[0].calls_today === 2, JSON.stringify(rows[0]));
    await as("A", `select record_provider_call('overpass', true)`);
    ({ rows } = await as("A", `select consecutive_failures, last_success_at from provider_health where provider = 'overpass'`));
    assert(rows[0].consecutive_failures === 0 && rows[0].last_success_at, JSON.stringify(rows[0]));
    await rejects("B", `select record_provider_call('overpass', true)`);
  });

  console.log("\nFusion de doublons");
  await test("fusion : coordonnées, sources et suivi rattachés à la fiche conservée", async () => {
    const t = (await as("A", `insert into companies (name, siret, city) values ('Garage Martin', '11111111100011', 'Besançon') returning id`)).rows[0].id;
    const s = (await as("A", `insert into companies (name, osm_id, phone) values ('Garage Martin', 'node/42', '+33381000000') returning id`)).rows[0].id;
    await as("A", `insert into company_contacts (company_id, kind, value, value_normalized, source) values ($1, 'phone', '03 81 00 00 00', '+33381000000', 'osm')`, [s]);
    await as("A", `insert into company_sources (company_id, provider, external_id) values ($1, 'osm', 'node/42')`, [s]);
    await as("A", `insert into prospects (company_id) values ($1)`, [s]);
    await as("A", `select merge_companies($1, $2)`, [t, s]);
    const comp = await as("A", `select osm_id, phone from companies where id = $1`, [t]);
    assert(comp.rows[0].osm_id === "node/42" && comp.rows[0].phone === "+33381000000", JSON.stringify(comp.rows[0]));
    const gone = await as("A", `select count(*)::int as n from companies where id = $1`, [s]);
    assert(gone.rows[0].n === 0, "source still exists");
    const pr = await as("A", `select count(*)::int as n from prospects where company_id = $1`, [t]);
    assert(pr.rows[0].n === 1, "prospect not moved");
    const ct = await as("A", `select count(*)::int as n from company_contacts where company_id = $1`, [t]);
    assert(ct.rows[0].n === 1, "contact not moved");
  });
  await test("un non-membre ne peut pas fusionner", async () => {
    await rejects("B", `select merge_companies(gen_random_uuid(), gen_random_uuid())`);
  });

  console.log("\nStatistiques et journal");
  await test("dashboard_stats renvoie des chiffres calculés", async () => {
    const { rows } = await as("A", `select dashboard_stats(30) as s`);
    const s = rows[0].s;
    assert(s.saved_total === 2 && s.calls_period === 1 && Array.isArray(s.pipeline) && s.pipeline.length === 15, JSON.stringify(s).slice(0, 300));
  });
  await test("analytics_stats agrège les données réelles du membre", async () => {
    const { rows } = await as("A", `select analytics_stats(90) as s`);
    const s = rows[0].s;
    assert(s.tracked_total === 2 && Array.isArray(s.sector_conversion) && Array.isArray(s.weekly) && s.weekly.length >= 13 && typeof s.searches.total === "number", JSON.stringify(s).slice(0, 300));
  });
  await test("analytics_stats refusé à un non-membre", async () => {
    await rejects("B", `select analytics_stats(90)`);
  });
  await test("le journal d'audit est en ajout seul", async () => {
    await as("A", `insert into audit_logs (action) values ('test.event')`);
    await rejects("A", `update audit_logs set action = 'x'`);
    await rejects("A", `delete from audit_logs`);
  });
  await test("retirer l'e-mail de la liste autorisée coupe l'accès immédiatement", async () => {
    await c.query(`delete from private.allowed_emails where email = 'c@test.fr'`);
    const { rows } = await as("C", "select count(*)::int as n from companies");
    assert(rows[0].n === 0, "C still has access");
  });
  await test("schéma private inaccessible directement", async () => {
    await rejects("A", "select * from private.allowed_emails");
  });

  await c.end();
  await db.query(`drop database ${dbName}`);
  await db.end();

  console.log(`\n${passed} réussis, ${failed} échoués`);
  stop();
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  stop();
  process.exit(1);
});
