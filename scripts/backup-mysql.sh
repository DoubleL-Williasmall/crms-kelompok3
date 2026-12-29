#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR=""
RETENTION_DAYS=14
DATE_TAG="20261229_195908"

mkdir -p ""

mysqldump \
  -h "" \
  -P "" \
  -u "" \
  -p"" \
  --single-transaction \
  --routines \
  --triggers \
  "" | gzip > "/crms_.sql.gz"

find "" -type f -name "crms_*.sql.gz" -mtime +"" -delete
