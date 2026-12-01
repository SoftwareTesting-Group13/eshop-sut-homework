# Example: EShop HW05 (Vietnamese e-commerce demo API)

Instantiation of the skill on `POST /api/login → GET /api/products?search →
GET /api/products/:id → POST /api/cart → POST /api/checkout →
GET /api/orders/my-orders` (auth-heavy → read-heavy → transactional).

## Inputs used

- Base `http://localhost:3000`; 200/60/150/200 seeded users
  (`perfNN@eshop.test`); product IDs 1–5 read from the live API.
- Backend facts from source: login lockout (+2 counter, 180s — spec says
  +1/30s), `DROP TABLE` + reseed on every boot, carts in process RAM,
  401 unknown-user vs 403 locked/invalid-token (`jwt.verify` fail).
- Machine: MacBook Pro M1, 8 cores, 16GB, `mbpm1.local`.

## Runs (all with preflight + 15–30s resource sampling)

| Scenario | Load | Result |
| --- | --- | --- |
| Load | 30 VU, ramp 60s, 10′ (Summary Report) | 6806 samples, 0%, RPS 11.39, p95 ≤ 8ms |
| Stress | 10→150 VU, ramp 300s, 15′ (Aggregate Report) | 56049 samples, 0%, RPS 62.44, p95 ≤ 7ms — no breaking point |
| Spike | 5→200 VU in 10s, hold 5′ (View Results Tree, errors-only) | 46985 samples, 0%, RPS 157.3, p95 ≤ 7ms — recovered |
| Soak | 100 VU, 12′ (Load plan + `-Jthreads/-Jduration` overrides) | 27426 samples, 0%, RPS 38.2 flat; RSS sawtooth 49–127MB |

Endurance: sustained ≥38 RPS (62 RPS/15′ observed), peak 157 RPS,
RAM < 150MB throughout; breaking point not reached within 200 VU.

## Incidents that shaped the hard rules

1. **Invalid Load run 1** (66.5% errors): backend restarted → `DROP TABLE`
   wiped seeded users → login 401 → token empty → 403 cascade. Preserved at
   `evidence/runs/load-invalid-fixture/`; process fix = mandatory
   `preflight.sh` (this skill's step 5).
2. **Two hand-written JMX bugs** (TestPlan/hashTree nesting;
   `SampleSaveConfiguration` tags) caught only by running — generator now
   self-checks structure (skill step 3: generate, don't hand-write).
3. **Retracted issue claim**: restart-wipes-data is by-design demo behavior,
   not a bug — verify against SUT history before labeling (human-review
   lesson now in step 7).

## Files

- `scripts/make-plans.py` (single-workflow generator), `seed-users.sh`,
  `preflight.sh`, `sample-backend.sh`, `jtl-stats.sh`, `teardown.sh`
- Plans `23120223_{Load,Stress,Spike}_20261201.jmx`; raw `.jtl` + HTML +
  `backend-resources.csv` per scenario.
