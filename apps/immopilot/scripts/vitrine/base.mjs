/* Outils communs : connexion à la base locale et horloge de la base. Refuse toute base qui n'est pas locale. */
import { existsSync, readFileSync, writeFileSync } from "node:fs"; import { createClient } from "@supabase/supabase-js"; import pg from "pg";
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split("\n")) { const m = l.match(/^([A-Z_]+)=("?)(.*?)\2\s*$/); if (m) process.env[m[1]] ??= m[3]; }
export const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) { console.error("Arrêt : les captures ne se préparent que sur une base Supabase locale."); process.exit(1); }
const opt = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, opt), pub = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, opt);
export const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
export const sql = new pg.Client({ connectionString: process.env.IMMOPILOT_TEST_DB ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres" });
export const PASSWORD = "vitrine-locale-pilot", JOUR = "2026-12-08", HORLOGE = process.env.PILOT_HORLOGE;
/** Heure de Paris, en hiver comme en été. */
export const paris = (d, h = "09:00") => { const g = new Date(`${d}T${h.padStart(5, "0")}:00Z`); const off = (+new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(g) - g.getUTCHours() + 24) % 24; return new Date(g - off * 36e5); };
/** Met la base (et le serveur, s'il tourne) à cette date. */
export async function le(d, h) { const t = paris(d, h); await sql.query("update vitrine.horloge set decalage = $1::timestamptz - clock_timestamp()", [t.toISOString()]); if (HORLOGE) writeFileSync(HORLOGE, t.toISOString()); return t; }
/** Remplace now() par une horloge réglable, dans cette base locale seulement. `supabase db reset` remet tout à neuf. */
export async function installer() {
  await sql.query(`create schema if not exists vitrine; create table if not exists vitrine.horloge(decalage interval not null); delete from vitrine.horloge; insert into vitrine.horloge values ('0');
    create or replace function vitrine.maintenant() returns timestamptz language sql stable security definer set search_path = '' as $f$ select clock_timestamp() + (select decalage from vitrine.horloge) $f$;
    grant usage on schema vitrine to public; grant execute on function vitrine.maintenant() to public;
    do $d$ declare r record; begin
      for r in select pg_get_functiondef(p.oid) d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public','private') and p.prokind = 'f' and p.prosrc ~ '\\m(now|clock_timestamp)\\(\\)' loop
        execute regexp_replace(r.d, '\\m(now|clock_timestamp)\\(\\)', 'vitrine.maintenant()', 'g'); end loop;
      for r in select table_name t, column_name c, column_default d from information_schema.columns where table_schema = 'public' and column_default ~ '(now|clock_timestamp)\\(\\)' loop
        execute format('alter table public.%I alter column %I set default %s', r.t, r.c, regexp_replace(r.d, '(now|clock_timestamp)\\(\\)', 'vitrine.maintenant()', 'g')); end loop; end $d$;`);
}
