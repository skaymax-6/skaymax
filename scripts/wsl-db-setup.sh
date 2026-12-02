#!/usr/bin/env bash
set -euo pipefail

dpkg --configure -a || true

PG_CONF="/etc/postgresql/18/main/postgresql.conf"
PG_HBA="/etc/postgresql/18/main/pg_hba.conf"
REDIS_CONF="/etc/redis/redis.conf"

if [ -f "$PG_CONF" ]; then
  sed -i "s/^#*port = .*/port = 5433/" "$PG_CONF"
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
  sed -i "s/^bind .*/bind 0.0.0.0 ::1/" "$REDIS_CONF"
  sed -i "s/^protected-mode yes/protected-mode no/" "$REDIS_CONF"
fi

pg_ctlcluster 18 main restart || service postgresql restart
service redis-server restart

su - postgres -c "psql -p 5433 -tc \"SELECT 1 FROM pg_roles WHERE rolname='skaymax'\" | grep -q 1 || psql -p 5433 -c \"CREATE ROLE skaymax WITH LOGIN PASSWORD 'skaymax_dev_password';\""
su - postgres -c "psql -p 5433 -tc \"SELECT 1 FROM pg_database WHERE datname='skaymax'\" | grep -q 1 || psql -p 5433 -c \"CREATE DATABASE skaymax OWNER skaymax;\""

pg_isready -h 127.0.0.1 -p 5433
redis-cli -h 127.0.0.1 -p 6379 ping
