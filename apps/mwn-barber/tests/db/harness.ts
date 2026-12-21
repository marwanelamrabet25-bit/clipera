/**
 * Banc d'essai base de données : chaque fichier de test reçoit une base PostgreSQL neuve,
 * avec les vrais fichiers de migration. Aucune donnée réelle n'est jamais touchée.
 *
 * Variable requise : MWN_TEST_DB_URL (ex. postgres://postgres:postgres@127.0.0.1:5432/postgres)
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import pg from "pg";

const ROOT = path.resolve(__dirname, "../..");
export const DB_URL = process.env.MWN_TEST_DB_URL;

export type Role = "anon" | "authenticated" | "service_role";

export class TestDb {
  readonly name = `mwn_test_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  pool!: pg.Pool;
  private admin!: pg.Client;

  async setup() {
    this.admin = new pg.Client({ connectionString: DB_URL });
    await this.admin.connect();
    await this.admin.query(`create database ${this.name}`);
    const url = new URL(DB_URL!);
    url.pathname = `/${this.name}`;
    this.pool = new pg.Pool({ connectionString: url.toString(), max: 20 });
    // La suppression forcée de la base en fin de test coupe les connexions inactives : sans importance.
    this.pool.on("error", () => {});
    const files = [
      path.join(ROOT, "scripts/local-stack/bootstrap.sql"),
      path.join(ROOT, "scripts/local-stack/auth-stub.sql"),
      ...readdirSync(path.join(ROOT, "supabase/migrations"))
        .filter((f) => f.endsWith(".sql"))
        .sort()
        .map((f) => path.join(ROOT, "supabase/migrations", f)),
    ];
    for (const f of files) {
      await this.pool.query(readFileSync(f, "utf8"));
    }
  }

  async teardown() {
    await this.pool?.end();
    await this.admin.query(`drop database if exists ${this.name} with (force)`);
    await this.admin.end();
  }

  /** Exécute une requête sous un rôle Supabase (et un utilisateur pour « authenticated »). */
  async as<T extends pg.QueryResultRow = pg.QueryResultRow>(
    role: Role,
    sql: string,
    params: unknown[] = [],
    sub?: string,
  ): Promise<pg.QueryResult<T>> {
    const client = await this.pool.connect();
    try {
      await client.query("begin");
      await client.query(`set local role ${role}`);
      const claims = JSON.stringify({ role, sub: sub ?? null });
      await client.query("select set_config('request.jwt.claims', $1, true)", [claims]);
      const res = await client.query<T>(sql, params);
      await client.query("commit");
      return res;
    } catch (e) {
      await client.query("rollback");
      throw e;
    } finally {
      client.release();
    }
  }

  /** Requête en super-utilisateur (préparation et vérifications). */
  q<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) {
    return this.pool.query<T>(sql, params);
  }

  async createAdmin(email = "admin@test.local") {
    const { rows } = await this.q<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email]);
    await this.q("insert into public.admins (user_id) values ($1)", [rows[0]!.id]);
    return rows[0]!.id;
  }

  async createUser(email: string) {
    const { rows } = await this.q<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email]);
    return rows[0]!.id;
  }

  /** Ouvre tous les jours de 9h à 19h (heure de Paris) et élargit la fenêtre de réservation. */
  async openEveryDay() {
    for (let d = 1; d <= 7; d++) {
      await this.q("insert into public.opening_hours (weekday, start_time, end_time) values ($1, '09:00', '19:00')", [d]);
    }
    await this.q("update public.settings set max_advance_days = 365, min_notice_minutes = 60");
  }

  async serviceId() {
    const { rows } = await this.q<{ id: string }>("select id from public.services order by sort_order limit 1");
    return rows[0]!.id;
  }
}

/** Date future à heure de Paris, alignée sur le quart d'heure, au format ISO avec décalage. */
export function parisDate(daysFromNow: number, hhmm: string): string {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysFromNow));
  const ymd = d.toISOString().slice(0, 10);
  return parisAt(ymd, hhmm);
}

/** Convertit une date/heure locale de Paris en instant ISO (gère l'heure d'été). */
export function parisAt(ymd: string, hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const guess = Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10), h, m);
  for (const offset of [60, 120]) {
    const t = guess - offset * 60_000;
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hour12: false,
      year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date(t));
    const get = (k: string) => parts.find((p) => p.type === k)?.value;
    if (`${get("year")}-${get("month")}-${get("day")}` === ymd && `${get("hour")}:${get("minute")}` === hhmm) {
      return new Date(t).toISOString();
    }
  }
  throw new Error(`heure inexistante à Paris : ${ymd} ${hhmm}`);
}

export function publicPayload(serviceId: string, startsAt: string, over: Record<string, unknown> = {}) {
  return {
    service_id: serviceId,
    starts_at: startsAt,
    location_type: "salon",
    first_name: "Lucas",
    last_name: "Martin",
    email: "lucas.martin@example.test",
    phone: "+33612345678",
    comment: null,
    ...over,
  };
}
