#!/usr/bin/env bash
set -Eeuo pipefail

env_file="${METHOD_ENV_FILE:-/etc/method-attendance/backend.env}"
backup_env_file="${METHOD_BACKUP_ENV_FILE:-/etc/method-attendance/backup.env}"
failure_count=0

check_command() {
  local command_name="$1"
  if command -v "$command_name" >/dev/null 2>&1; then
    printf 'OK   %-14s %s\n' "$command_name" "$(command -v "$command_name")"
  else
    printf 'FAIL %-14s missing\n' "$command_name"
    failure_count=$((failure_count + 1))
  fi
}

for command_name in node npm nginx pm2 mongodump mongorestore aws curl tar; do
  check_command "$command_name"
done

if command -v sha256sum >/dev/null 2>&1 || command -v shasum >/dev/null 2>&1; then
  echo "OK   sha256         available"
else
  echo "FAIL sha256         sha256sum/shasum missing"
  failure_count=$((failure_count + 1))
fi

if [[ -r "$env_file" ]]; then
  echo "OK   env            $env_file is readable"
else
  echo "FAIL env            $env_file is not readable"
  failure_count=$((failure_count + 1))
fi

if [[ -e "$backup_env_file" ]]; then
  echo "OK   backup env     $backup_env_file is present (root-only readability is expected)"
else
  echo "FAIL backup env     $backup_env_file is missing"
  failure_count=$((failure_count + 1))
fi

for directory in /var/www/method-attendance /var/lib/method-attendance/reports /var/lib/method-attendance/emails; do
  if [[ -d "$directory" ]] && [[ -w "$directory" ]]; then
    echo "OK   directory      $directory"
  else
    echo "FAIL directory      $directory is missing or not writable"
    failure_count=$((failure_count + 1))
  fi
done

if (( failure_count > 0 )); then
  echo "Host verification failed with $failure_count issue(s)." >&2
  exit 1
fi

echo "Host verification passed."
