#!/usr/bin/env bash
set -Eeuo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
project_root="$(cd "$script_dir/../.." && pwd)"
artifact_dir="${METHOD_ARTIFACT_DIR:-$project_root/artifacts}"

for command_name in git npm tar; do
  command -v "$command_name" >/dev/null 2>&1 || { echo "Missing required command: $command_name" >&2; exit 1; }
done

hash_file() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi
}
command -v sha256sum >/dev/null 2>&1 || command -v shasum >/dev/null 2>&1 || { echo "Missing SHA-256 command." >&2; exit 1; }

if [[ "${ALLOW_DIRTY_RELEASE:-0}" != "1" ]] && [[ -n "$(git -C "$project_root" status --porcelain)" ]]; then
  echo "The worktree is not clean. Commit the intended release or set ALLOW_DIRTY_RELEASE=1 for a non-production rehearsal." >&2
  exit 1
fi

commit="$(git -C "$project_root" rev-parse --short=12 HEAD)"
release_id="$(date -u +%Y%m%dT%H%M%SZ)-$commit"
temporary_parent="${TMPDIR:-/tmp}"
temporary_parent="${temporary_parent%/}"
temporary_root="$(mktemp -d "$temporary_parent/method-attendance-release.XXXXXX")"

cleanup() {
  if [[ "$temporary_root" == "$temporary_parent/method-attendance-release."* ]] && [[ -d "$temporary_root" ]]; then
    rm -rf -- "$temporary_root"
  fi
}
trap cleanup EXIT

git -C "$project_root" archive HEAD | tar -x -C "$temporary_root"

if [[ "${ALLOW_DIRTY_RELEASE:-0}" == "1" ]]; then
  echo "Warning: rehearsal still packages HEAD; uncommitted files are intentionally excluded." >&2
fi

(
  cd "$temporary_root/backend"
  npm ci
  npm run build
  npm test
  rm -rf -- node_modules
)

(
  cd "$temporary_root/frontend"
  npm ci
  VITE_API_URL=/api/v1 npm run build
  npm test
  rm -rf -- node_modules
)

mkdir -p "$artifact_dir"
archive="$artifact_dir/method-attendance-$release_id.tar.gz"
# Prevent macOS metadata such as com.apple.provenance from entering Linux releases.
COPYFILE_DISABLE=1 tar -czf "$archive" -C "$temporary_root" .
(
  cd "$artifact_dir"
  hash_file "$(basename "$archive")" > "$(basename "$archive").sha256"
)

echo "Release artifact: $archive"
echo "Checksum: $archive.sha256"
