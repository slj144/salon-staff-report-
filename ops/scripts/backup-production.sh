#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

env_file="${METHOD_BACKUP_ENV_FILE:-/etc/method-attendance/backup.env}"
[[ -r "$env_file" ]] || { echo "Backup env file is not readable: $env_file" >&2; exit 1; }

set -a
# shellcheck disable=SC1090
source "$env_file"
set +a

: "${MONGODB_BACKUP_URI:?MONGODB_BACKUP_URI is required}"
: "${BACKUP_S3_URI:?BACKUP_S3_URI is required}"
: "${BACKUP_SOURCE_DATABASE:?BACKUP_SOURCE_DATABASE is required}"
: "${REPORT_STORAGE_PATH:?REPORT_STORAGE_PATH is required}"

for command_name in mongodump aws; do
  command -v "$command_name" >/dev/null 2>&1 || { echo "Missing required command: $command_name" >&2; exit 1; }
done

hash_file() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi
}
command -v sha256sum >/dev/null 2>&1 || command -v shasum >/dev/null 2>&1 || { echo "Missing SHA-256 command." >&2; exit 1; }

case "$BACKUP_S3_URI" in
  s3://*) ;;
  *) echo "BACKUP_S3_URI must start with s3://" >&2; exit 2 ;;
esac

temporary_parent="${TMPDIR:-/tmp}"
temporary_parent="${temporary_parent%/}"
temporary_root="$(mktemp -d "$temporary_parent/method-attendance-backup.XXXXXX")"
cleanup() {
  if [[ "$temporary_root" == "$temporary_parent/method-attendance-backup."* ]] && [[ -d "$temporary_root" ]]; then
    rm -rf -- "$temporary_root"
  fi
}
trap cleanup EXIT

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
archive_name="method-attendance-$timestamp.archive.gz"
archive_path="$temporary_root/$archive_name"

mongodump --uri="$MONGODB_BACKUP_URI" --db="$BACKUP_SOURCE_DATABASE" --archive="$archive_path" --gzip
hash_file "$archive_path" > "$archive_path.sha256"

aws s3 cp "$archive_path" "$BACKUP_S3_URI/database/$archive_name" --only-show-errors
aws s3 cp "$archive_path.sha256" "$BACKUP_S3_URI/database/$archive_name.sha256" --only-show-errors

if [[ -d "$REPORT_STORAGE_PATH" ]]; then
  aws s3 sync "$REPORT_STORAGE_PATH" "$BACKUP_S3_URI/reports/" --only-show-errors
fi

echo "Backup uploaded successfully: $BACKUP_S3_URI/database/$archive_name"
