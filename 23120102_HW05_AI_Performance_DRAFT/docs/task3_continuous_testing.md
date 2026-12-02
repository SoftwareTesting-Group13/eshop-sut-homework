# Task 3 - Continuous Performance Testing Proposal

## Pipeline

```mermaid
flowchart TD
  A[Commit pushed / pull request opened] --> B{Change touches API, DB, auth, cart, checkout, dependencies or runtime config?}
  B -- No --> C[Skip load run; record skip reason]
  B -- Yes --> D[Build isolated SUT and seed disposable database]
  D --> E[Run API correctness smoke checks]
  E -- Fail --> F[Stop; report functional failure]
  E -- Pass --> G[Run short, low-volume k6 baseline]
  G --> H[Store raw time series, HTML/CSV summary, commit SHA and environment]
  H --> I{Compare p95 and error rate with matched baseline}
  I -- p95 regression beyond tolerance or error threshold --> J[Flag PR; attach trace and metrics]
  I -- Within tolerance --> K[Pass performance gate]
  J --> L[Re-run on stable runner / investigate]
  L --> M[Human review before blocking merge]
```

## Trigger and metrics

Run correctness checks on every commit. Run the short performance profile when backend API, database schema/queries, authentication, cart/checkout, dependency versions, runtime flags or deployment configuration change. Run a scheduled nightly baseline for broad drift. Compare p95 to a recent matched baseline on the same runner class and dataset. A proposed initial alarm is p95 regression greater than 20% and at least 50 ms absolute increase, or an error rate over 1%; calibrate these values from repeated baseline runs before making them merge-blocking.

Keep the same endpoint mix, seed data, VUs, ramp profile, think time, runner CPU/memory class and SUT version. Store raw k6 output, summaries, commit SHA, tool version and resource observations as CI artifacts. Prefer a dedicated runner or isolated container so unrelated jobs do not compete for CPU or memory.

## Trade-offs

- **Cost:** running a performance profile on every commit consumes runner time and can slow feedback. Trigger by relevant file changes, use a cheap smoke profile on PRs, and run longer soak tests nightly or before release.
- **False alarms:** shared runners, noisy neighbors, small samples and database warm-up can produce p95 spikes. Use a stable runner, warm-up, repeated samples, a tolerance band and a re-run before blocking a merge.
- **Missed regressions:** a very small PR profile may miss memory leaks and long-tail saturation. Pair it with a scheduled 10-15 minute endurance run and a pre-release stress test.
- **Threshold drift:** recalibrate only through reviewed baseline changes. Never automatically raise a threshold just to make a failing commit pass.

