#!/usr/bin/env bash
set -euo pipefail

# Safe VPS bootstrap script for SkayMax alongside existing VPS projects.
# Uses isolated PostgreSQL role/DB ("skaymax"), isolated Redis key prefix ("skx"),
# and binds HTTP exclusively to 127.0.0.1:3010 (won't touch port 3000 or existing DBs).

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo "==> [1/5] Checking environment file (.env)"
if [ ! -f ".env" ]; then
  echo "ERROR: Missing .env file in $APP_DIR."
  echo "Copy .env.production.example to .env and fill real secrets before running."
  exit 1
fi

set -a
# shellcheck source=/dev/null
source ".env"
set +a

for VAR in DATABASE_URL REDIS_URL AUTH_SECRET SITE_URL ADMIN_MASTER_KEY DELIVERY_FEE_DHAKA DELIVERY_FEE_OUTSIDE; do
  if [ -z "${!VAR:-}" ]; then
    echo "ERROR: Required variable $VAR is empty in .env"
    exit 1
  fi
done

echo "==> [2/5] Checking self-hosted PostgreSQL & Redis availability"
if ! command -v psql >/dev/null 2>&1; then
  echo "ERROR: psql is not installed. Install self-hosted PostgreSQL 16/18 first."
  exit 1
fi
if ! command -v redis-cli >/dev/null 2>&1; then
  echo "ERROR: redis-cli is not installed. Install self-hosted Redis first."
  exit 1
fi

PG_PORT_RESOLVED="${POSTGRES_PORT:-5432}"
PG_USER_RESOLVED="${POSTGRES_USER:-skaymax}"
PG_DB_RESOLVED="${POSTGRES_DB:-skaymax}"
PG_PASS_RESOLVED="${POSTGRES_PASSWORD:-}"

if [ -n "$PG_PASS_RESOLVED" ] && command -v sudo >/dev/null 2>&1; then
  echo "    Ensuring isolated PostgreSQL role '$PG_USER_RESOLVED' and database '$PG_DB_RESOLVED'..."
  sudo -u postgres psql -p "$PG_PORT_RESOLVED" -tc "SELECT 1 FROM pg_roles WHERE rolname='${PG_USER_RESOLVED}'" | grep -q 1 || \
    sudo -u postgres psql -p "$PG_PORT_RESOLVED" -c "CREATE USER \"${PG_USER_RESOLVED}\" WITH PASSWORD '${PG_PASS_RESOLVED}';"
  sudo -u postgres psql -p "$PG_PORT_RESOLVED" -tc "SELECT 1 FROM pg_database WHERE datname='${PG_DB_RESOLVED}'" | grep -q 1 || \
    sudo -u postgres psql -p "$PG_PORT_RESOLVED" -c "CREATE DATABASE \"${PG_DB_RESOLVED}\" OWNER \"${PG_USER_RESOLVED}\";"
  sudo -u postgres psql -p "$PG_PORT_RESOLVED" -d "$PG_DB_RESOLVED" -c "ALTER DATABASE \"${PG_DB_RESOLVED}\" OWNER TO \"${PG_USER_RESOLVED}\"; GRANT ALL ON SCHEMA public TO \"${PG_USER_RESOLVED}\"; GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO \"${PG_USER_RESOLVED}\"; GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO \"${PG_USER_RESOLVED}\";"
fi

echo "==> [3/5] Installing Node dependencies (including drizzle-kit & tsx)"
npm ci --include=dev --no-audit --no-fund

echo "==> [4/5] Applying database migrations and idempotent seed"
npx drizzle-kit migrate
if [ "${RUN_SEED:-0}" = "1" ]; then
  npm run db:seed
fi

echo "==> [5/5] Building Next.js production bundle"
mkdir -p logs public/images/uploads backups
# Stale/partial .next (e.g. missing preview-props.json) crash-loops next start
rm -rf .next
npm run build
# package.json build already runs ensure-preview-props.mjs; double-check:
if [ ! -f ".next/server/preview-props.json" ]; then
  node scripts/ensure-preview-props.mjs
fi
if [ ! -f ".next/BUILD_ID" ] || [ ! -f ".next/server/preview-props.json" ]; then
  echo "ERROR: Production build incomplete (.next/BUILD_ID or preview-props.json missing)."
  exit 1
fi

echo "✓ SkayMax build and database preparation complete!"
echo "  Start with PM2: pm2 start ecosystem.config.cjs --env production && pm2 save"
