#!/bin/bash
# Compute avg / p50 / p90 / p95 / p99 / error% / RPS per label from a JMeter .jtl (CSV).
# Usage: ./jtl-stats.sh <file.jtl>
# Columns used: Label(2), elapsed(1), success(7), timeStamp(0).
set -u
F="${1:?usage: jtl-stats.sh <file.jtl>}"
python3 - "$F" <<'EOF'
import csv, sys
from collections import defaultdict
f = sys.argv[1]
rows = defaultdict(list)
errs = defaultdict(int)
tmin, tmax, n = None, None, 0
with open(f) as fh:
    r = csv.DictReader(fh)
    for row in r:
        try: ts, el = int(row['timeStamp']), int(row['elapsed'])
        except (KeyError, ValueError): continue
        lab = row.get('label', '(unknown)')
        rows[lab].append(el)
        n += 1
        if str(row.get('success','true')).lower() != 'true': errs[lab] += 1
        tmin = ts if tmin is None or ts < tmin else tmin
        tmax = ts if tmax is None or ts > tmax else tmax
def pct(a, p):
    if not a: return 0
    a = sorted(a); k = (len(a)-1) * p/100
    lo, hi = int(k), min(int(k)+1, len(a)-1)
    return a[lo] + (a[hi]-a[lo]) * (k-lo)
dur = max((tmax-tmin)/1000, 1)
print(f"file={f} samples={n} duration_s={dur:.1f} RPS={n/dur:.2f}")
print(f"{'label':45s} {'n':>6s} {'err%':>6s} {'avg':>8s} {'p50':>8s} {'p90':>8s} {'p95':>8s} {'p99':>8s}")
for lab in sorted(rows):
    a = rows[lab]; e = errs[lab]/len(a)*100
    print(f"{lab[:45]:45s} {len(a):6d} {e:6.2f} {sum(a)/len(a):8.1f} {pct(a,50):8.1f} {pct(a,90):8.1f} {pct(a,95):8.1f} {pct(a,99):8.1f}")
EOF
