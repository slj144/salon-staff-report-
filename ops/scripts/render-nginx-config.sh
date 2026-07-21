#!/usr/bin/env bash
set -Eeuo pipefail

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  echo "Run this script as root on the EC2 host." >&2
  exit 1
fi

: "${ORIGIN_VERIFY_SECRET:?Set ORIGIN_VERIFY_SECRET to the CloudFront origin header value}"
if (( ${#ORIGIN_VERIFY_SECRET} < 32 )) || [[ "$ORIGIN_VERIFY_SECRET" == *$'\n'* ]] || [[ "$ORIGIN_VERIFY_SECRET" == *'"'* ]]; then
  echo "ORIGIN_VERIFY_SECRET must be at least 32 characters and contain no newline or double quote." >&2
  exit 2
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ops_root="$(cd "$script_dir/.." && pwd)"
template="$ops_root/nginx/method-attendance.conf.template"
security_headers="$ops_root/nginx/method-attendance-security.conf"
target="/etc/nginx/sites-available/method-attendance.conf"
enabled="/etc/nginx/sites-enabled/method-attendance.conf"
temporary_target="$(mktemp /etc/nginx/sites-available/method-attendance.conf.XXXXXX)"

cleanup() {
  [[ -f "$temporary_target" ]] && rm -f -- "$temporary_target"
}
trap cleanup EXIT

command -v envsubst >/dev/null 2>&1 || { echo "envsubst is required (package: gettext-base)." >&2; exit 1; }
command -v nginx >/dev/null 2>&1 || { echo "nginx is required." >&2; exit 1; }

install -o root -g root -m 0644 "$security_headers" /etc/nginx/snippets/method-attendance-security.conf
envsubst '${ORIGIN_VERIFY_SECRET}' < "$template" > "$temporary_target"
install -o root -g root -m 0644 "$temporary_target" "$target"
ln -sfn "$target" "$enabled"

nginx -t
systemctl reload nginx
echo "Nginx configuration installed and reloaded."
