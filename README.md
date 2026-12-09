# HW06 — API Testing (EShop SUT)

- **Sinh viên thực hiện:** Nguyễn Gia Huy
- **MSSV:** `23120273`
- **Hệ thống kiểm thử (SUT):** EShop Backend (`Node.js + Express 5 + SQLite`, `http://localhost:3000`) — dựa trên https://github.com/ttbhanh/eshop-sut
- **Public GitHub Repository:** https://github.com/SoftwareTesting-Group13/eshop-sut-homework
- **Công cụ sử dụng:** Postman, Newman `6.2.1` + `newman-reporter-htmlextra`, GitHub Actions, Python `openpyxl`, Antigravity IDE (`Gemini 4 Neon`)
- **Tên tệp nộp bài:** `23120273_HW06_AI_API_090.zip`

---

## 1. Bảng Tự Đánh Giá (Self-Assessment Table — Mục 15)

| No. | Criteria | Grade | Self-Assessed Grade | Ghi chú tự đánh giá |
| :-: | :--- | :-: | :-: | :--- |
| **1** | API 1 — full pipeline (generate + audit + extend + execute + bugs) | 30 | **30** | `FR-02 (POST /api/login)` (Pool A): 40 AI TCs audited (`11 VALID`, `5 INVALID`, `24 INCOMPLETE`) + 6 Human-Extended (`TC41`–`TC46`), chạy Newman (`21 PASS / 25 FAIL`), báo cáo 6 Bug gốc (`#158`–`#163`, `#166`, `#174`). |
| **2** | API 2 — full pipeline (same criteria) | 30 | **30** | `FR-08 (POST /api/checkout)` (Pool B): 40 AI TCs audited (`10 VALID`, `4 INVALID`, `26 INCOMPLETE`) + 6 Human-Extended (`TC41`–`TC46`), chạy Newman (`19 PASS / 27 FAIL`), báo cáo 5 Bug gốc (`#164`–`#168`, `#174`). |
| **3** | API 3 — full pipeline (same criteria) | 30 | **30** | `FR-15 (POST/PUT/DELETE /api/products)` (Pool C): 40 AI TCs audited (`7 VALID`, `5 INVALID`, `28 INCOMPLETE`) + 6 Human-Extended (`TC41`–`TC46`) + Data-Driven CSV, chạy Newman (`10 PASS / 36 FAIL`), báo cáo 5 Bug gốc gồm Critical DoS Crash & SQLi (`#169`–`#173`, `#174`) + CI/CD GitHub Actions (2 sample commits: `1050eba` ✅, `748c7ac` ❌). |
| **4** | Agent Skills (AI-driven test generator) | 10 | **0** | Sinh viên không thực hiện phần Agent Skills. |
| | **Total** | **100** | **090** | Khớp chính xác tên file nộp bài **`23120273_HW06_AI_API_090.zip`** |

---

## 2. Báo cáo Tóm tắt Kiểm thử (Test Summary Report — Mục 14)

### 2.1. Chỉ số Tổng hợp Bắt buộc

| Chỉ số (`Metric`) | API 1: `FR-02` Login | API 2: `FR-08` Checkout | API 3: `FR-15` Products CRUD | **Tổng cộng (All 3 APIs)** |
| :--- | :---: | :---: | :---: | :---: |
| **Số lượng APIs (`Number of APIs`)** | 1 (Pool A) | 1 (Pool B) | 1 (Pool C) | **3 APIs** |
| **Test Cases do AI sinh (`Generated`)** | 40 | 40 | 40 | **120** |
| — Trong đó: `VALID` / `INVALID (Fixed)` / `INCOMPLETE (Fixed)` | `11 / 5 / 24` | `10 / 4 / 26` | `7 / 5 / 28` | **`28 / 14 / 78`** |
| **Test Cases sinh viên mở rộng (`Added`)** | 6 | 6 | 6 | **18** |
| **Tổng Test Cases thực thi (`Executed`)** | **46** | **46** | **46** | **138** |
| **Số ca Đạt (`Passed`)** | **21** | **19** | **10** | **50** (`36.2%`) |
| **Số ca Thất bại (`Failed`)** | **25** | **27** | **36** | **88** (`63.8%`) |
| **Số lượng Bug gốc báo cáo (`Number of Bugs`)** | 6 *(+2 dùng chung)* | 5 *(+1 dùng chung)* | 5 *(+1 dùng chung)* | **17 Bug gốc** (`#158`–`#174`: 7 Critical, 8 High, 2 Medium) |

### 2.2. Bằng chứng CI/CD GitHub Actions (2 Sample Commits)
- **Workflow:** [.github/workflows/api-tests.yml](.github/workflows/api-tests.yml)
- **Sample Commit 1 (All-Passing — `18/18 PASS` ✅):** Commit [`1050eba`](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/commit/1050eba) | [GitHub Actions Run #48066215571](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48066215571) (`Success`, `27s`, artifact `ci-newman-report-23120273`)
- **Sample Commit 2 (Exactly 1 Fail — `18 PASS / 1 FAIL` ❌):** Commit [`748c7ac`](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/commit/748c7ac) | [GitHub Actions Run #48066220687](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48066220687) (`Failure`, `exit code 1` tại `FR02-TC37` `[SEC-03]` RBAC, artifact `ci-newman-report-23120273`)

### 2.3. Các Tính năng Postman & Newman đã Sử dụng
1. Collections & Folder Hierarchy (`138` TCs chia 3 thư mục độc lập + CI Gate Collection + Data-Driven Collection)
2. Environments & Environment Variables (`EShop_Local.postman_environment.json`)
3. Collection Variables & Runtime Isolation (`run_id`, token riêng, ID tạm)
4. Collection-level Pre-request Script (`X-Student-Id: 23120273` + Console log `[HW06-Student-Header]`)
5. Request-level Pre-request Scripts & Async `pm.sendRequest` Orchestration (tạo user/giỏ/SP tạm, TOCTOU & Race Condition song song)
6. Test Scripts & Chai BDD Assertions (`pm.test`, `pm.expect`, giải mã JWT, hậu kiểm DB & tự động dọn rác)
7. Data-Driven Testing qua Postman Collection Runner & CSV (`api_testing/postman/fr15_price_bva_data.csv`, 8 dòng BVA)
8. Newman CLI (`htmlextra` & `json` reporters) tích hợp CI/CD GitHub Actions

---

## 3. Liên kết nhanh các Tài liệu Nộp bài

- **Báo cáo chính (Main Report):** [docs/Main_Report_HW06.md](docs/Main_Report_HW06.md) • `docs/Main_Report_HW06.pdf`
- **Báo cáo Lỗi & 17 GitHub Issues (`#158`–`#174`):** [docs/Bug_Report_HW06.md](docs/Bug_Report_HW06.md) • `docs/Bug_Report_HW06.pdf`
- **Báo cáo CI/CD:** [docs/CICD_Report_HW06.md](docs/CICD_Report_HW06.md) • `docs/CICD_Report_HW06.pdf`
- **AI Critique (271 từ):** [docs/AI_Critique_HW06.md](docs/AI_Critique_HW06.md) • `docs/AI_Critique_HW06.pdf`
- **AI Audit Report (Phụ lục bắt buộc — 19 interactions):** [docs/AI_Audit_Report_HW06.md](docs/AI_Audit_Report_HW06.md) • `docs/AI_Audit_Report_HW06.pdf`
- **Excel Test Cases & Test Summary (138 TCs):** [api_testing/23120273_HW06_Test_Cases.xlsx](api_testing/23120273_HW06_Test_Cases.xlsx)
- **Postman Collections & Environment:** [api_testing/postman/EShop_HW06_23120273.postman_collection.json](api_testing/postman/EShop_HW06_23120273.postman_collection.json) • [EShop_HW06_CI_Gate_23120273.postman_collection.json](api_testing/postman/EShop_HW06_CI_Gate_23120273.postman_collection.json) • [FR15_Price_BVA_DataDriven.postman_collection.json](api_testing/postman/FR15_Price_BVA_DataDriven.postman_collection.json) • [fr15_price_bva_data.csv](api_testing/postman/fr15_price_bva_data.csv) • [EShop_Local.postman_environment.json](api_testing/postman/EShop_Local.postman_environment.json)
- **Newman HTML Reports:** [HW06_Full_138TCs_newman_report.html](api_testing/reports/HW06_Full_138TCs_newman_report.html) • [FR02_newman_report.html](api_testing/reports/FR02_newman_report.html) • [FR08_newman_report.html](api_testing/reports/FR08_newman_report.html) • [FR15_newman_report.html](api_testing/reports/FR15_newman_report.html) • [ci_newman_report.html](api_testing/reports/ci_newman_report.html)
- **Git Commit Log:** [git_commit_log.txt](git_commit_log.txt)
