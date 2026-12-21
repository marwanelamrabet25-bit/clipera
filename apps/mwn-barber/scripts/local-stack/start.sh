#!/usr/bin/env bash
# Pile locale « type Supabase » sans Docker, pour le développement et les tests de bout en bout.
#   Postgres (déjà installé) + PostgREST + Supabase Auth (GoTrue) + passerelle /rest/v1 /auth/v1 + faux Resend.
#
# Sur un poste avec Docker, préfère la pile officielle :  supabase start  (voir docs/SETUP.md).
#
# Variables :
#   PG_SUPERUSER_URL   postgres://postgres:postgres@127.0.0.1:5432   (super-utilisateur local)
#   POSTGREST_BIN      chemin du binaire PostgREST (v12)
#   GOTRUE_BIN         chemin du binaire Supabase Auth (github.com/supabase/auth)
#   GOTRUE_MIGRATIONS  dossier « migrations » du dépôt supabase/auth correspondant
# Options :  --reset   recrée la base mwn_local
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$HERE/../.." && pwd)"
STATE="$APP/.local-stack"
mkdir -p "$STATE/logs"

PG="${PG_SUPERUSER_URL:-postgres://postgres:postgres@127.0.0.1:5432}"
DB="${LOCAL_DB_NAME:-mwn_local}"
: "${POSTGREST_BIN:?POSTGREST_BIN manquant}"
: "${GOTRUE_BIN:?GOTRUE_BIN manquant}"
: "${GOTRUE_MIGRATIONS:?GOTRUE_MIGRATIONS manquant}"

JWT_SECRET="local-only-jwt-secret-0123456789abcdefghij"
PUBLISHABLE="sb_publishable_local_mwn_barber"
SECRET="sb_secret_local_mwn_barber"
GW=54321; REST=54331; AUTH=54332; MAIL=54330

"$HERE/stop.sh" >/dev/null 2>&1 || true

if [[ "${1:-}" == "--reset" ]]; then
  psql "$PG/postgres" -qc "drop database if exists $DB with (force)"
fi
if ! psql "$PG/postgres" -tAc "select 1 from pg_database where datname = '$DB'" | grep -q 1; then
  psql "$PG/postgres" -qc "create database $DB"
  psql "$PG/$DB" -q -v ON_ERROR_STOP=1 -f "$HERE/bootstrap.sql"
  psql "$PG/$DB" -q -v ON_ERROR_STOP=1 -c "create role dashboard_user nologin" 2>/dev/null || true
fi

start() { # nom commande...
  local name=$1; shift
  nohup "$@" >"$STATE/logs/$name.log" 2>&1 &
  echo $! >"$STATE/$name.pid"
}
wait_for() { # url
  for _ in $(seq 1 60); do curl -s -o /dev/null "$1" && return 0; sleep 0.5; done
  echo "Service injoignable : $1" >&2; return 1
}

# ── Supabase Auth (crée et met à jour le schéma auth) ────────────────────
export GOTRUE_DB_DRIVER=postgres
export DATABASE_URL="postgres://supabase_auth_admin:local-auth-admin@127.0.0.1:5432/$DB?search_path=auth"
export GOTRUE_DB_MIGRATIONS_PATH="$GOTRUE_MIGRATIONS"
export GOTRUE_API_HOST=127.0.0.1 PORT=$AUTH API_EXTERNAL_URL="http://127.0.0.1:$GW/auth/v1"
export GOTRUE_SITE_URL="${SITE_URL:-http://localhost:3000}"
export GOTRUE_JWT_SECRET="$JWT_SECRET" GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated
export GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated GOTRUE_JWT_ADMIN_ROLES=service_role
export GOTRUE_DISABLE_SIGNUP=true GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_MAILER_AUTOCONFIRM=true
export GOTRUE_RATE_LIMIT_EMAIL_SENT=1000 GOTRUE_LOG_LEVEL=warn
"$GOTRUE_BIN" migrate >"$STATE/logs/auth-migrate.log" 2>&1 || { cat "$STATE/logs/auth-migrate.log" >&2; exit 1; }
start auth "$GOTRUE_BIN" serve
wait_for "http://127.0.0.1:$AUTH/health"

# ── Migrations de l'application (une seule fois chacune) ─────────────────
psql "$PG/$DB" -qc "create table if not exists public._local_migrations (name text primary key, applied_at timestamptz default now())" >/dev/null
psql "$PG/$DB" -qc "revoke all on public._local_migrations from anon, authenticated, service_role" >/dev/null
for f in "$APP"/supabase/migrations/*.sql; do
  n="$(basename "$f")"
  if ! psql "$PG/$DB" -tAc "select 1 from public._local_migrations where name = '$n'" | grep -q 1; then
    echo "Migration $n"
    psql "$PG/$DB" -q -v ON_ERROR_STOP=1 -f "$f"
    psql "$PG/$DB" -qc "insert into public._local_migrations (name) values ('$n')"
  fi
done

# ── PostgREST ─────────────────────────────────────────────────────────────
export PGRST_DB_URI="postgres://authenticator:local-authenticator@127.0.0.1:5432/$DB"
export PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon PGRST_DB_EXTRA_SEARCH_PATH=public,extensions
export PGRST_JWT_SECRET="$JWT_SECRET" PGRST_SERVER_HOST=127.0.0.1 PGRST_SERVER_PORT=$REST PGRST_DB_POOL=10 PGRST_LOG_LEVEL=warn
start rest "$POSTGREST_BIN"
wait_for "http://127.0.0.1:$REST/"

# ── Passerelle et faux Resend ─────────────────────────────────────────────
LOCAL_JWT_SECRET="$JWT_SECRET" LOCAL_PUBLISHABLE_KEY="$PUBLISHABLE" LOCAL_SECRET_KEY="$SECRET" \
  GATEWAY_PORT=$GW REST_URL="http://127.0.0.1:$REST" AUTH_URL="http://127.0.0.1:$AUTH" start gateway node "$HERE/gateway.mjs"
MOCK_RESEND_PORT=$MAIL start mail node "$HERE/mock-resend.mjs"
wait_for "http://127.0.0.1:$GW/auth/v1/health" || true
wait_for "http://127.0.0.1:$MAIL/__emails"

cat >"$STATE/env" <<ENV
# Généré par scripts/local-stack/start.sh — valeurs LOCALES uniquement.
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:$GW
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE
SUPABASE_SECRET_KEY=$SECRET
NEXT_PUBLIC_SITE_URL=${SITE_URL:-http://localhost:3000}
APP_SECRET=local-only-app-secret-0123456789abcdefghijklmnop
APP_ENCRYPTION_KEY=$(printf 'local-only-encryption-key-32byte' | base64)
RESEND_API_KEY=re_local_test
RESEND_API_URL=http://127.0.0.1:$MAIL
EMAIL_FROM="MWN BARBER <rendez-vous@mwn-barber.test>"
ADMIN_NOTIFICATION_EMAIL=admin@mwn-barber.test
CRON_SECRET=local-only-cron-secret
ALLOW_INSECURE_CALENDAR_URLS=1
ENV
echo "Pile locale prête. Variables : $STATE/env"
