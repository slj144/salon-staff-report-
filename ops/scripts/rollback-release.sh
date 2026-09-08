#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 method-attendance-<release-id>" >&2
  exit 2
fi

release_id="$1"
[[ "$release_id" =~ ^method-attendance-[A-Za-z0-9._-]+$ ]] || { echo "Invalid release id." >&2; exit 2; }

app_root="${METHOD_APP_ROOT:-/var/www/method-attendance}"
release_dir="$app_root/releases/$release_id"
current_link="$app_root/current"
env_file="${METHOD_ENV_FILE:-/etc/method-attendance/backend.env}"

[[ -d "$release_dir" ]] || { echo "Release not found: $release_dir" >&2; exit 1; }
[[ -f "$release_dir/backend/dist/server.js" ]] || { echo "Selected release has no backend build." >&2; exit 1; }
[[ -f "$release_dir/frontend/dist/index.html" ]] || { echo "Selected release has no frontend build." >&2; exit 1; }
[[ -r "$env_file" ]] || { echo "Production env file is not readable: $env_file" >&2; exit 1; }

temporary_link="$app_root/.rollback-$release_id"
ln -s "$release_dir" "$temporary_link"
mv -Tf "$temporary_link" "$current_link"

# Recreate the process so PM2 uses this release's absolute script and cwd.
if pm2 describe method-attendance-api >/dev/null 2>&1; then
  pm2 delete method-attendance-api
fi
METHOD_ENV_FILE="$env_file" pm2 start "$current_link/ops/pm2/ecosystem.config.cjs" --update-env
"$current_link/ops/scripts/health-check.sh"
pm2 save

echo "Application rolled back to: $release_id"
