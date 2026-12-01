#!/bin/bash
# Reset account-lockout flags after Stress/Spike runs (documents Task 1 requirement).
# Usage: ./reset-db.sh [--full-restore]
# Default: only clears login_attempts/locked_until, keeps orders/data.
# --full-restore: restore backend/database.sqlite from backend/database.hw05.backup.sqlite
#   (also wipes orders) — then restart backend manually.
set -u
DB="/Users/cuong/Documents/Code/eshop-sut-homework/backend/database.sqlite"
BACKUP="/Users/cuong/Documents/Code/eshop-sut-homework/backend/database.hw05.backup.sqlite"
if [ "${1:-}" = "--full-restore" ]; then
  cp "$BACKUP" "$DB"
  echo "DB restored from backup. RESTART backend (it holds carts in RAM)."
else
  sqlite3 "$DB" "UPDATE users SET login_attempts = 0, locked_until = NULL;"
  echo "Lockout flags cleared."
fi
echo "--- perf users status ---"
sqlite3 "$DB" "SELECT email, login_attempts, locked_until FROM users WHERE email LIKE 'perf%@eshop.test' LIMIT 10;"
echo "--- locked count ---"
sqlite3 "$DB" "SELECT COUNT(*) FROM users WHERE locked_until IS NOT NULL;"
