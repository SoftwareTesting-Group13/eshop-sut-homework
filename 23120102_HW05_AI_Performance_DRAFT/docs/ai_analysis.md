# AI Analysis of HW05 Performance Results

## Primary interpretation of the final JMeter runs

The final JMeter runs completed 8 Load workflows / 40 samples, 30 Stress workflows / 150 samples, and 30 Spike workflows / 150 samples. All samples were marked successful: 0 errors in each `.jtl`. Apache's dashboard reports aggregate request p95 values of 22.45 ms, 13.00 ms, and 18.35 ms, with throughput of 0.586, 1.463, and 7.361 requests/sec respectively. These are short localhost runs with different ramp profiles and one workflow per VU; the higher Spike throughput does not mean it has more sustainable capacity than Load or Stress. The p95 values are response times across HTTP samples, not end-to-end workflow durations.

The current logs show that the tested requests returned successfully; they do not prove the SUT is defect-free or establish a capacity ceiling. A reasonable provisional regression gate is to flag error rate above 1% or a p95 increase exceeding both 20% and 50 ms against a matched stable baseline. These absolute/relative values are proposal thresholds, not an SLA, and need repeated runs on the same host before becoming merge-blocking.

## Misinterpretation hunt and AI-plan correction

An earlier generated JMX used `../data/users.csv` while the test was launched from the HW05 package root. JMeter resolved that path to the parent repository's six-column CSV instead of this package's seven-column CSV. The resulting raw logs showed a literal `${searchTerm}` in the Search URL and Checkout `400` responses because the CSV fields did not align. The PowerShell workflow succeeded with the package data, confirming the mismatch was in the plan configuration, not evidence of an SUT defect. The final JMX now reads `data/users.csv`, maps all seven columns, and uses per-thread CSV readers. The final JTL files then recorded zero failed samples. This is the main concrete AI-plan mistake found and corrected through human review.

## Supplementary k6 first-pass interpretation

## AI first-pass interpretation

Across the local EShop runs, k6 recorded 8 completed workflows / 40 requests in Load, 30 / 150 in Stress and 30 / 150 in Spike. Every defined request and business-shape check passed: 64/64, 240/240 and 240/240 respectively. The `http_req_failed.rate` values were 0 for all three runs. Aggregate `http_req_duration` p95 values were 9.884 ms, 5.889 ms and 5.589 ms. The full-run request rates were 0.556, 1.471 and 6.000 RPS. Since runs were against localhost and include ramp-up and think-time, those throughputs should not be treated as sustained capacity numbers. The lower average latency in the larger scenarios is likely a consequence of the short local run and workload timing; it is not evidence that higher load improves performance.

## k6 metric interpretation and corrections

The k6 rate metric can be misread if a reviewer looks at the `fails` count in the `http_req_failed` object without checking its `rate`. In the Stress summary, the relevant value for failed HTTP requests is `http_req_failed.values.rate = 0`; the workflow checks also report 240 passes and 0 failed checks. Do not describe the `fails: 150` field shown in this k6 version's exported Rate summary as 150 failed HTTP requests: the boolean metric records each successful request as a false value for “request failed,” so the rate is zero. Verify this against the raw CSV/JSON records and the `checks` counts.

Another likely error is calling the full-run rate (for example, Stress 1.471 RPS) a stable plateau rate. It is 150 requests divided by the entire 102-second run, including gradual ramp-up and the idle ramp-down period. It cannot establish the maximum stable RPS. The run's p95 values describe individual HTTP requests, not end-to-end workflow duration; the 1-second sleeps contribute to `iteration_duration`, not `http_req_duration`.

## Recommendations and feasibility

| Recommendation | Assessment | Reasoning / follow-up |
|---|---|---|
| Add an index | Feasible only after query-plan evidence | Inspect common filters and SQLite `EXPLAIN QUERY PLAN`; indexing an unfiltered all-products read may add write cost without benefit. |
| Add a connection pool | Weak fit for current SUT | The demo uses SQLite and a single database module/connection. Pool sizing is not a generic fix; measure connection contention and consider workload/driver limitations first. |
| Enable SQLite WAL | Feasible experiment, not an assured fix | WAL can improve reader/writer concurrency, but does not eliminate all locking or disk bottlenecks. Compare throughput, p95 and lock errors before/after on the target machine. |
| Fix checkout/cart consistency | Feasible code correction, separate from tuning | Source review indicates checkout trusts a client total and inserts the order without using the in-memory cart. Correctness should be repaired and regression-tested before performance optimization. |

## Endurance observation

The separate 10-minute read-only soak held 8 VUs for 600.217 seconds and completed 2,392 iterations / 4,784 GET requests. Overall throughput was 7.970 RPS, average request duration 3.068 ms, p95 8.998 ms, `http_req_failed.rate` 0 and check pass rate 1. This shows the selected read workload remained successful at this test level. It does not identify the hardware's maximum stable RPS: only one VU level was held, and backend CPU/peak memory were not captured.

## Limits of this analysis

These runs lack process-level CPU/RAM evidence and the soak did not step up through higher sustained loads. Treat 7.970 RPS as a demonstrated 8-VU stable floor, not a maximum threshold. Repeat on the declared host with resource capture before claiming a capacity limit.

