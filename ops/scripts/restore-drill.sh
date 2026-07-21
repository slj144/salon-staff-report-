#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

if [[ $# -ne 3 ]] || [[ "$1" != "--confirm-restore-drill" ]]; then
  echo "Usage: $0 --confirm-restore-drill s3://bucket/path/file.archive.gz <target-database>" >&2
  exit 2
fi

source_uri="$2"
target_database="$3"
env_file="${METHOD_BACKUP_ENV_FILE:-/etc/method-attendance/backup.env}"

[[ "$source_uri" == s3://*.archive.gz ]] || { echo "Source must be an S3 .archive.gz object." >&2; exit 2; }
[[ "$target_database" =~ ^method-attendance-restore-[A-Za-z0-9-]+$ ]] || {
  echo "Target must use the protected pattern method-attendance-restore-<identifier>." >&2
  exit 2
}
[[ -r "$env_file" ]] || { echo "Backup env file is not readable: $env_file" >&2; exit 1; }

set -a
# shellcheck disable=SC1090
source "$env_file"
set +a

: "${MONGODB_BACKUP_URI:?MONGODB_BACKUP_URI is required}"
source_database="${BACKUP_SOURCE_DATABASE:-method-attendance}"
[[ "$target_database" != "$source_database" ]] || { echo "Restore drill cannot target the production database." >&2; exit 2; }

for command_name in mongorestore aws; do
  command -v "$command_name" >/dev/null 2>&1 || { echo "Missing required command: $command_name" >&2; exit 1; }
done

hash_file() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi
}
command -v sha256sum >/dev/null 2>&1 || command -v shasum >/dev/null 2>&1 || { echo "Missing SHA-256 command." >&2; exit 1; }

temporary_parent="${TMPDIR:-/tmp}"
temporary_parent="${temporary_parent%/}"
temporary_root="$(mktemp -d "$temporary_parent/method-attendance-restore.XXXXXX")"
cleanup() {
  if [[ "$temporary_root" == "$temporary_parent/method-attendance-restore."* ]] && [[ -d "$temporary_root" ]]; then
    rm -rf -- "$temporary_root"
  fi
}
trap cleanup EXIT

archive_path="$temporary_root/restore.archive.gz"
checksum_path="$archive_path.sha256"
aws s3 cp "$source_uri" "$archive_path" --only-show-errors
aws s3 cp "$source_uri.sha256" "$checksum_path" --only-show-errors

expected_checksum="$(awk '{print $1}' "$checksum_path")"
actual_checksum="$(hash_file "$archive_path" | awk '{print $1}')"
[[ -n "$expected_checksum" ]] && [[ "$expected_checksum" == "$actual_checksum" ]] || {
  echo "Backup checksum validation failed." >&2
  exit 1
}

mongorestore \
  --uri="$MONGODB_BACKUP_URI" \
  --archive="$archive_path" \
  --gzip \
  --drop \
  --nsFrom="$source_database.*" \
  --nsTo="$target_database.*"

echo "Restore drill completed into isolated database: $target_database"
echo "Validate the restored data, then remove only this isolated database through an approved maintenance action."
