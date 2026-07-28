#!/usr/bin/env bash
set -Eeuo pipefail

env_file="${1:-${METHOD_ENV_FILE:-/etc/method-attendance/backend.env}}"
app_root="${METHOD_APP_ROOT:-/var/www/method-attendance/current}"
env_module="$app_root/backend/dist/config/env.js"

[[ -r "$env_file" ]] || { echo "Production env file is not readable: $env_file" >&2; exit 1; }
[[ -f "$env_module" ]] || { echo "Compiled environment module is missing: $env_module" >&2; exit 1; }

if grep -Eq 'REPLACE_ME|REPLACE_WITH|dxxxxxxxx|example\.com|pending\.invalid' "$env_file"; then
  echo "Production env still contains an example placeholder." >&2
  exit 1
fi

node --env-file="$env_file" -e "import(process.argv[1]).then(() => process.stdout.write('Production environment is valid.\\n'))" "file://$env_module"
