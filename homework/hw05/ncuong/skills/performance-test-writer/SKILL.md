---
name: performance-test-writer
description: Turn a workload definition into data-driven Load/Stress/Spike plans (one shared end-to-end workflow, distinct report views), run them with resource monitoring, and analyse raw logs with a misinterpretation hunt. Use when load/stress/spike/soak-testing any backend API, or when regenerating a perf plan set for a new endpoint group.
---

# Performance test writer

Design, run, and analyse backend performance tests that survive contact with
reality: one shared data-driven workflow across all scenarios, fail-fast
fixture checks, resource monitoring, and log-based analysis with an explicit
hunt for metric misreadings. Proven end to end on an e-commerce API
(30→150→200 VU, 0% errors, endurance threshold with numbers);
see `examples/` for that instantiation.

## When to use

- A new endpoint group needs Load + Stress + Spike coverage.
- An existing plan set must be regenerated for changed endpoints or data.
- Raw performance logs (`.jtl`, k6 JSON, or equivalent) need analysis with
  thresholds and optimization verdicts.

Do not use it to invent workloads, skip the fixture check, assert on a single
max-latency sample, or report averages as percentiles.

## Inputs (required)

1. Workload: ordered request sequence one virtual user performs, with
   dependencies (e.g. token from auth reused by transactional calls).
2. Endpoint groups in the workload (e.g. auth-heavy / read-heavy /
   transactional) and what each contributes to the sequence.
3. Real backend facts read from the API source: status codes per outcome,
   lockout/throttle rules, state storage (DB vs process RAM), SDK/DB
   concurrency limits. Never guess behavior.
4. Data schemas: credentials pool, entity IDs that really exist (read from
   the API, not invented), valid write payloads.
5. Load profile per scenario: virtual users, ramp-up, duration, think-time.
6. Machine facts: core count, RAM, hostname (baselines are only comparable
   on the same hardware).

## Procedure (one prompt per step — never a single "run a load test" prompt)

1. **Workflow + mapping.** Define ONE end-to-end workflow covering all
   endpoint groups; record why each step belongs to its group. All scenarios
   reuse this workflow — scenario files differ only in load shape and report
   view.
2. **Data files.** Parameterize everything per virtual user (credentials,
   entity IDs, write payloads). IDs must exist in the target system; search
   terms must be URL-safe; never put invalid credentials in the load path
   (lockout/throttle will poison the run).
3. **Plan generation.** Generate plans from a single workflow definition
   (script, not hand-written XML/JSON) so "same workflow" is provable.
   Use one distinct report view per scenario. Keep load knobs overridable
   at runtime (threads/ramp/duration/data paths).
4. **Dry run (1 VU).** Prove token extraction, parameterization, and
   assertions return 200 before scaling. Fix the plan here, not at 150 VU.
5. **Preflight (mandatory, before every run).** Backend reachable, fixture
   rows ≥ threads, no locked/throttled accounts, seed login works.
   Fail fast — never start a 10-minute run on a broken fixture.
6. **Runs + monitoring.** Restart stateful services between scenarios (RAM
   carts/caches otherwise skew memory readings); re-seed + preflight after
   any restart. Record resource usage (CPU/RSS) on a fixed interval alongside
   the tool, plus hardware specs. Save full raw logs, never summaries only.
7. **Analysis + misinterpretation hunt.** Compute avg/p50/p90/p95/p99,
   error%, RPS per label from raw logs; cross-check derived rows
   (e.g. writes ↔ created records). For every AI reading, cite the exact
   log value and name the error class (see pitfalls). Judge each proposed
   optimization as feasible or hallucinated against the SUT source.
8. **Endurance threshold.** Sustained-load run (10–15 min); report concrete
   numbers: max stable RPS, p95 drift, error%, memory ceiling. If no breaking
   point was reached, say so with the tested range — never invent one.

Details, prompt templates, and the per-step checklist: `references/workflow.md`.

## Hard rules

- One shared workflow across Load/Stress/Spike; scenario files differ only
  in load shape + report view.
- Fixture check before every run; re-seed + re-check after any service
  restart (restarts may wipe seeded data — verify, don't assume).
- Report views must differ per scenario; heavy debug views (full responses)
  are errors-only at load.
- Every metric traces to the raw log (file/column/row or the command that
  computed it). No metric without provenance.
- A failed run is evidence, not garbage: preserve it, declare it invalid
  with the cause, fix the process, re-run. Never silently delete.
- Optimization verdicts must cite SUT code (query shape, storage location,
  concurrency model) — generic advice without a code anchor is a hallucination.

## Output contract

- Plans named per convention, data files, run scripts (generate/seed/
  preflight/sample/stats), raw logs + report folders per scenario.
- Metrics table (samples, RPS, avg/p50/p90/p95/p99, error% per label),
  resource trend, endurance threshold with numbers.
- Misinterpretation table (AI claim → correct log value → error class →
  why it happened), optimization verdicts with code-anchored reasoning.
- AI audit entries per working session; demo video showing tool +
  resource monitor in the same frame.

## Pre-delivery check

- [ ] Dry run green at 1 VU before any scaled run.
- [ ] Preflight passed immediately before each scenario run.
- [ ] Raw logs complete and openable in the tool; report folders generated.
- [ ] Every table value traces to a log file; cross-checks (writes ↔
  records) reconcile.
- [ ] No breaking point claimed without observed degradation; no
  percentile reported from an average.
- [ ] Plan filenames, hostnames, and run dates match across evidence.

## Common pitfalls

- Restarting stateful services wipes seeded fixtures → mass auth failures
  misread as a performance bug. Always re-seed + preflight after restart.
- Auth failure cascades: one failed login poisons every downstream
  authenticated step (401/403 storm). Diagnose from the FIRST failing step,
  not the loudest.
- Samples/s reported as workflows/s. Divide by steps-per-workflow.
- Process CPU% read as machine CPU%. Single-threaded services cap at one
  core — know the core count.
- One max-latency outlier reported as degradation. Compare against p99
  and check frequency.
- Two RSS readings reported as a leak. Read the full time series;
  sawtooth (GC) is not a monotonic leak.
- Index recommended for a leading-wildcard `LIKE`. B-tree indexes cannot
  serve it — that advice is a hallucination.
- Multi-process scaling recommended for RAM-held session state. Workers
  don't share memory — that advice breaks functionality.
