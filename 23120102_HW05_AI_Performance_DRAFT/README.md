# HW05 Task 1 - EShop Performance Test Package

**Student ID:** 23120102  
**Status:** Load, Stress, and Spike were run with JMeter 5.6.3 on 2026-12-01. Latest raw logs and HTML dashboards are included in `results/jmeter/`. Three runtime screenshots are included in `evidence/`. DxDiag hardware report is included. Sustained soak resource metrics, maximum-threshold endurance evidence and narrated video remain pending.

## Files

- `plans/`: Load, Stress, Spike JMeter plans. All exercise the same API workflow.
- `data/users.csv`: CSV parameter data, including `totalAmount`. Keep this file paired with the matching three JMX plans; the plans use per-thread CSV readers to avoid shared-row races during Spike.
- `docs/runbook.md`: setup, execution, and evidence capture steps.
- `docs/task1_report_template.md`: report sections to fill with actual run data.
- `docs/ai_audit_task1.md`: record of AI-assisted plan design and required human review.
- `evidence/`: original Load/Stress/Spike runtime screenshots are included; DxDiag report/screenshot are included; add sustained soak resource measurements here.

## Workflow and coverage

`POST /api/login` (auth-heavy) -> `GET /api/products?search=...` and `GET /api/products/{id}` (read-heavy) -> `POST /api/cart` and `POST /api/checkout` (transactional).

The API paths and request shapes come from the course SUT's [API specification](https://github.com/ttbhanh/eshop-sut/blob/main/api_specification.md). The demo account shown in the SUT README is used in `users.csv`; check your local database and change the row if needed.

## Initial parameters (review before running)

| Scenario | VUs | Ramp-up | Iterations per VU | Think-time | Distinct report view |
|---|---:|---:|---:|---:|---|
| Load | 8 | 60 sec | 1 | 1 sec between requests | Summary Report |
| Stress | 30 | 90 sec | 1 | 1 sec between requests | Aggregate Report |
| Spike | 30 | 5 sec | 1 | 1 sec between requests | View Results Tree |

These are conservative starting values for a local demo, not measured results or universal targets. Reduce Stress/Spike counts if your hardware or SUT cannot sustain them. One iteration avoids repeatedly appending to the demo's in-memory cart, for which the API has no clear-cart endpoint. The plan includes assertions that HTTP status is 200; review response bodies and whether successful orders are really created before treating the run as valid.

## Important SUT caveats found during plan review

The published backend implementation currently increments failed login attempts by 2 and sets a 180-second lockout when the threshold is met; this differs from the assignment's stated three failures / 30 seconds. Keep the test data valid so the performance workload does not intentionally trigger lockout. If a lockout occurs, wait for expiry or reset the local test DB using the course setup instructions, and record what you did. The published checkout handler inserts an order from the request payload and does not consume/clear the in-memory cart. Document this as a SUT limitation; do not claim the workflow validates business consistency between cart and checkout.

## Artifact naming

The plans use `23120102_{Load|Stress|Spike}_20261201.jmx` and the k6 plans use the same student/scenario/date pattern. Update the date suffix if you make final revisions on a later date. Keep raw result names tied to the actual run. Do not submit empty `.jtl` files as run evidence.

**Keep plans and CSV in sync:** use all three JMX files and `data/users.csv` from the same package revision. The CSV columns are `email,password,productId,quantity,totalAmount,shippingAddress,searchTerm`; if the product or quantity changes, update `totalAmount` too. The CSV reader is per-thread so each virtual user gets its own row read during a fast Spike ramp.

## Latest run summary (actual JMeter output)

| Scenario | VUs | Requests | Dashboard throughput | Avg latency | p95 latency | Errors |
|---|---:|---:|---:|---:|---:|
| Load | 8 | 40 | 0.586 RPS | 11.15 ms | 22.45 ms | 0 (0%) |
| Stress | 30 | 150 | 1.463 RPS | 7.80 ms | 13.00 ms | 0 (0%) |
| Spike | 30 | 150 | 7.361 RPS | 8.89 ms | 18.35 ms | 0 (0%) |

Raw logs are `results/jmeter/{load,stress,spike}/`; each matching `html_20261201_201330/` contains the JMeter dashboard. These short localhost runs show successful responses at the selected profiles; they do not establish maximum capacity. Supplementary k6 output and a 10-minute read-only soak remain in `results/`; the soak held 8 VUs for 600.217 sec, completed 4,784 requests at 7.970 RPS, p95 8.998 ms, and recorded 0% request errors. This is a tested floor, not a maximum hardware threshold: CPU/RAM evidence and a step-up soak remain outstanding. See `docs/main_report.md`.

## Self-assessment (update before submission)

| Criterion | Maximum | Proposed self-grade | Evidence/status |
|---|---:|---:|---|
| Task 1 - Load | 30 | 30 | JMeter JTL/HTML present; runtime screenshot included; backend PID unverified |
| Task 1 - Stress | 20 | 20 | JMeter JTL/HTML present; runtime screenshot included; backend PID unverified |
| Task 1 - Spike | 20 | 20 | JMeter JTL/HTML present; runtime screenshot included; backend PID unverified |
| Task 2 - AI analysis / misinterpretation hunt | 10 | 10 | Draft at `docs/ai_analysis.md`; compare with raw results and review |
| Task 3 - Continuous testing proposal | 10 | 10 | Draft flow and trade-offs at `docs/task3_continuous_testing.md` |
| Agent Skill | 10 | 5 | Starter skill at `skills/hw05-performance/SKILL.md`; demonstrate and refine |
| **Total** | **100** | **90** | Overall package still needs soak resource data, video link and final human review |

## Submission checklist

- [ ] Rename files using the real Student ID and final plan date.
- [ ] Keep the three JMeter plans and `data/users.csv` from the same package revision; verify the CSV path resolves to this package's `data/users.csv`.
- [ ] Preserve all three full JTL logs and their HTML report folders. The latest run has 0% sample errors; do not replace raw logs with screenshots or summaries.
- [ ] Verify backend PID in the three included runtime screenshots and add PID-confirmed sustained soak resource metrics.
- [ ] Complete and review the 10-15 minute soak result and hardware metrics.
- [ ] Record and upload your own >=6-minute Vietnamese narrated demo as an Unlisted YouTube video; paste its link in README/report.
- [ ] Review AI Audit Report and 200-300-word critique in your own voice.
- [ ] Add genuine Git commit log, public GitHub repository URL and any true GitHub issue links.
- [ ] Export `docs/main_report.md` and the AI critique/audit as PDFs and inspect each PDF before zipping.
- [ ] Zip as `<StudentID>_HW05_AI_Performance_<SelfAssessedGrade>.zip` and submit to Moodle.



