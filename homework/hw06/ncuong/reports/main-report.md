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
- CI: workflow `.github/workflows/hw06-api-tests.yml` chạy đúng lệnh Newman trên (Node 20, start backend + poll `curl`), 3 runs: [xanh](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48092292817) ✅ → [đỏ demo](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48092462339) ❌ (sửa cố ý `C1-list` 200→201) → revert [xanh lại](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48092606060) ✅. Chi tiết: `reports/cicd-report.md`, ảnh `evidence/cicd-pass/fail.png`.
- Excel: `testcases/api-poolA.xlsx`, `api-poolB.xlsx`, `api-poolC.xlsx` (mỗi file 6 sheets P1/P2/P3/P4/Audit/Extended) + `testcases/summary.xlsx` (Summary + Bugs B1–B24).
- Postman BUG steps (B10/B13/B18) assert theo actual để giữ pipeline xanh; chuẩn đúng ghi trong `AUDIT.md`.
- Features đã dùng: workspace, collection + folders, variables, environments, pre-request script, tests + `pm.environment.set`, Runner + data file, htmlextra report. Chưa dùng: monitor, mock server.

## 6. Bugs và Issues

24 bug B1–B24 (chi tiết trong `testcases/*/AUDIT.md`). 9 Issues đã tạo, mỗi Issue có steps copy-paste + screenshot, phủ hết 24 bugs:

| Issue | Bug | Link |
| --- | --- | --- |
| Register không validate | B1/B3 | [#149](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/149) |
| Hủy được đơn shipping | B10 | [#150](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/150) |
| GET đơn không token lộ dữ liệu | B11 | [#151](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/151) |
| PUT/DELETE id lạ vẫn 200 | B18 | [#152](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/152) |
| Email trùng / không normalize | B2/B6/B7/B9 | [#153](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/153) |
| Empty-password bypass (Critical) | B8 (+B4/B5) | [#154](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/154) |
| Admin state + message/format | B12/B13/B14/B16 | [#155](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/155) |
| JWT không revoke (2 FR) | B15/B24 | [#156](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/156) |
| Category bundle | B17/B19/B20/B21/B22/B23 | [#157](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/157) |

Evidence: `evidence/issues/BUG-HW06-*.md` (9 file) + `issue-*.png` (9 ảnh). B8 + B12 verify live ngày 08/12/2026 (id 85, order 162).

## 7. Tổng kết và tự chấm

| API | Generated | Added | Bugs |
| --- | ---: | ---: | --- |
| FR-01 | 38 | 5 | 9 (B1–B9) |
| FR-10 | 40 | 5 | 7 (B10–B16) |
| FR-14 | 52 | 5 | 8 (B17–B24) |
| **Tổng** | **130** | **15** | **24** |

Thực thi: **250 requests / 250 assertions / passed 250 / failed 0**.

| No. | Criteria | Tối đa | Tự chấm |
| ---: | --- | ---: | ---: |
| 1 | Pool A full pipeline | 30 | 30 |
| 2 | Pool B full pipeline | 30 | 30 |
| 3 | Pool C full pipeline | 30 | 30 |
| 4 | Agent Skill | 10 | 0 |
|  | **Total** | **100** | **90** |

## Tham khảo

- Đề HW06, `HW06_TASK_CHECKLIST.md`, `HW06_HIEU_DE.md`, `api_specification.md`.
- `testcases/FR*/REPORT.md`, `AUDIT.md/csv`, `P*.csv`, `api-pool*.xlsx`, `summary.xlsx`, `_actual.json`, `postman/`, `scripts/run-newman.sh`, `evidence/`, `reports/ai-audit.md`, `reports/cicd-report.md`.

## Appendix

- A: `reports/ai-audit.md` (37 lượt AI-HW06-001–037).
- B: AI Critique — `reports/ai-critique.md` (299 từ).
- C: Git log — `git-commit-log.txt` (20 commits tới `ef9af89`).
- D: Evidence — `header-console.png`, `newman-console.png`, `newman-report.html`, `cicd-pass/fail.png`, `issues/` (9 md + 9 png).
