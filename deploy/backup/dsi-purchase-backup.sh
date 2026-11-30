#!/usr/bin/env bash
# Install at /usr/local/sbin/dsi-purchase-backup and run from cron:
# 15 2 * * * /usr/local/sbin/dsi-purchase-backup >> /var/log/dsi-purchase/backup.log 2>&1
set -euo pipefail

APP_ENV_FILE="${APP_ENV_FILE:-/etc/dsi-purchase/app.env}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/dsi-purchase}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"

# shellcheck disable=SC1090
set -a; . "$APP_ENV_FILE"; set +a
mkdir -p "$BACKUP_DIR"

PGPASSWORD="$DB_PASSWORD" pg_dump \
  --host="$DB_HOST" --port="$DB_PORT" --username="$DB_USER" \
  --format=custom --no-owner --dbname="$DB_DATABASE" \
  | gzip > "$BACKUP_DIR/db-$STAMP.dump.gz"

tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" -C "$(dirname "$UPLOAD_PATH")" "$(basename "$UPLOAD_PATH")"

find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -delete
echo "Backup selesai: $STAMP"
