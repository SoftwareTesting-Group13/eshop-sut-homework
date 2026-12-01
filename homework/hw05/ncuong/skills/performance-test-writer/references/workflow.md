# Workflow reference — performance-test-writer

One prompt per step. Each step ends with a verifiable artifact before
moving on.

## Step 1 — Workload + mapping

> "Define the end-to-end virtual-user workflow for [endpoint group].
> Ordered steps: ... Dependencies (token/ID passing): ... Map each step to
> its endpoint group and justify."

Artifact: workflow diagram + mapping table.

## Step 2 — Data

> "Generate the CSV schemas and rows: [credentials pool size],
> [entity IDs — read them from the live API first], [write payloads].
> Constraints: [lockout/throttle rules], [URL-safe values]."

Artifact: `data/*.csv`; verify row count and one live lookup per ID.

## Step 3 — Plans

> "Generate Load/Stress/Spike plans from the single workflow definition
> ([generator or tool]). Load shape per scenario: ... One distinct report
> view per scenario. All knobs overridable at runtime."

Artifact: plans open cleanly in the tool; structure self-check passes.

## Step 4 — Dry run

> "Run 1 VU end to end. Prove: auth token extracted, all steps 200,
> assertions green."

Artifact: mini log with 0% errors. Do not scale until green.

## Step 5 — Preflight + runs

> "Preflight: [reachability, fixture rows ≥ threads, locks = 0, seed login].
> Then run [scenario] with resource sampling every [N]s."

Artifact per run: raw log + report folder + resource CSV + run notes
(start time, config, anomalies).

## Step 6 — Analysis

> "From the raw logs compute per label: n, error%, avg/p50/p90/p95/p99,
> RPS. Cross-check [writes ↔ records]. Propose pass/fail thresholds."

Then, separately:

> "Review the analysis above. For each claim cite the exact log value;
> name the error class (avg-vs-percentile, sample-vs-workflow, per-core
> CPU, outlier-max, two-point-leak). Judge each optimization
> feasible/hallucinated against SUT source."

Artifact: metrics table + misinterpretation table + verdicts.
