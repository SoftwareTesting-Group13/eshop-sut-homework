# Báo cáo Chính — HW06: Kiểm thử API có Hỗ trợ AI (EShop SUT)

- **Môn học:** Kiểm thử Phần mềm (Software Testing) — **Bài tập:** `HW06-AI: API Testing`
- **Sinh viên thực hiện:** Nguyễn Gia Huy — **MSSV:** `23120273`
- **Hệ thống kiểm thử (SUT):** EShop Backend API (`Node.js + Express 5 + SQLite`, `http://localhost:3000`)
- **Public GitHub Repository:** https://github.com/SoftwareTesting-Group13/eshop-sut-homework
- **Công cụ sử dụng:** Antigravity IDE (`Gemini 4 Neon`), Postman, Newman `6.2.1` + `newman-reporter-htmlextra`, GitHub Actions, Python `openpyxl`
- **Khai báo sử dụng AI:** *I use AI tools for the following tasks,* (chi tiết toàn bộ 19 lượt tương tác đính kèm tại phụ lục bắt buộc `docs/AI_Audit_Report_HW06.md` / `AI_Audit_Report_HW06.pdf`).

---

## 1. Lựa chọn 3 APIs (Mỗi Pool 1 API) & Quy trình 5 Bước

Tuân thủ nguyên tắc **AI-First có kiểm soát & Human Review**, quy trình kiểm thử cho mỗi API đều đi qua đầy đủ 5 bước tách bạch: **(1) Generate with AI (hộp đen thuần đặc tả, chưa đọc code)** → **(2) Audit (Human Review đối chiếu mã nguồn)** → **(3) Extend (Sinh viên mở rộng ≥ 5 cases AI bỏ sót)** → **(4) Execute (Postman + Newman gắn `X-Student-Id: 23120273`)** → **(5) Report Bugs (Markdown + GitHub Issues)**.

| STT | Pool | Tính năng SRS | API / Endpoints mục tiêu | Bộ test AI | Mở rộng Human | Tổng thực thi |
| :-: | :---: | :--- | :--- | :---: | :---: | :---: |
| **1** | **Pool A** | `FR-02` | `POST /api/login` *(Account Lockout, JWT, liên đới `FR-03`, `SEC-01`–`SEC-05`)* | 40 | 6 (`TC41`–`TC46`) | **46** |
| **2** | **Pool B** | `FR-08` | `POST /api/checkout` *(Giỏ hàng `FR-07`, Máy trạng thái `FR-10`, IDOR `FR-11`, RBAC `FR-12`)* | 40 | 6 (`TC41`–`TC46`) | **46** |
| **3** | **Pool C** | `FR-15` | `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` *(liên đới `FR-05`, `FR-06`, `FR-12`)* | 40 | 6 (`TC41`–`TC46`) | **46** |
| | | **Tổng cộng** | **3 APIs (Pool A, B, C)** | **120** | **18** | **138** |

---

## 2. Kết quả Kiểm toán Bản nháp AI (Human Audit Summary)

Toàn bộ **120 test cases** do AI sinh ở pha hộp đen được rà soát thủ công từng dòng đối chiếu với SRS gốc (`85af3ba:README.md`), `api_specification.md`, `backend/server.js` và `backend/database.js` (chi tiết tại `api_testing/testcases/FR02_login_audited.md`, `FR08_checkout_audited.md`, `FR15_products_audited.md`):

| API | AI Generated | `VALID` | `INVALID (Fixed)` | `INCOMPLETE (Fixed)` | Tỷ lệ cần sửa (`INVALID + INCOMPLETE`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **API 1 — `FR-02` Login** | 40 | 11 (27.5%) | 5 (12.5%) | 24 (60.0%) | **72.5%** |
| **API 2 — `FR-08` Checkout** | 40 | 10 (25.0%) | 4 (10.0%) | 26 (65.0%) | **75.0%** |
| **API 3 — `FR-15` Products CRUD** | 40 | 7 (17.5%) | 5 (12.5%) | 28 (70.0%) | **82.5%** |
| **Tổng cộng (120 AI TCs)** | **120** | **28 (23.3%)** | **14 (11.7%)** | **78 (65.0%)** | **76.7%** |

**Các lỗi điển hình phát hiện qua Human Review:**
1. **AI suy diễn sai đặc tả (`INVALID` — 14 cases):** Giả định tự chuẩn hóa email hoa/thường (`FR02-TC03`), giả định `bcrypt` (`FR02-TC12`), trộn 2 nhánh kết quả trái chiều `200` vs `400` vào chung 1 case (`FR08-TC25`, `FR15-TC26`), chọn chuyển trạng thái `pending → delivered` ở `FR08-TC36` làm **che khuất lỗ hổng RBAC `SEC-03`** (vì bị chặn bởi state machine trước khi chạm kiểm tra quyền), hoặc đặt request chính `GET /api/products/999999` lạc phạm vi `FR-15` (`FR15-TC20`).
2. **Thiếu tính nguyên tử & cô lập dữ liệu (`INCOMPLETE` — 78 cases):** Mã HTTP nước đôi (`400/401`, `200/201`, `403/404`), gộp nhiều request/payload vào 1 dòng, dùng placeholder văn bản, không tự đăng ký tài khoản cô lập (`POST /api/register`) gây nguy cơ khóa dây chuyền tài khoản seed `test@eshop.com`, hoặc sửa/xóa trực tiếp 5 sản phẩm seed (`id = 1..5`).
3. **Nguyên tắc vàng:** Toàn bộ 92 ca `INVALID`/`INCOMPLETE` được chuẩn hóa về dạng **đơn trị**, **tự lập (`self-contained`)**, tự dọn rác sau test, và **tuyệt đối không hạ chuẩn kỳ vọng để che giấu lỗi thật của SUT**.

---

## 3. Phân tích 18 Test Cases Mở rộng do Sinh viên Thiết kế (Gap Analysis)

Sinh viên bổ sung **6 test cases/API (`18` cases tổng)** phủ sâu các lỗ hổng bảo mật, tranh chấp đồng thời, máy trạng thái và lỗi ẩn trong mã nguồn mà AI bỏ sót hoàn toàn (chi tiết tại `*_extended.md`):

| Nhóm nguyên nhân AI bỏ sót | Các Test Cases mở rộng tiêu biểu | Phát hiện thực tế trên SUT |
| :--- | :--- | :--- |
| **1. Prompt Quality** | `FR02-TC41`, `FR02-TC43`, `FR02-TC46`, `FR08-TC42`, `FR08-TC43`, `FR08-TC46`, `FR15-TC43`, `FR15-TC44`, `FR15-TC46` | Phát hiện **khách ẩn danh đọc `GET /api/orders/:id`** (`BUG-08`), **user thường đọc `GET /api/admin/orders`** (`BUG-09`), **SQLi thật tại `GET /api/products?search=` rò rỉ `5/5` SP** (`BUG-13`), Stored XSS `javascript:` (`FR15-TC43`) và Object/Array Injection (`FR08-TC46`, `FR15-TC46`). |
| **2. Model Limitations** | `FR02-TC43`, `FR02-TC44`, `FR02-TC45`, `FR08-TC41`, `FR08-TC44`, `FR08-TC45`, `FR15-TC41`, `FR15-TC42`, `FR15-TC45` | Phát hiện **reset password không gỡ khóa** (`BUG-03`), **TOCTOU Race Condition `5/5` request trả `401`** (`BUG-04`), **JWT cũ không thu hồi khi khóa** (`BUG-05`), **cửa hậu `canceled → delivered`** (`BUG-10`), **Duplicate Checkout Race Condition `[200, 200]`** (`BUG-07`), và biên `price = 0` trên `PUT` (`FR15-TC45`). |
| **3. API / Implementation Characteristics** | `FR02-TC42`, `FR02-TC44`, `FR02-TC45`, `FR08-TC41`, `FR08-TC45`, `FR15-TC41`, `FR15-TC42`, `FR15-TC44` | Phát hiện **lỗi ẩn `server.js:162` ép `price` thành `string` trên ID chẵn** (`BUG-15`, đối chứng với `FR15-TC17` trúng ID lẻ nên pass giả!) và **lỗi Remote Unauthenticated DoS/Crash `null.toString()` làm chết hẳn tiến trình `node server.js` (`ECONNRESET`, `exit code 1`)** (`BUG-12`). |

> **Hiệu quả phát hiện lỗi vượt trội:** Trong **18** test cases mở rộng do sinh viên thiết kế, có tới **16/18 cases (`88.9%`) phát hiện lỗi thật của SUT**, gồm **6 Bug gốc độc quyền mà 120 test cases của AI hoàn toàn bỏ lọt** (`BUG-03`, `BUG-04`, `BUG-05`, `BUG-12`, `BUG-13`, `BUG-15`).

---

## 4. Kết quả Thực thi Postman & Newman (138 Test Cases)

### 4.1. Bảng Tổng hợp Kết quả Chạy Full Collection (`HW06_Full_138TCs_newman_report.html`)

| Thư mục / API | Số lượng TCs | Pass | Fail | Pass Rate (%) | Báo cáo Newman HTML / JSON |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `01 - FR-02 Login (POST /api/login)` | **46** | **21** | **25** | 45.7% | `api_testing/reports/FR02_newman_report.html` |
| `02 - FR-08 Checkout (POST /api/checkout)` | **46** | **19** | **27** | 41.3% | `api_testing/reports/FR08_newman_report.html` |
| `03 - FR-15 Products (POST/PUT/DELETE)` | **46** | **10** | **36** | 21.7% | `api_testing/reports/FR15_newman_report.html` |
| **Tổng hợp (`Full 138 TCs`)** | **138** | **50** | **88** | **36.2%** | `api_testing/reports/HW06_Full_138TCs_newman_report.html` |

- **Chỉ số Newman CLI (`HW06_Full_138TCs`):** `1` Iteration (`0` failed), `138` Items, `454` HTTP requests (`453` hoàn tất + `1` `read ECONNRESET` ở item cuối `FR15-TC42` khi chứng minh lỗi crash server), `253` Pre-request Scripts (`0` failed), `138` Test Scripts (`0` failed), **`0` lỗi JS runtime**, **`256` Assertions (`123 Passed` / `133 Failed`)**, tổng thời gian `59.68s` (gồm bước chờ 32s của `FR02-TC27`).
- **Tệp Excel tổng hợp chuẩn mẫu bộ môn:** `api_testing/23120273_HW06_Test_Cases.xlsx` (3 sheets: `Function list`, `Test cases` 138 dòng có màu Pass/Fail và `Actual Result` trích trực tiếp từ Newman JSON, `Test Summary` công thức động `COUNTIF`/`COUNTIFS`/`SUM` với `0` lỗi công thức).

### 4.2. Danh sách 8 Tính năng Postman & Newman đã Sử dụng (Mục 6 & Mục 14)
1. **Collections & Folder Organization:** Tổ chức rõ 3 thư mục độc lập (`01 - FR-02`, `02 - FR-08`, `03 - FR-15` — tổng 138 requests) kèm CI Gate Collection (`18/19` requests) và Data-Driven Collection riêng.
2. **Environments & Environment Variables:** Sử dụng `EShop_Local.postman_environment.json` quản lý `baseUrl`, `StudentID`, `userEmail`, `userPassword`, `adminEmail`, `adminPassword`.
3. **Collection Variables & Dynamic Runtime Variables:** Tự sinh `run_id`, lưu token cô lập (`tcXX_token`), `orderId`, `productId`, danh sách ID tạm để dọn rác tự động (`cleanupProductList`).
4. **Collection-level Pre-request Script (`X-Student-Id` Injection):** Tự động chèn header `X-Student-Id: 23120273` vào mọi request và ghi log `[HW06-Student-Header]` ra Postman Console.
5. **Request-level Pre-request Scripts & `pm.sendRequest` Orchestration:** Tự đăng ký user cô lập, nạp giỏ hàng, bắn 5 request song song kiểm thử TOCTOU (`FR02-TC44`), bắn 2 checkout song song kiểm thử Race Condition (`FR08-TC45`), và tạo cặp ID chẵn/lẻ (`FR15-TC41`, `FR15-TC42`).
6. **Test Scripts & Chai BDD Assertions (`pm.test`, `pm.expect`):** Kiểm tra mã HTTP, schema JSON, giải mã JWT claims (`alg`, `exp`, `role`), hậu kiểm trạng thái DB qua `pm.sendRequest`, và tự động xóa sản phẩm tạm (`id > 5`).
7. **Data-Driven Testing (Collection Runner + CSV File):** Bộ `api_testing/postman/fr15_price_bva_data.csv` (8 dòng BVA `price = 1, 100000, 999999999999999, 0, -1, "abc", null`, `category_id = 99999`) chạy qua Postman Collection Runner & Newman `-d`.
8. **Newman CLI + `newman-reporter-htmlextra` & JSON Reporter + CI/CD Integration:** Xuất báo cáo HTML trực quan, raw JSON để sinh Excel tự động, và tích hợp vào GitHub Actions.

### 4.3. Bằng chứng Thực thi Thực tế (Anti-AI-Cheat — Mục 11)

*Bằng chứng 1 — Postman Console hiển thị Pre-request Script gắn header `X-Student-Id: 23120273`:*

![Postman Console X-Student-Id Header Evidence](hw06_screenshots/postman_console_x_student_id.png)

*Bằng chứng 2 — Newman CLI chạy thật trên `http://localhost:3000`:*

![Newman CLI Execution Output on localhost:3000](hw06_screenshots/newman_run_output.png)

*Bằng chứng 3 — Data-Driven Testing trên Postman Collection Runner với `fr15_price_bva_data.csv`:*

![Postman Collection Runner Data-Driven BVA Evidence](hw06_screenshots/postman_data_driven_runner.png)

---

## 5. Tóm tắt Báo cáo Lỗi (17 Bug Gốc — GitHub Issues `#158` – `#174`)

Toàn bộ **88 ca FAIL thực tế** được gom nhóm cô đọng thành **17 Bug gốc không trùng lặp** (**7 Critical**, **8 High**, **2 Medium**), trong đó **6 Bug độc quyền** và **7 Bug mở rộng** do `Human-Extended` phát hiện. Toàn bộ 17 Bug đã được mở công khai trên [GitHub Issues (`#158` – `#174`)](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues?q=is%3Aissue+23120273) và trình bày đầy đủ tại `docs/Bug_Report_HW06.md` / `Bug_Report_HW06.pdf`:

- **Nhóm Critical (`7` Bugs):** `BUG-01` (`#158` — lộ plaintext password & JWT thiếu `exp`), `BUG-07` (`#164` — Price Tampering `total_amount=1` & Duplicate Checkout Race Condition), `BUG-08` (`#165` — Guest Access & IDOR `GET /api/orders/:id`), `BUG-09` (`#166` — Thiếu Admin RBAC trên `/api/admin/*`), `BUG-12` (`#169` — **Remote Unauthenticated DoS/Crash `null.toString()` làm chết `node server.js`**), `BUG-13` (`#170` — **SQL Injection thật tại `GET /api/products?search=` lộ `5/5` sản phẩm**), `BUG-14` (`#171` — Bỏ trống hoàn toàn Auth & RBAC trên `POST/PUT/DELETE /api/products`).
- **Nhóm High (`8` Bugs):** `BUG-02` (`#159` — lockout `+2` & `180s`), `BUG-03` (`#160` — reset password không gỡ khóa), `BUG-04` (`#161` — TOCTOU Race Condition `5/5` trả `401`), `BUG-05` (`#162` — JWT cũ không thu hồi khi khóa), `BUG-10` (`#167` — cửa hậu `canceled → delivered` & hủy đơn đang `shipping`), `BUG-15` (`#172` — ép `price` thành `string` trên ID chẵn), `BUG-16` (`#173` — thiếu validation, Partial `PUT` ghi `NULL`, fake `200 OK`, Stored XSS `/api/products`), `BUG-17` (`#174` — Express 5 crash `500` khi thiếu `Content-Type` & lộ stack trace Malformed JSON).
- **Nhóm Medium (`2` Bugs):** `BUG-06` (`#163` — thiếu validation `POST /api/login`), `BUG-11` (`#168` — thiếu validation & Stored XSS `POST /api/checkout`).

![Danh sách 17 GitHub Issues HW06 của MSSV 23120273](hw06_screenshots/github_issues_hw06.png)

---

## 6. Tóm tắt Tích hợp CI/CD (GitHub Actions + Newman)

Chi tiết đầy đủ nằm tại `docs/CICD_Report_HW06.md` / `CICD_Report_HW06.pdf` và workflow `.github/workflows/api-tests.yml`:
- **Sample Commit 1 (All-Passing ✅):** Commit [`1050eba`](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/commit/1050eba) → [Run #48066215571](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48066215571) (`Success`, `27s`, **18/18 TCs PASS**, artifact `ci-newman-report-23120273`).
- **Sample Commit 2 (1 Failing Test Case ❌):** Commit [`748c7ac`](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/commit/748c7ac) → [Run #48066220687](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48066220687) (`Failure`, `exit code 1` do bắt trúng lỗi `SEC-03` RBAC tại **`FR02-TC37`**, artifact `ci-newman-report-23120273` vẫn được tải lên thành công).

---

## 7. AI Critique, AI Audit Report & Phạm vi Agent Skills
- **AI Critique (271 từ — Mục 10):** Đính kèm tại `docs/AI_Critique_HW06.md` và `docs/AI_Critique_HW06.pdf`.
- **AI Audit Report (19 lượt tương tác — Mục 9):** Đính kèm tại `docs/AI_Audit_Report_HW06.md` và `docs/AI_Audit_Report_HW06.pdf`.
- **Agent Skills (Mục 7 & Mục 15 — 10 điểm):** Sinh viên không triển khai phần Agent Skills (tự chấm **`0 / 10`** trong bảng tự đánh giá, tổng điểm tự chấm **`090 / 100`** khớp tên gói nộp `23120273_HW06_AI_API_090.zip`).
