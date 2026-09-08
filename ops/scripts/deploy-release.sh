#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 /absolute/path/to/method-attendance-<release>.tar.gz" >&2
  exit 2
fi

archive="$1"
app_root="${METHOD_APP_ROOT:-/var/www/method-attendance}"
releases_root="$app_root/releases"
current_link="$app_root/current"
env_file="${METHOD_ENV_FILE:-/etc/method-attendance/backend.env}"

[[ "$archive" == /* ]] || { echo "Archive path must be absolute." >&2; exit 2; }
[[ -f "$archive" ]] || { echo "Archive not found: $archive" >&2; exit 1; }
[[ -f "$archive.sha256" ]] || { echo "Checksum sidecar not found: $archive.sha256" >&2; exit 1; }
[[ -r "$env_file" ]] || { echo "Production env file is not readable: $env_file" >&2; exit 1; }

for command_name in tar npm node pm2 curl; do
  command -v "$command_name" >/dev/null 2>&1 || { echo "Missing required command: $command_name" >&2; exit 1; }
done

hash_file() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi
}
command -v sha256sum >/dev/null 2>&1 || command -v shasum >/dev/null 2>&1 || { echo "Missing SHA-256 command." >&2; exit 1; }

expected_checksum="$(awk '{print $1}' "$archive.sha256")"
actual_checksum="$(hash_file "$archive" | awk '{print $1}')"
[[ -n "$expected_checksum" ]] && [[ "$expected_checksum" == "$actual_checksum" ]] || { echo "Release checksum validation failed." >&2; exit 1; }

if tar -tzf "$archive" | grep -Eq '(^/|(^|/)\.\.(/|$))'; then
  echo "Archive contains an unsafe path." >&2
  exit 1
fi

release_id="$(basename "$archive" .tar.gz)"
[[ "$release_id" =~ ^method-attendance-[A-Za-z0-9._-]+$ ]] || { echo "Unexpected release archive name." >&2; exit 2; }
release_dir="$releases_root/$release_id"
[[ ! -e "$release_dir" ]] || { echo "Release already exists: $release_dir" >&2; exit 1; }

mkdir -p "$releases_root"
mkdir "$release_dir"
tar -xzf "$archive" -C "$release_dir"
# Nginx runs as a separate user and must be able to traverse the release root.
chmod 0755 "$release_dir"

[[ -f "$release_dir/backend/dist/server.js" ]] || { echo "Backend build is missing from release." >&2; exit 1; }
[[ -f "$release_dir/frontend/dist/index.html" ]] || { echo "Frontend build is missing from release." >&2; exit 1; }
[[ -f "$release_dir/ops/pm2/ecosystem.config.cjs" ]] || { echo "PM2 configuration is missing from release." >&2; exit 1; }

(
  cd "$release_dir/backend"
  npm ci --omit=dev
)

previous_target="$(readlink -f "$current_link" 2>/dev/null || true)"
temporary_link="$app_root/.current-$release_id"
ln -s "$release_dir" "$temporary_link"
mv -Tf "$temporary_link" "$current_link"

start_application() {
  # PM2 reload can retain the old absolute script/cwd across release switches.
  if pm2 describe method-attendance-api >/dev/null 2>&1; then
    pm2 delete method-attendance-api || return 1
  fi
  METHOD_ENV_FILE="$env_file" pm2 start "$current_link/ops/pm2/ecosystem.config.cjs" --update-env
}

rollback_application() {
  if [[ -n "$previous_target" ]] && [[ -d "$previous_target" ]]; then
    rollback_link="$app_root/.rollback-$release_id"
    ln -s "$previous_target" "$rollback_link"
    mv -Tf "$rollback_link" "$current_link"
    start_application >/dev/null 2>&1 || true
  fi
}

if ! start_application; then
  rollback_application
  echo "PM2 could not start the new release; previous release restored." >&2
  exit 1
fi

if ! "$current_link/ops/scripts/health-check.sh"; then
  rollback_application
  echo "New release failed readiness; previous release restored." >&2
  exit 1
fi

pm2 save
echo "Deployment complete: $release_id"
