#!/usr/bin/env bash
set -Eeuo pipefail

health_url="${1:-http://127.0.0.1:3000/api/v1/ready}"
attempts="${HEALTH_CHECK_ATTEMPTS:-20}"
delay_seconds="${HEALTH_CHECK_DELAY_SECONDS:-2}"

if [[ ! "$attempts" =~ ^[1-9][0-9]*$ ]] || [[ ! "$delay_seconds" =~ ^[1-9][0-9]*$ ]]; then
  echo "HEALTH_CHECK_ATTEMPTS and HEALTH_CHECK_DELAY_SECONDS must be positive integers." >&2
  exit 2
fi

for ((attempt = 1; attempt <= attempts; attempt += 1)); do
  if response="$(curl --fail --silent --show-error --max-time 5 "$health_url" 2>/dev/null)" && [[ "$response" == *'"status":"ready"'* ]]; then
    echo "Readiness check passed: $health_url"
    exit 0
  fi

  if (( attempt < attempts )); then
    sleep "$delay_seconds"
  fi
done

echo "Readiness check failed after $attempts attempts: $health_url" >&2
exit 1
