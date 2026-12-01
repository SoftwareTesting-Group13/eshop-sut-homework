#!/bin/bash
# Pre-flight fixture check — RUN BEFORE EVERY SCENARIO.
# Backend DROPs all tables on every boot, so any restart wipes seeded users.
# Fails fast (exit 1) instead of producing a 10-minute invalid run.
# Usage: ./preflight.sh [MIN_USERS]
set -u
DB="/Users/cuong/Documents/Code/eshop-sut-homework/backend/database.sqlite"
MIN="${1:-30}"
fail=0
code=$(curl -s -m 5 -o /dev/null -w "%{http_code}" http://localhost:3000/api/products)
[ "$code" = "200" ] || { echo "FAIL: backend :3000 -> HTTP $code"; fail=1; }
n=$(sqlite3 "$DB" "SELECT COUNT(*) FROM users WHERE email LIKE 'perf%@eshop.test';")
[ "$n" -ge "$MIN" ] || { echo "FAIL: only $n perf users (need >= $MIN) — run seed-users.sh"; fail=1; }
locked=$(sqlite3 "$DB" "SELECT COUNT(*) FROM users WHERE locked_until IS NOT NULL;")
[ "$locked" = "0" ] || { echo "FAIL: $locked users locked — run reset-db.sh"; fail=1; }
tok=$(curl -s -m 5 -X POST http://localhost:3000/api/login -H 'Content-Type: application/json' \
  -d '{"email":"perf01@eshop.test","password":"Perf1234!"}' | python3 -c "import json,sys; print(json.load(sys.stdin).get('token','NO_TOKEN')[:10])")
[ "$tok" != "NO_TOKEN" ] || { echo "FAIL: seed login broken"; fail=1; }
[ "$fail" = "0" ] && echo "preflight OK: backend=200 users=$n locked=0 login=OK" || exit 1
