#!/bin/bash
# Seed perf-test users via POST /api/register (idempotent: skip existing).
# Usage: ./seed-users.sh [COUNT] [PREFIX]
# Default: 60 users perf01@eshop.test ... perf60@eshop.test / Perf1234!
set -u
COUNT="${1:-60}"
PREFIX="${2:-perf}"
BASE="${BASE_URL:-http://localhost:3000}"
PASS="${PERF_PASS:-Perf1234!}"
OUT="$(dirname "$0")/../data/users.csv"

tmp="$(mktemp)"
echo "email,password" > "$tmp"
created=0; skipped=0; failed=0
for i in $(seq -f "%02g" 1 "$COUNT"); do
  email="${PREFIX}${i}@eshop.test"
  code=$(curl -s -o /dev/null -w "%{http_code}" -m 10 -X POST "$BASE/api/register" \
    -H 'Content-Type: application/json' \
    -d "{\"name\":\"Perf User $i\",\"email\":\"$email\",\"password\":\"$PASS\"}")
  case "$code" in
    200|201) created=$((created+1)) ;;
    400|409) skipped=$((skipped+1)) ;;  # already exists
    *) failed=$((failed+1)); echo "WARN: $email -> HTTP $code" >&2 ;;
  esac
  echo "$email,$PASS" >> "$tmp"
done
mkdir -p "$(dirname "$OUT")"
mv "$tmp" "$OUT"
echo "created=$created skipped=$skipped failed=$failed total=$COUNT -> $OUT"
