#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
FILENAME="skaymax_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is not set." >&2
  exit 1
fi

pg_dump "$DATABASE_URL" --no-owner --no-privileges | gzip > "${BACKUP_DIR}/${FILENAME}"
find "$BACKUP_DIR" -type f -name "skaymax_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "Backup written to ${BACKUP_DIR}/${FILENAME}"
