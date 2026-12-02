# HW05 — AI Performance Testing
**Sinh viên:** Dương Nhật Cường · **MSSV:** 23120223

- Repo: https://github.com/SoftwareTesting-Group13/eshop-sut-homework (nhánh `ncuong`, thư mục `homework/hw05/ncuong`)
- Demo video: https://youtu.be/k39WUK6m4s4
- Main report: [reports/main-report.md](reports/main-report.md)
- AI Audit Report: [reports/ai-audit.md](reports/ai-audit.md)
- AI Critique: [reports/ai-critique.md](reports/ai-critique.md)
- Agent Skill: `skills/performance-test-writer/`

## Test summary
| Scenario | Threads | Ramp-up | Duration | Report view | Samples | RPS | p95 tệ nhất (ms) | Error % |
| --- | ---: | ---: | --- | --- | ---: | ---: | ---: | ---: |
| Load | 30 | 60s | 10′ | Summary Report | 6806 | 11.39 | 8 | 0.00 |
| Stress | 10→150 | 300s | 15′ | Aggregate Report | 56049 | 62.44 | 7 | 0.00 |
| Spike | 5→200 | 10s | 5′ | View Results Tree (errors only) | 46985 | 157.30 | 7 | 0.00 |
| Soak | 100 | 60s | 12′ | (reuse Load plan) | 27426 | 38.21 | 7 | 0.00 |

- Endpoint groups: auth-heavy (`POST /api/login`) → read-heavy (`GET /api/products`, `GET /api/products/:id`) → transactional (`POST /api/cart`, `POST /api/checkout`, `GET /api/orders/my-orders`).
- Endurance threshold: sustained ổn định ≥38 RPS/12′ (62 RPS/15′ ở Stress), p95 ≤ 7ms, error 0%; đỉnh quan sát 157 RPS; breaking point không chạm tới trong 200 VU; RSS mọi run < 150MB.
- Bugs / performance issues: không phát hiện bug mới (0 Issue mới). Sự cố Load lần 1 là lỗi fixture của test (restart mất seed), không phải bug SUT — `.jtl` giữ tại `evidence/runs/load-invalid-fixture/` làm bằng chứng phương pháp.
- Hardware: MacBook Pro (M1, 8 core, 16 GB), hostname `mbpm1.local` — chi tiết [evidence/hardware/spec-table.txt](evidence/hardware/spec-table.txt).

## Cấu trúc

- `plans/` — `23120223_{Load,Stress,Spike}_20261201.jmx` (sinh từ `scripts/make-plans.py`, cùng 1 workflow)
- `data/` — `users.csv` (200 account), `products.csv`, `checkout.csv`
- `scripts/` — `make-plans.py`, `seed-users.sh`, `preflight.sh`, `reset-db.sh`, `jtl-stats.sh`, `sample-backend.sh`, `teardown.sh`
- `results/` — `.jtl` + `html/` + `backend-resources.csv` cho từng scenario (load/stress/spike/soak)
- `evidence/` — `hardware/`, `runs/` (kèm run invalid lần 1), `reset-lockout.md`
- `skills/performance-test-writer/` — Agent Skill (core tổng quát + `examples/eshop-hw05.md` + `references/workflow.md`)
- `reports/` — main report, task2/task3, AI audit, AI critique (+ PDF khi xuất)

## Bảng tự đánh giá

| No. | Criteria | Điểm tối đa | Điểm tự đánh giá |
| ---: | --- | ---: | ---: |
| 1 | Task 1 — Load testing | 30 | 30 |
| 2 | Task 1 — Stress testing | 20 | 20 |
| 3 | Task 1 — Spike testing | 20 | 20 |
| 4 | Task 2 — AI analysis + misinterpretation hunt | 10 | 10 |
| 5 | Task 3 — Continuous Performance Testing proposal (G9.6) | 10 | 10 |
| 6 | Agent Skills | 10 | 5 |
| **Tổng** | | **100** | **95** |
