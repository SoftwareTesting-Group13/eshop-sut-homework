# HW05 — AI Performance Testing
**Sinh viên:** Dương Nhật Cường · **MSSV:** 23120223

- Repo: https://github.com/SoftwareTesting-Group13/eshop-sut-homework (nhánh `ncuong`, thư mục `homework/hw05/ncuong`)
- Demo video: <link YouTube unlisted — bổ sung sau khi quay>
- Skill demo video: <link YouTube unlisted — bổ sung sau khi quay>
- Main report: [reports/main-report.md](reports/main-report.md)
- AI Audit Report: [reports/ai-audit.md](reports/ai-audit.md)
- AI Critique: [reports/ai-critique.md](reports/ai-critique.md)
- Agent Skill: `skills/performance-test-writer/`

## Test summary

| Scenario | Threads | Ramp-up | Duration | Report view | Samples | RPS | p95 (ms) | Error % |
| --- | ---: | ---: | --- | --- | ---: | ---: | ---: | ---: |
| Load | 30 | 60s | 10′ | Summary Report | TBD | TBD | TBD | TBD |
| Stress | 10→150 | 300s | 15′ | Aggregate Report | TBD | TBD | TBD | TBD |
| Spike | 5→200 | 10s | 5′ | View Results Tree (errors only) | TBD | TBD | TBD | TBD |
| Soak | 25 | 60s | 10–15′ | (reuse Load plan) | TBD | TBD | TBD | TBD |

- Endpoint groups: auth-heavy (`POST /api/login`) → read-heavy (`GET /api/products`, `GET /api/products/:id`) → transactional (`POST /api/cart`, `POST /api/checkout`, `GET /api/orders/my-orders`).
- Endurance threshold: TBD (số liệu sau khi chạy soak).
- Bugs / performance issues: TBD (link GitHub Issues).
- Hardware: MacBook Pro (M1, 8 core, 16 GB), hostname `mbpm1.local` — chi tiết [evidence/hardware/spec-table.txt](evidence/hardware/spec-table.txt).

## Cấu trúc

- `plans/` — `23120223_{Load,Stress,Spike}_20261201.jmx` (sinh từ `scripts/make-plans.py`, cùng 1 workflow)
- `data/` — `users.csv` (60 account), `products.csv`, `checkout.csv`
- `scripts/` — `make-plans.py`, `seed-users.sh`, `reset-db.sh`, `jtl-stats.sh`, `teardown.sh`
- `results/` — `.jtl` + `html/` cho từng scenario
- `evidence/` — `hardware/`, `resources/`, `runs/`, `reset-lockout.md`
- `skills/performance-test-writer/` — Agent Skill + video demo
- `reports/` — main report, AI audit, AI critique (+ PDF khi xuất)

## Gỡ tool sau khi xong (không đụng tới bài làm)

```bash
bash homework/hw05/ncuong/scripts/teardown.sh --uninstall-tools
```

## Bảng tự đánh giá

| No. | Criteria | Điểm tối đa | Điểm tự đánh giá |
| ---: | --- | ---: | ---: |
| 1 | Task 1 — Load testing | 30 | TBD |
| 2 | Task 1 — Stress testing | 20 | TBD |
| 3 | Task 1 — Spike testing | 20 | TBD |
| 4 | Task 2 — AI analysis + misinterpretation hunt | 10 | TBD |
| 5 | Task 3 — Continuous Performance Testing proposal (G9.6) | 10 | TBD |
| 6 | Agent Skills | 10 | TBD |
| **Tổng** | | **100** | **TBD** |
