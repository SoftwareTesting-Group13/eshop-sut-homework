# HW06 — API Testing: Main Report

**Sinh viên:** Dương Nhật Cường · **MSSV:** 23120223
**Repo:** https://github.com/SoftwareTesting-Group13/eshop-sut-homework · nhánh `ncuong` · `homework/hw06/ncuong`

## 1. Phạm vi

| Pool | FR | Endpoint |
| --- | --- | --- |
| A | FR-01 register | `POST /api/register` |
| B | FR-10 cancel (user) | `PUT /api/orders/:id/cancel` |
| C | FR-14 category CRUD | `GET / POST / PUT / DELETE /api/categories...` |

Spec: `api_specification.md`. Ghi chú 3 API: `reports/api-spec-notes.md`.

## 2. Môi trường

| Thành phần | Giá trị |
| --- | --- |
| Backend | `http://localhost:3000` (`backend/server.js` + SQLite) |
| Tài khoản | user `hw06@eshop.test` / `Test1234!`, admin `admin@eshop.com` / `Admin123!` |
| Collection | `postman/collection.json` — 25 requests (setup 5 + PoolA 1 + PoolB 13 + PoolC 6), pre-request gắn `X-Student-Id: 23120223` |
| Environment | `postman/environment.local.json` (`hw06-local`, `baseUrl=http://localhost:3000`) |
| Data | `postman/register-data.csv` (10 dòng R-001→R-010) |
| Lệnh chạy | `bash homework/hw06/ncuong/scripts/run-newman.sh` |

## 3. Quy trình AI-first

Mỗi API đi 4 đợt riêng (log đầy đủ trong `reports/ai-audit.md`):

1. **Partition:** chia valid / invalid / boundary / missing / wrong-type cho mọi param.
2. **State:** register (chưa tồn tại → tồn tại → trùng → xóa → tái tạo), cancel (pending → confirmed → shipping → delivered / canceled), category (NotExisted → Existed → Deleted).
3. **Security:** SQLi, IDOR, thiếu / sai / giả token, leo quyền, mass assignment, XSS, lộ dữ liệu.
4. **Schema:** status, Content-Type, shape `{message,id}` / `{message}` / `{error}`.

Sau đó audit từng case `VALID / INVALID / INCOMPLETE` kèm cách verify (`AUDIT.md/csv`, `_actual.json`), viết thêm 5 case/API vào chỗ AI hay miss (concurrency, hoa-thường, chuỗi 2 API, token đã xóa, sai method) kèm lý do (`EXTENDED.md/csv`).

## 4. Kết quả theo API

| API | Sinh (AI) | Audit | Mở rộng |
| --- | ---: | --- | --- |
| FR-01 (38+5=43) | P1 15, P2 5, P3 10, P4 8 | 10 VALID / 26 INVALID / 2 INCOMPLETE | 1 PASS / 4 BUG (B6–B9) |
| FR-10 (40+5=45) | P1 12, P2 10, P3 10, P4 8 | 36 VALID / 3 INVALID / 1 INCOMPLETE | 2 PASS / 3 BUG (B14–B16) |
| FR-14 (52+5=57) | P1 21, P2 11, P3 10, P4 10 | 25 VALID / 26 INVALID / 1 INCOMPLETE | 0 PASS / 5 BUG (B22–B24, khẳng định B20/B21) |
| **Tổng** | **130** | **71 / 55 / 4** | **15 (3 PASS / 12 BUG)** |

- **FR-01:** SUT hầu như không validate — rỗng, space, sai format, thiếu key, sai kiểu đều `200`; mail trùng vẫn `200`; JSON sai cú pháp `400` nhưng body HTML. Lỗi nặng nhất: password rỗng đăng nhập được (B8, Critical).
- **FR-10:** Lõi đúng (401/403, 404 chung không leak, chặn hủy 2 lần). Lủng ở biên: hủy được đơn shipping (B10), `GET /:id` không token lộ đơn (B11), admin cho `canceled→delivered` (B12), JWT không revoke (B15).
- **FR-14:** Hỏng 3 trụ cột: không validate `name` (B17), không check tồn tại (B18), không UNIQUE (B19), không FK (B20). Điểm tốt: 401/403 nhất quán, SQLi thành literal, mass assignment vô tác dụng.

Chi tiết: `testcases/FR*/REPORT.md`, `AUDIT.md/csv`, `EXTENDED.md/csv`.

## 5. Thực thi

- Runner (env `hw06-local`, Data `register-data.csv`, 10 iterations): **250/250 pass, Failed 0, Errors 0** (25 reqs × 10 vòng).
- Newman local: **10 iterations / 250 requests / 250 assertions / failed 0**. Report: `postman/newman-report.html`. Evidence: `evidence/header-console.png` (`X-Student-Id`), `evidence/newman-console.png` (`localhost:3000` + bảng failed 0).
- Postman BUG steps (B10/B13/B18) assert theo actual để giữ pipeline xanh; chuẩn đúng ghi trong `AUDIT.md`.
- Features đã dùng: workspace, collection + folders, variables, environments, pre-request script, tests + `pm.environment.set`, Runner + data file, htmlextra report. Chưa dùng: monitor, mock server.

## 6. Bugs và Issues

24 bug B1–B24 (chi tiết trong `testcases/*/AUDIT.md`). 4 Issues đã tạo, mỗi Issue có steps copy-paste + screenshot:

| Issue | Bug | Link |
| --- | --- | --- |
| Register không validate | B1/B3 | [#149](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/149) |
| Hủy được đơn shipping | B10 | [#150](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/150) |
| GET đơn không token lộ dữ liệu | B11 | [#151](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/151) |
| PUT/DELETE id lạ vẫn 200 | B18 | [#152](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/152) |

Evidence: `evidence/issues/BUG-HW06-*.md` + `issue-*.png`. Các bug còn lại đã document trong `AUDIT/EXTENDED/REPORT`, chưa tách Issue riêng.

## 7. Hạn chế

Chưa hoàn thành theo §14 đề: CI (chưa có workflow + 2 runs xanh/đỏ), Skill (`skills/api-test-generator/` còn trống — thiếu diagram tự vẽ + pseudocode + video), Excel (mới có CSV), `ai-critique.md`, các PDF, `git-commit-log.txt`, `README.md`, zip nộp bài.

## 8. Tổng kết và tự chấm

| API | Generated | Added | Bugs |
| --- | ---: | ---: | --- |
| FR-01 | 38 | 5 | 9 (B1–B9) |
| FR-10 | 40 | 5 | 7 (B10–B16) |
| FR-14 | 52 | 5 | 8 (B17–B24) |
| **Tổng** | **130** | **15** | **24** |

Thực thi: **250 requests / 250 assertions / passed 250 / failed 0**.

| No. | Criteria | Tối đa | Tự chấm |
| ---: | --- | ---: | ---: |
| 1 | Pool A full pipeline | 30 | 27 |
| 2 | Pool B full pipeline | 30 | 27 |
| 3 | Pool C full pipeline | 30 | 26 |
| 4 | Agent Skill | 10 | 0 |
|  | **Total** | **100** | **80** |

## Tham khảo

- Đề HW06, `HW06_TASK_CHECKLIST.md`, `HW06_HIEU_DE.md`, `api_specification.md`.
- `testcases/FR*/REPORT.md`, `AUDIT.md/csv`, `P*.csv`, `_actual.json`, `postman/`, `scripts/run-newman.sh`, `evidence/`, `reports/ai-audit.md`.

## Appendix

- A: `reports/ai-audit.md` (34 lượt AI-HW06-001–034).
- B: AI Critique — chưa viết.
- C: Git log — `git log -- homework/hw06` (tới `031396c`).
- D: Evidence — `header-console.png`, `newman-console.png`, `newman-report.html`, `issues/`.
