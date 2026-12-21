/**
 * Accès à la pile locale (scripts/local-stack/start.sh) pour les tests d'intégration.
 * Données de test : adresses @integration.test, supprimées en fin de test. Jamais exécuté sur une base réelle.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const ENV_FILE = path.resolve(import.meta.dirname, "../../.local-stack/env");

export const LOCAL_DB = process.env.MWN_LOCAL_DB_URL ?? "postgres://postgres:postgres@127.0.0.1:5432/mwn_local";
export const enabled = process.env.MWN_INTEGRATION === "1" && existsSync(ENV_FILE);

export function loadLocalEnv() {
  for (const line of readFileSync(ENV_FILE, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2]!;
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
    process.env[m[1]!] = v;
  }
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) {
    throw new Error("Les tests d'intégration ne tournent que sur la pile locale.");
  }
}

export const mockUrl = () => (process.env.RESEND_API_URL ?? "http://127.0.0.1:54330").replace(/\/$/, "");

export type MockEmail = { id: string; to: string[]; subject: string; html: string; text: string; idempotencyKey: string | null; attachments?: unknown[] };
export async function mockEmails(): Promise<MockEmail[]> {
  return (await fetch(`${mockUrl()}/__emails`)).json();
}
export async function mockFail(count: number, status: number) {
  await fetch(`${mockUrl()}/__fail?count=${count}&status=${status}`, { method: "POST" });
}

export class LocalDb {
  pool = new pg.Pool({ connectionString: LOCAL_DB, max: 4 });
  q<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) {
    return this.pool.query<T>(sql, params);
  }
  /** Exécute une requête en tant qu'administrateur (mêmes contrôles que l'application). */
  async asAdmin<T extends pg.QueryResultRow = pg.QueryResultRow>(adminId: string, sql: string, params: unknown[] = []) {
    const c = await this.pool.connect();
    try {
      await c.query("begin");
      await c.query("set local role authenticated");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: "authenticated", sub: adminId })]);
      const r = await c.query<T>(sql, params);
      await c.query("commit");
      return r;
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  }
  async asService<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) {
    const c = await this.pool.connect();
    try {
      await c.query("begin");
      await c.query("set local role service_role");
      const r = await c.query<T>(sql, params);
      await c.query("commit");
      return r;
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  }
  end() {
    return this.pool.end();
  }
}
