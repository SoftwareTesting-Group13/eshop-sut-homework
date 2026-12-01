#!/bin/bash
# Sample backend CPU/RSS every 15s during a run -> results/<scenario>/backend-resources.csv
# Usage: ./sample-backend.sh <out.csv> [interval_s]
# Stop with: kill <pid> (started with & echo $! before the run)
set -u
OUT="${1:?usage: sample-backend.sh <out.csv> [interval]}"
INT="${2:-15}"
PID=$(lsof -ti:3000 | head -1)
if [ -z "$PID" ]; then echo "ERROR: no backend on :3000"; exit 1; fi
echo "sampling backend pid=$PID -> $OUT every ${INT}s"
echo "timestamp_iso,rss_kb,cpu_pct" > "$OUT"
while true; do
  ps -p "$PID" -o rss=,pcpu= 2>/dev/null | awk -v t="$(date -u +%Y-%m-%dT%H:%M:%SZ)" '{printf "%s,%d,%.1f\n", t, $1, $2}' >> "$OUT" || break
  sleep "$INT"
done
