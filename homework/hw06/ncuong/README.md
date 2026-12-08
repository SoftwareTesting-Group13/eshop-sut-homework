# HW06 — API Testing (FR-01 + FR-10 + FR-14)
**Sinh viên:** Dương Nhật Cường · **MSSV:** 23120223

- Thư mục: `homework/hw06/ncuong`
- Đề gốc: [docs/2026.HW06.API Testing_En.md](../docs/2026.HW06.API%20Testing_En.md)
- Hiểu đề: [docs/HW06_HIEU_DE.md](../docs/HW06_HIEU_DE.md) · Checklist: [docs/HW06_TASK_CHECKLIST.md](../docs/HW06_TASK_CHECKLIST.md)

## Phạm vi 3 API

| Pool | FR | Endpoint chính | Folder Postman |
| --- | --- | --- | --- |
| A | FR-01 register | `POST /api/register` | PoolA-FR01-register |
| B | FR-10 cancel (user) | `PUT /api/orders/:id/cancel` | PoolB-FR10-cancel |
| C | FR-14 category CRUD | `GET/POST/PUT/DELETE /api/categories...` | PoolC-FR14-category |

Setup dùng: `POST /api/login` (lấy token), `POST /api/checkout` (tạo order để hủy).

## Test summary

| API | Generated (AI) | Added (tự viết) | Executed | Passed | Failed | Bugs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| FR-01 register | 38 | 5 | 60 (50 setup + 10 PoolA) | 60 | 0 | 9 (B1–B9) |
| FR-10 cancel | 40 | 5 | 130 | 130 | 0 | 7 (B10–B16) |
| FR-14 category | 52 | 5 | 60 | 60 | 0 | 8 (B17–B24) |
| **Tổng** | **130** | **15** | **250 requests / 250 assertions** | **250** | **0** | **24** |

Runner + Newman: 250/250 pass (25 reqs × 10 data iterations). Issues: #149–#157 (9 issues, phủ 24 bugs).

## Bảng tự đánh giá

| No. | Criteria | Điểm tối đa | Tự chấm |
| ---: | --- | ---: | ---: |
| 1 | API Pool A full pipeline | 30 | 30 |
| 2 | API Pool B full pipeline | 30 | 30 |
| 3 | API Pool C full pipeline | 30 | 30 |
| 4 | Agent Skill (test generator) | 10 | 0 |
|  | **Total** | **100** | **90** |

## Cấu trúc

- `postman/` — collection, environment, CSV data, newman HTML
- `testcases/` — Excel/CSV audit + summary
- `scripts/` — seed, run-newman
- `evidence/` — header-console, newman-console, CI, issues
- `skills/api-test-generator/` — diagram + pseudocode + demo
- `reports/` — main-report, ai-audit, ai-critique, cicd-report
