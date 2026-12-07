#!/usr/bin/env bash
set -euo pipefail

# Fast path: if PostgreSQL (5438) and Redis (6382) are already live, exit immediately.
if pg_isready -h 127.0.0.1 -p 5438 >/dev/null 2>&1 && [ "$(redis-cli -h 127.0.0.1 -p 6382 ping 2>/dev/null || true)" = "PONG" ]; then
  pg_isready -h 127.0.0.1 -p 5438
  redis-cli -h 127.0.0.1 -p 6382 ping
  exit 0
fi

dpkg --configure -a || true

PG_CONF="/etc/postgresql/18/main/postgresql.conf"
PG_HBA="/etc/postgresql/18/main/pg_hba.conf"
REDIS_CONF="/etc/redis/redis.conf"

if [ -f "$PG_CONF" ]; then
  sed -i "s/^#*port = .*/port = 5438/" "$PG_CONF"
  if grep -q "^#*listen_addresses" "$PG_CONF"; then
    sed -i "s/^#*listen_addresses.*/listen_addresses = '*'/" "$PG_CONF"
  else
    echo "listen_addresses = '*'" >> "$PG_CONF"
  fi
fi

if [ -f "$PG_HBA" ]; then
  if ! grep -q "0.0.0.0/0" "$PG_HBA"; then
    echo "host all all 0.0.0.0/0 scram-sha-256" >> "$PG_HBA"
  fi
fi

if [ -f "$REDIS_CONF" ]; then
  sed -i "s/^#*port .*/port 6382/" "$REDIS_CONF"
  sed -i "s/^bind .*/bind 0.0.0.0 ::1/" "$REDIS_CONF"
  sed -i "s/^protected-mode yes/protected-mode no/" "$REDIS_CONF"
fi

pg_ctlcluster 18 main restart || service postgresql restart

pkill -f "redis-server.*6382" >/dev/null 2>&1 || true
if [ -f "$REDIS_CONF" ]; then
  nohup redis-server "$REDIS_CONF" --daemonize yes >/dev/null 2>&1 || service redis-server restart
else
  nohup redis-server --port 6382 --bind 0.0.0.0 --protected-mode no --daemonize yes >/dev/null 2>&1
fi

su - postgres -c "psql -p 5438 -tc \"SELECT 1 FROM pg_roles WHERE rolname='skaymax'\" | grep -q 1 || psql -p 5438 -c \"CREATE ROLE skaymax WITH LOGIN PASSWORD 'skaymax_dev_password';\""
su - postgres -c "psql -p 5438 -tc \"SELECT 1 FROM pg_database WHERE datname='skaymax'\" | grep -q 1 || psql -p 5438 -c \"CREATE DATABASE skaymax OWNER skaymax;\""
su - postgres -c "psql -p 5438 -d skaymax -c \"ALTER DATABASE skaymax OWNER TO skaymax; GRANT ALL ON SCHEMA public TO skaymax;\""

pg_isready -h 127.0.0.1 -p 5438
redis-cli -h 127.0.0.1 -p 6382 ping
