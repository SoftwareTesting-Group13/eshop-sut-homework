# HW05 - Performance Testing Report

**Student ID:** 23120102  
**Test date:** 2026-12-01  
**SUT:** EShop course demo, local backend on `http://localhost:3000`  
**Primary load tool:** Apache JMeter 5.6.3; k6 2.4.0 was used for supplementary local runs.  
**Host reported by JMeter runtime:** `LAPTOP-3DO5V9GG` (student confirmed this matches the previous homework machine).  
**Operating system / architecture:** Windows 11 / amd64  
**Available processors reported by JMeter runtime:** 20 logical processors  
**Hardware:** Acer Nitro AN515-58, Windows 11 Home Single Language build 26200.9974, Intel Core i7-12700H (20 logical processors), 8 GB RAM; DxDiag report and screenshot are in `evidence/`. Same-frame Load, Stress, and Spike screenshots are included; student confirmed backend PID `24072`.

> The final Load, Stress, and Spike JMeter runs were executed from the HW05 package against the local EShop backend on 2026-12-01. Their raw `.jtl` files and Apache HTML dashboards are included under `results/jmeter/`. The results show zero failed samples for these three runs. The three runtime screenshots are included in `evidence/`; the student confirmed backend PID `24072`. They show 0% CPU at each capture and 7,076 KB (Load), 8,196 KB (Stress), and 9,076 KB (Spike) for that PID. These are instantaneous readings, not averages or peaks.

## 1. Scope and workflow

The same API workflow was exercised in Load, Stress and Spike: (1) authenticate, (2) search/list products, (3) load a product detail, (4) add the product to cart, and (5) create an order. It covers the required endpoint groups:

| Group | Requests | Purpose |
|---|---|---|
| Auth-heavy | `POST /api/login` | Authenticate each virtual user and extract its bearer token. |
| Read-heavy | `GET /api/products?search=...`, `GET /api/products/{id}` | Search/list and retrieve a concrete product record. |
| Transactional | `POST /api/cart`, `POST /api/checkout` | Add a CSV-selected product and create an order. |

The endpoint paths and payloads follow the course SUT [API specification](https://github.com/ttbhanh/eshop-sut/blob/main/api_specification.md). CSV data is in `data/users.csv`. The local seeded account and product ID were confirmed against the local backend before the scenarios.

## 2. Scenarios

| Scenario | Max VUs | Ramp / stages | Workflow iterations | Think time | Report view |
|---|---:|---|---|---:|---|
| Load | 8 | Ramp to 8 over 60 sec, brief hold, ramp down | 8 complete workflows | 1 sec between requests | HTML summary + raw JSON time series |
| Stress | 30 | Ramp to 30 over 90 sec, brief hold, ramp down | 30 complete workflows | 1 sec between requests | CSV summary + raw CSV time series |
| Spike | 30 | 0 to 30 over 5 sec, 5 sec hold, 5 sec ramp down | 30 complete workflows | 1 sec between requests | Markdown summary + raw JSON time series |
| Soak (read-only) | 8 | Fixed 8 VUs for 10 min | 2,392 read iterations / 4,784 requests | 1 sec between listing and detail | CSV summary + raw JSON time series |

The selected volumes are starting points for a local demo and are not universal capacity limits. Each VU performs one end-to-end transaction. The demo keeps cart data in memory and has no clear-cart API, so repeating the transactional workflow would grow that in-memory collection; a one-workflow-per-VU design avoids repeated writes to it.

## 3. Primary results from raw JMeter output

The following are from the latest JMeter `.jtl` files and matching HTML dashboards in `results/jmeter/`. Each virtual user completed the same five-request workflow. The dashboard's `Total` row provides aggregate request latency and throughput.

| Scenario | VUs | Samples | Errors | Throughput (RPS) | Avg latency (ms) | p95 latency (ms) | Max latency (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Load | 8 | 40 | 0 (0%) | 0.586 | 11.15 | 22.45 | 163 |
| Stress | 30 | 150 | 0 (0%) | 1.463 | 7.80 | 13.00 | 134 |
| Spike | 30 | 150 | 0 (0%) | 7.361 | 8.89 | 18.35 | 113 |

Throughput values are the Apache dashboard's `Total` throughput for each short scenario, not an endurance capacity limit. The full test durations were about 73 seconds, 107 seconds, and 25 seconds respectively, including ramp-up and think-time. These runs establish successful responses at the selected profiles; they do not determine the maximum sustainable load. The one-iteration workload and the single local backend should also be considered when interpreting the rates.

## 3.1 Supplementary results from raw k6 output

| Scenario | VU maximum | Complete workflows | HTTP requests | Throughput over full run (RPS) | HTTP duration avg (ms) | HTTP duration p95 (ms) | `http_req_failed` rate | Check pass rate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Load | 8 | 8 | 40 | 0.556 | 7.10 | 9.884 | 0% | 100% (64/64) |
| Stress | 30 | 30 | 150 | 1.471 | 2.58 | 5.889 | 0% | 100% (240/240) |
| Spike | 30 | 30 | 150 | 6.000 | 2.34 | 5.589 | 0% | 100% (240/240) |

The RPS figures are total request counts divided by the full scenario elapsed time, including ramp-up, think time, ramp-down and graceful stopping. They are not the peak rate at a steady plateau. `http_req_duration` is request latency; `iteration_duration` also includes think time. All 8/30/30 workflow iterations completed. k6 also records interrupted idle iterations when ramp-down terminates VUs sleeping after their single transaction; these interruptions did not include failed HTTP checks. Inspect raw output before using any metric in a conclusion.

Results: `results/load/raw.json`, `results/stress/raw.csv`, `results/spike/raw.json`. Distinct summary views: `results/load/report.html`, `results/stress/report.csv`, `results/spike/report.md`.

## 4. Assertions and observed behavior

All 8 checks passed for every workflow: login 200; listing 200; detail 200 and matching product ID; numeric product price; cart 200; checkout 200 with an order ID. This establishes successful API responses for the tested data. It does not prove all business rules or cart/checkout consistency.

## 5. SUT limitations noted during source review

The assignment text describes lockout after three failures for 30 seconds. The public backend source appears to add two attempts per failed login and set a 180-second lockout; validate the exact local commit. The backend's checkout handler inserts an order using the posted `total_amount` and does not consume or clear the in-memory cart. This means the workflow covers both endpoint groups and successful order creation, but does not demonstrate that checkout derives its amount from the server-side cart. These behaviors should be reported as observed SUT limitations, not attributed to the load tool.

## 6. Resource evidence and endurance test

- Load / Stress / Spike runtime screenshots: included in `evidence/`; student confirmed backend PID `24072`. Observed memory at capture: 7,076 / 8,196 / 9,076 KB; CPU displayed 0% at each instant.
- Hardware report and hostname: DxDiag attached; host `LAPTOP-3DO5V9GG` matches the JMeter runtime hostname.
- 10-minute sustained-load run: 8 VUs, 4,784 read requests, 7.970 RPS, p95 8.998 ms, request error rate 0%, check pass rate 100% (4,784/4,784); see `results/soak/report.csv` and `results/soak/raw.json`.
- Demonstrated stable capacity floor: approximately 7.97 read RPS at 8 VUs for 10 minutes on this host. This did not locate the maximum stable RPS or memory ceiling; no step-up soak was run.
- Backend CPU / peak memory during soak: not measured. The three screenshots provide only instantaneous readings during Load/Stress/Spike; capture sustained metrics during soak on the declared host.
- Stability method: all HTTP checks passed and no request errors were recorded for the full 600.217-second test. The 8-VU workload is the tested level, not a proven maximum.

The shell used for these runs could not read the backend process through Windows process and performance-counter APIs. Do not infer averages or peaks from the three instantaneous Task Manager screenshots. Capture sustained Task Manager measurements during soak and append the hardware report.

## 7. Evidence index

| Evidence | File / status |
|---|---|
| Load raw output / report | `results/jmeter/load/Load_20261201_201330.jtl`, matching `html_20261201_201330/index.html` |
| Stress raw output / report | `results/jmeter/stress/Stress_20261201_201330.jtl`, matching `html_20261201_201330/index.html` |
| Spike raw output / report | `results/jmeter/spike/Spike_20261201_201330.jtl`, matching `html_20261201_201330/index.html` |
| Test scripts and CSV | `k6/`, `data/users.csv` |
| Runtime screenshots | `evidence/Load_resources_20261201.png`, `Stress_resources_20261201.png`, and `Spike_resources_20261201.png`; PID 24072 confirmed by student; instantaneous readings only |
| Hardware specification report/screenshot | `evidence/hardware_info.txt` and `evidence/hardware_system_tab_20261201.png` |
| Demo video, unlisted YouTube, >=6 min, own Vietnamese narration | Pending recording by student |

## 10. AI analysis critique

During this assignment, AI helped translate the endpoint specification into a repeatable workflow and drafted the Load, Stress, and Spike plans. It also made a concrete configuration mistake: the JMeter plans used `../data/users.csv` while instructing me to run from the HW05 package root. JMeter therefore read the parent folder's CSV, whose columns did not match the seven variables in the plans. The resulting `${searchTerm}` URL and Checkout `400` responses were caused by the test setup, not proof of an SUT defect. I corrected the path to `data/users.csv`, aligned the CSV fields, and used per-thread readers. The final JTLs then recorded zero failed samples across 40, 150, and 150 requests. I did not weaken the assertions to get a green run; I fixed the request data after comparing it with a successful manual workflow. That distinction matters: genuine SUT failures should remain visible, while malformed or unresolved test inputs should be corrected.

AI also needed human review of performance claims. The short JMeter runs produced p95 values of 22.45 ms, 13.00 ms, and 18.35 ms, but their different ramp profiles and short durations do not establish maximum capacity. The 10-minute read-only soak only demonstrated a stable floor at 8 VUs; without process CPU/RAM and a step-up test, it cannot prove the hardware limit. The assistant's restricted shell could not start JMeter because of Windows Java Preferences access, but I ran JMeter locally and used those real JTLs as the primary results. I learned to use AI for drafts and metric checks, then verify file paths, request data, assertions, and every numeric claim against the raw output. I remain responsible for collecting evidence AI cannot supply truthfully, including my machine's resource measurements and my own narrated demo.

The detailed metric review, feasible/hallucinated optimization assessments, and interaction record are in `docs/ai_analysis.md` and `docs/ai_audit_task1.md`. The separate 200–300-word critique is in `docs/ai_critique.md`.

## 8. Continuous performance-testing proposal

On every commit, run functional smoke checks. Trigger the short performance profile for changes to API handlers, database schema/queries, authentication, cart/checkout, dependencies or runtime configuration. Store raw output, report, SUT commit, dataset version and runner details as build artifacts. Compare p95 with a recent matched baseline. As a starting proposal, flag a p95 regression greater than 20% and at least 50 ms absolute, or error rate over 1%; calibrate these values on repeated stable-runner samples before making them merge-blocking. Re-run a flagged result once on an isolated runner and have a person review noisy failures. Run a 10-15 minute endurance profile nightly or before release to find memory growth and slower degradation that a short PR run can miss.

The detailed flowchart and cost/false-alarm trade-offs are in `docs/task3_continuous_testing.md`. The main risks are CI cost, shared-runner noise, warm-up and false alarms; a too-small PR test can also miss long-term memory growth. Keep the runner class, data, warm-up, VU profile and tool version stable, and make baseline changes through review.

## 9. AI critique and audit appendices

The 200-300-word AI critique draft is in `docs/ai_critique.md`. The interaction record is in `docs/ai_audit_task1.md`. Both require student review and exact timestamps from the chat history before PDF export.

## References

- Course SUT repository and API specification: https://github.com/ttbhanh/eshop-sut
- Apache JMeter download / version info: https://jmeter.apache.org/download_jmeter.cgi
- Grafana k6 installation and results output: https://grafana.com/docs/k6/latest/set-up/install-k6/ and https://grafana.com/docs/k6/latest/results-output/




