---
name: hw05-performance
description: Build, run and review AI-assisted performance tests for the course EShop API using k6 or JMeter, with CSV-driven workflows, raw evidence, resource monitoring, and critical review of metrics.
---

# HW05 Performance Testing Skill

## Use this skill when

Preparing a course performance-testing assignment for EShop or a similar REST API, especially when the work requires load, stress, spike and endurance tests plus AI audit evidence.

## Workflow

1. Read the assignment and SUT API specification. Separate assignment requirements from implementation behavior.
2. Confirm the local SUT commit, base URL, seed data, available products, test-user credentials and group workflow ownership. Never use real personal accounts.
3. Design one end-to-end transaction covering auth-heavy, read-heavy and transactional endpoints. Use CSV inputs and unique disposable accounts where possible.
4. Create separate Load, Stress and Spike plans with explicit VUs, ramp-up, duration, think-time, assertions and different report views. Use the required student/scenario/date naming format. Keep one iteration per VU when the SUT lacks a safe cart reset.
5. Run a low-volume functional check first. Review response bodies and IDs as well as HTTP codes. Stop if authentication/data setup is invalid.
6. Run scenarios separately. Capture full raw output and generated report. Record the tool version, SUT commit, host, time, VUs, ramp, errors, p95 and throughput.
7. Monitor the backend process (CPU and memory) on the same machine while the test runs. Save authentic screenshots. Do not infer process metrics from the load tool's heap.
8. Run a 10-15 minute sustained profile at a documented load. Determine stable RPS and memory ceiling from the observed time series; label the chosen threshold and method.
9. Ask AI to analyze the raw logs. Compare every numeric statement to raw samples. Watch for confusion among per-request latency, iteration duration, p95, total RPS, steady-state RPS, failed-rate values, and error counts.
10. Evaluate optimization suggestions against actual source/configuration and query plans. Mark unsupported or speculative recommendations clearly.
11. Draft a CI proposal with targeted triggers, p95 comparison, error thresholds, runner controls, false-alarm handling and stored artifacts.
12. Keep the complete AI audit trail, student-authored critique, commit log, README/self-assessment, demo outline and submission checklist. Never fabricate a run, screenshot, hardware identity, log or video link.

## EShop-specific cautions

- Check the exact local SUT commit; public source and assignment prose may differ.
- The demo login handler and checkout/cart behavior require source review.
- Restarting the backend clears its in-memory cart state but does not remove saved orders in SQLite.
- Use only a disposable local database for reset steps.

