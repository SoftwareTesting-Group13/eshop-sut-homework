# Báo cáo Tích hợp CI/CD Kiểm thử API Tự động (GitHub Actions + Newman — HW06)

- **Sinh viên thực hiện:** Nguyễn Gia Huy — MSSV: `23120273`
- **Tệp Workflow CI/CD:** `.github/workflows/api-tests.yml`
- **Bộ CI Regression Gate Collection:** `api_testing/postman/EShop_HW06_CI_Gate_23120273.postman_collection.json` (tạo tự động bởi `api_testing/postman/build_ci_gate_collection.js`)
- **Môi trường thực thi CI:** GitHub Actions `ubuntu-latest`, Node.js `20`, EShop Backend (`http://localhost:3000`), Newman + `newman-reporter-htmlextra`
- **Header định danh bắt buộc:** Collection-level Pre-request Script tự động gắn `X-Student-Id: 23120273` cho mọi request và ghi log `[HW06-Student-Header]`.

---

## 1. Kiến trúc Pipeline CI/CD

Pipeline tự động chạy trên mỗi sự kiện `push` / `pull_request` vào nhánh `main` hoặc `master` (và hỗ trợ chạy tay qua `workflow_dispatch`):

```mermaid
flowchart LR
    A["Git Push / Pull Request<br/>(main / master)"] --> B["Checkout & Setup Node 20<br/>(ubuntu-latest)"]
    B --> C["Install Dependencies<br/>(backend & api_testing npm ci)"]
    C --> D["Start EShop Backend<br/>(node server.js & + curl healthcheck 30s)"]
    D --> E["Run Newman CI Gate<br/>(FR-02, FR-08, FR-15)"]
    E --> F["Export HTML Report<br/>(ci_newman_report.html)"]
    F --> G["Upload Artifact<br/>(if: always(), 14 days)"]
    E --> H{"Exit Code == 0?"}
    H -- "Yes (18/18 Pass)" --> I["CI Gate PASSED ✅"]
    H -- "No (1+ Fail)" --> J["CI Gate BLOCKED ❌"]
```

---

## 2. Cấu hình GitHub Actions Workflow (`.github/workflows/api-tests.yml`)

| Bước (`Step`) | Công cụ / Lệnh chính | Mục đích & Thiết kế đảm bảo tin cậy |
| :-: | :--- | :--- |
| **1–2** | `actions/checkout@v4`, `actions/setup-node@v4` (`20`) | Lấy mã nguồn mới nhất và cố định phiên bản Node.js 20 LTS tương thích `sqlite3` và `newman`. |
| **3–4** | `npm ci` tại `backend/` và `api_testing/` | Cài đặt sạch, lặp lại chính xác phiên bản theo `package-lock.json` có sẵn ở cả 2 thư mục. |
| **5** | `(cd backend && node server.js > ../backend_ci.log 2>&1 &)` + vòng lặp `curl -sf http://localhost:3000/api/products` | Khởi chạy SUT ở chế độ nền và đợi sẵn sàng tối đa 30 giây trước khi chạy test (in log `backend_ci.log` nếu khởi động lỗi). |
| **6** | `./api_testing/node_modules/.bin/newman run ... --timeout-script 60000 -r cli,htmlextra` | Thực thi bộ `EShop_HW06_CI_Gate_23120273.postman_collection.json`, xuất báo cáo trực quan `api_testing/reports/ci_newman_report.html`. Nếu có bất kỳ assertion nào thất bại, Newman trả `exit code 1` để chặn merge/deploy. |
| **7** | `actions/upload-artifact@v4` với `if: always()` | Luôn lưu lại artifact `ci-newman-report-23120273` (`ci_newman_report.html`) ngay cả khi pipeline FAIL để lập trình viên tải về phân tích nguyên nhân lỗi. |

---

## 3. Chiến lược 2 Sample Commits (Theo Mục 6 & Mục 14 Đề HW06)

Script `api_testing/postman/build_ci_gate_collection.js` trích chọn các test cases đã qua Audit từ Collection chính `EShop_HW06_23120273.postman_collection.json` theo 2 chế độ:

### 3.1. Sample Commit 1 — All-Passing Baseline Gate (`18/18 PASS`, Exit Code `0` ✅)
- **Lệnh build:** `node api_testing/postman/build_ci_gate_collection.js` (chế độ mặc định)
- **Danh sách 18 test cases phủ đều cả 3 API:**
  - `01 - FR-02 Login` (**6 cases**): `FR02-TC01`, `FR02-TC03`, `FR02-TC09`, `FR02-TC17`, `FR02-TC28`, `FR02-TC29`
  - `02 - FR-08 Checkout` (**6 cases**): `FR08-TC01`, `FR08-TC12`, `FR08-TC16`, `FR08-TC23`, `FR08-TC24`, `FR08-TC31`
  - `03 - FR-15 Products` (**6 cases**): `FR15-TC01`, `FR15-TC02`, `FR15-TC18`, `FR15-TC24`, `FR15-TC25`, `FR15-TC39`
- **Kết quả chạy xác minh thực tế trên máy cục bộ (`2026-12-08`):**

| Chỉ số Newman CLI (Local Pre-Push Verification) | Executed | Failed |
| :--- | :---: | :---: |
| Iterations | `1` | `0` |
| Items (Test Cases) | **`18`** | **`0`** |
| HTTP Requests | `62` | `0` |
| Pre-request Scripts | `32` | `0` |
| Test Scripts | `18` | `0` |
| Assertions | **`35`** | **`0`** |
| **Thời gian chạy / Exit Code** | **`2.8s`** | **`exit code 0` ✅** |

### 3.2. Sample Commit 2 — Regression Fail Gate (`18 PASS / 1 FAIL`, Exit Code `1` ❌)
- **Lệnh build:** `node api_testing/postman/build_ci_gate_collection.js --with-regression-fail`
- **Cơ chế kích hoạt đúng 1 ca FAIL thực chất:** Nối thêm duy nhất **`FR02-TC37`** (`[SEC-03]` tài khoản User thường `role = 'user'` gọi `GET /api/admin/users` kỳ vọng `403 Forbidden`) vào cuối thư mục `01 - FR-02 Login`.
- **Kết quả kỳ vọng trên GitHub Actions:** `18` baseline cases PASS, **đúng `1` test case FAIL (`FR02-TC37`: expected `403` but got `200` do lỗi thật `BUG-09` thiếu kiểm tra `role === 'admin'` tại `backend/server.js:494`)** → Newman trả `exit code 1`, pipeline chuyển đỏ ❌ và vẫn tải lên artifact `ci_newman_report.html` nhờ `if: always()`.

### 3.3. Quy trình đẩy 2 Sample Commits lên GitHub
```bash
# --- Sample Commit 1: All-Passing (18/18 PASS ✅) ---
node api_testing/postman/build_ci_gate_collection.js
git add .github/workflows/api-tests.yml api_testing/postman/build_ci_gate_collection.js api_testing/postman/EShop_HW06_CI_Gate_23120273.postman_collection.json api_testing/postman/EShop_Local.postman_environment.json api_testing/package.json api_testing/package-lock.json
git commit -m "ci(hw06): add GitHub Actions Newman regression gate (18/18 passing baseline)"
git push origin main

# (Đợi GitHub Actions Run #1 hoàn tất XANH ✅ và chụp ảnh + lưu link)

# --- Sample Commit 2: Exactly 1 Failing Security Regression (18 Pass / 1 Fail ❌) ---
node api_testing/postman/build_ci_gate_collection.js --with-regression-fail
git add api_testing/postman/EShop_HW06_CI_Gate_23120273.postman_collection.json
git commit -m "ci(hw06): enable SEC-03 RBAC gate FR02-TC37 demonstrating 1 failing regression test"
git push origin main

# (Đợi GitHub Actions Run #2 hoàn tất ĐỎ ❌ với đúng 1 TC fail và chụp ảnh + lưu link)
```

---

## 4. Bằng chứng Thực thi trên GitHub Actions (Chừa chỗ điền sau khi push)

### 4.1. Sample Commit 1 — All-Passing Build (`18/18 PASS` ✅)
- **Commit Hash / Link:** `TODO: [Chèn link GitHub Commit #1]`
- **GitHub Actions Run Link:** `TODO: [Chèn link GitHub Actions Run #1 — Status: Success ✅]`
- **Artifact Report:** `ci-newman-report-23120273` (`ci_newman_report.html`)
- **Evidence Screenshot:** `TODO: [Chèn ảnh chụp màn hình GitHub Actions Run #1 màu xanh + log Newman 35/35 assertions passed]`

### 4.2. Sample Commit 2 — Exactly 1 Failing Test Case (`18 PASS / 1 FAIL` ❌)
- **Commit Hash / Link:** `TODO: [Chèn link GitHub Commit #2]`
- **GitHub Actions Run Link:** `TODO: [Chèn link GitHub Actions Run #2 — Status: Failure ❌]`
- **Failing Test Case:** `FR02-TC37` (`[SEC-03]` User thường truy cập `GET /api/admin/users` nhận `200 OK` thay vì `403 Forbidden`)
- **Artifact Report:** `ci-newman-report-23120273` (`ci_newman_report.html` tải lên thành công dù build fail)
- **Evidence Screenshot:** `TODO: [Chèn ảnh chụp màn hình GitHub Actions Run #2 màu đỏ + log Newman chỉ ra đúng 1 TC fail FR02-TC37]`
