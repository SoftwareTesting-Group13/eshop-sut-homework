# Báo cáo Lỗi Chi tiết (Bug Report — HW06 API Testing)

- **Hệ thống kiểm thử (SUT):** EShop Backend API (`http://localhost:3000` — `backend/server.js`, `backend/database.js`)
- **Sinh viên thực hiện (Tester):** Nguyễn Gia Huy — MSSV: `23120273`
- **Ngày thực thi & xác minh:** `2026-12-08`
- **Nguồn bằng chứng thực nghiệm:**
  - `api_testing/reports/FR02_newman_result.json` (`21 PASS / 25 FAIL`)
  - `api_testing/reports/FR08_newman_result.json` (`19 PASS / 27 FAIL`)
  - `api_testing/reports/FR15_newman_result.json` (`10 PASS / 36 FAIL`)
  - `api_testing/reports/HW06_Full_138TCs_newman_result.json` (Chạy tổng hợp 138 TCs: **`50 PASS / 88 FAIL`**, `0` lỗi JS runtime)
- **Phạm vi tổng hợp:** Toàn bộ **88 ca FAIL thực tế** được gom nhóm cô đọng, không trùng lặp thành **17 Bug gốc (`BUG-01` – `BUG-17`)**, sẵn sàng sao chép trực tiếp lên GitHub Issues.

---

## 1. Bảng Tổng hợp Bug theo API, Severity & Nguồn Phát hiện

### 1.1. Danh sách Tổng quan 17 Bug Gốc (`BUG-01` – `BUG-17`)

| Bug ID | API / Endpoint | Tiêu đề ngắn | Severity | Quy tắc SRS / SEC | Nguồn phát hiện (`Detected By`) | Số TC FAIL |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: |
| `BUG-01` | `FR-02` `POST /api/login` | Lộ mật khẩu plaintext, trường nội bộ và JWT không có `exp` | **Critical** | `SEC-01`, `SEC-02` | `AI-Generated` | 2 |
| `BUG-02` | `FR-02` `POST /api/login` | Sai bộ đếm khóa (`+2`, khóa sau 2 lần sai) & thời gian khóa (`180s` thay vì `30s`) | **High** | `FR-02` | `AI-Generated` | 2 |
| `BUG-03` | `FR-02` ↔ `FR-03` `/api/reset-password` | Đặt lại mật khẩu thành công nhưng không gỡ `locked_until` / `login_attempts` | **High** | `FR-02`, `FR-03` | **`Human-Extended (AI Missed)`** | 1 |
| `BUG-04` | `FR-02` `POST /api/login` | TOCTOU Race Condition: 5 request sai mật khẩu song song đều trả `401` | **High** | `FR-02` (Concurrency) | **`Human-Extended (AI Missed)`** | 1 |
| `BUG-05` | `FR-02` `GET /api/users/me` | JWT đã cấp trước đó không bị thu hồi khi tài khoản chuyển sang `LOCKED` | **High** | `SEC-02`, `FR-02` | **`Human-Extended (AI Missed)`** | 1 |
| `BUG-06` | `FR-02` `POST /api/login` | Thiếu hoàn toàn Input Validation (trả `401` thay vì `400`, kể cả Null-Byte `\u0000`) | **Medium** | `FR-01`, `FR-02`, `SEC-04`, `SEC-05` | `AI-Generated` + `Human-Extended` | 15 |
| `BUG-07` | `FR-08` `POST /api/checkout` | Price Tampering (`total_amount=1`), checkout giỏ rỗng, không xóa giỏ & Duplicate Checkout Race Condition (`[200, 200]`) | **Critical** | `FR-07`, `FR-08` | `AI-Generated` + **`Human-Extended (AI Missed)`** | 5 |
| `BUG-08` | `FR-08` `GET /api/orders/:id` & `authenticateToken` | Truy cập ẩn danh & IDOR lộ đơn hàng người khác + chấp nhận scheme `Basic` thay vì `Bearer` | **Critical** | `SEC-02`, `FR-11` | `AI-Generated` + **`Human-Extended (AI Missed)`** | 3 |
| `BUG-09` | `FR-02`, `FR-08` `/api/admin/*` | Thiếu kiểm tra `role === 'admin'` trên `GET /api/admin/users`, `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status` | **Critical** | `SEC-03`, `FR-12` | `AI-Generated` + **`Human-Extended (AI Missed)`** | 3 |
| `BUG-10` | `FR-08` `FR-10` Order State Machine | Cửa hậu chuyển trạng thái kết thúc `canceled → delivered` & cho phép user hủy đơn khi đang `shipping` | **High** | `FR-10` | `AI-Generated` + **`Human-Extended (AI Missed)`** | 2 |
| `BUG-11` | `FR-08` `POST /api/checkout` | Thiếu Input Validation (giá `<= 0`/thập phân/Object/Array) & Stored XSS (`<script>`) trong `shipping_address` | **Medium** | `FR-08`, `SEC-04`, `SEC-05` | `AI-Generated` + `Human-Extended` | 13 |
| `BUG-12` | `FR-15` ↔ `FR-06` `GET /api/products/:id` | **Remote Unauthenticated DoS / Server Crash:** SP thiếu `price` ở ID chẵn gây Uncaught `TypeError` (`null.toString()`) làm chết hẳn `node server.js` (`ECONNRESET`) | **Critical** | `FR-15`, `FR-06`, Availability | **`Human-Extended (AI Missed)`** | 1 |
| `BUG-13` | `FR-15` ↔ `FR-05` `GET /api/products?search=` | **SQL Injection thực tế (`#140`):** Nối chuỗi `LIKE '%${search}%'` làm lộ toàn bộ bảng `products` (`5/5` sản phẩm) | **Critical** | `SEC-05` | **`Human-Extended (AI Missed)`** | 1 |
| `BUG-14` | `FR-15` `POST/PUT/DELETE /api/products` | Bỏ trống hoàn toàn xác thực JWT & phân quyền Admin (khách ẩn danh / user thường tự do thêm, sửa, xóa SP) | **Critical** | `FR-12`, `SEC-02`, `SEC-03` | `AI-Generated` | 7 |
| `BUG-15` | `FR-15` ↔ `FR-06` `GET /api/products/:id` | **Hidden Type Corruption:** Cố tình ép `row.price` sang kiểu `string` đối với mọi sản phẩm có ID chẵn (`id % 2 === 0`) | **High** | `FR-15`, `FR-06` | **`Human-Extended (AI Missed)`** | 1 |
| `BUG-16` | `FR-15` `POST/PUT/DELETE /api/products` | Thiếu Input Validation, Partial `PUT` ghi đè `NULL`, trả `200 OK`/`200 {}` giả cho ID không tồn tại/đã xóa & Stored XSS (`<script>`, `javascript:`) | **High** | `FR-15`, `SEC-04`, `SEC-05` | `AI-Generated` + `Human-Extended` | 24 |
| `BUG-17` | Toàn hệ thống (`FR-02`, `FR-08`, `FR-15`) | Express 5 crash `500 TypeError` khi thiếu header `Content-Type` & lộ HTML stack trace `node_modules` khi gửi Malformed JSON | **High** | `SEC-05`, Error Handling | `AI-Generated` | 6 |
| **Tổng** | **3 APIs (`FR-02`, `FR-08`, `FR-15`)** | **17 Bug gốc (phủ 100% không trùng lặp 88/88 ca FAIL)** | **7 Critical, 8 High, 2 Medium** | — | **4 Bug chỉ `AI-Generated` + 6 Bug độc quyền `Human-Extended` + 7 Bug kết hợp cả 2** | **88** |

### 1.2. Thống kê nhanh theo Severity & Nguồn phát hiện

| Phân loại | Số lượng Bug | Danh sách Bug ID |
| :--- | :---: | :--- |
| **Critical** | **7** | `BUG-01`, `BUG-07`, `BUG-08`, `BUG-09`, `BUG-12`, `BUG-13`, `BUG-14` |
| **High** | **8** | `BUG-02`, `BUG-03`, `BUG-04`, `BUG-05`, `BUG-10`, `BUG-15`, `BUG-16`, `BUG-17` |
| **Medium** | **2** | `BUG-06`, `BUG-11` |
| **Chỉ do `AI-Generated` phát hiện** | **4** | `BUG-01`, `BUG-02`, `BUG-14`, `BUG-17` |
| **Độc quyền `Human-Extended (AI Missed)`** | **6** | `BUG-03` (`FR02-TC43`), `BUG-04` (`FR02-TC44`), `BUG-05` (`FR02-TC45`), `BUG-12` (`FR15-TC42`), `BUG-13` (`FR15-TC44`), `BUG-15` (`FR15-TC41`) |
| **Có đóng góp mở rộng `Human-Extended`** | **7** | `BUG-06` (`TC46`), `BUG-07` (`TC45`), `BUG-08` (`TC42`), `BUG-09` (`TC43`), `BUG-10` (`TC41`), `BUG-11` (`TC46`), `BUG-16` (`TC43`, `TC45`, `TC46`) |

### 1.3. Bằng chứng Trang GitHub Issues (`#158` – `#174`)

Toàn bộ **17 Bug gốc** đã được mở công khai trên repository [SoftwareTesting-Group13/eshop-sut-homework/issues](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues?q=is%3Aissue+23120273) (mã `#158` – `#174`, gắn nhãn `bug`):

![Danh sách 17 GitHub Issues HW06 của MSSV 23120273](hw06_screenshots/github_issues_hw06.png)

*Chi tiết Issue nghiêm trọng nhất — `BUG-12` (`#169`): Remote Unauthenticated DoS/Crash (`FR15-TC42`):*

![Chi tiết GitHub Issue #169 — BUG-12 Critical DoS Crash](hw06_screenshots/github_issue_169_dos.png)

---

## 2. Chi tiết 17 Bug Gốc (Định dạng sẵn sàng mở GitHub Issues)

---

### `BUG-01` — Plaintext Password, Sensitive Internal Fields Exposure & Non-Expiring JWT on `POST /api/login`
- **API / Endpoint:** `POST /api/login` (`FR-02`)
- **Severity:** `Critical`
- **Related SRS / SEC Rule:** `SEC-01` (Không lưu/lộ mật khẩu plaintext), `SEC-02` (JWT có thời hạn)
- **Detected By:** `AI-Generated`
- **Failed Test Case IDs:** `FR02-TC18`, `FR02-TC35` (2 TCs)
- **Steps to Reproduce:**
  ```bash
  curl -X POST http://localhost:3000/api/login \
    -H "Content-Type: application/json" \
    -H "X-Student-Id: 23120273" \
    -d '{"email":"test@eshop.com","password":"Test1234!"}'
  ```
  Sau đó giải mã payload phần giữa (Base64URL) của chuỗi `token` trả về.
- **Expected Result:** Response `200 OK` chỉ trả các trường công khai (`id`, `name`, `email`, `role`), **tuyệt đối không** trả `password`, `login_attempts`, `locked_until`, `reset_token`; JWT payload bắt buộc có trường `exp` (thời hạn hết hạn).
- **Actual Result:** Newman (`FR02-TC18`, `FR02-TC35`) trả `HTTP 200 OK` kèm đầy đủ 10 cột từ bảng `users`, bao gồm `"password": "Test1234!"`, `"login_attempts": 0`, `"locked_until": null`, `"reset_token": null`; giải mã JWT payload chỉ có `{ id, role, iat }`, **không có thuộc tính `exp`**.
- **Root Cause:**
  - `backend/database.js:54, 92–93` lưu mật khẩu dạng plaintext.
  - `backend/server.js:35, 52` truy vấn `SELECT * FROM users` rồi trả thẳng nguyên object `user` ra HTTP response.
  - `backend/server.js:51` gọi `jwt.sign({ id: user.id, role: user.role }, SECRET_KEY)` thiếu tùy chọn `{ expiresIn: "1h" }`.
- **Suggested Fix:** Băm mật khẩu bằng `bcrypt`, chỉ chọn cột an toàn `SELECT id, name, email, role, password FROM users` và loại bỏ `password` trước khi gọi `res.json(...)`; thêm `{ expiresIn: "1h" }` vào `jwt.sign(...)`.
- **GitHub Issue Link:** [#158](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/158)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-02` — Incorrect Account Lockout Counter (`+2`) & Lockout Duration (`180s` instead of `30s`)
- **API / Endpoint:** `POST /api/login` (`FR-02`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `FR-02` (Sai từ 3 lần liên tiếp mới tạm khóa 30 giây)
- **Detected By:** `AI-Generated`
- **Failed Test Case IDs:** `FR02-TC22`, `FR02-TC27` (2 TCs)
- **Steps to Reproduce:**
  1. Đăng ký tài khoản mới `locktest@eshop.com` / `Test1234!`.
  2. Gọi `POST /api/login` sai mật khẩu **2 lần** (`X-Student-Id: 23120273`).
  3. Lần 3 gọi `POST /api/login` với **mật khẩu đúng** `Test1234!` (`FR02-TC22`).
  4. (Kịch bản `FR02-TC27`) Gọi sai mật khẩu đến khi bị khóa (`403`), chờ **31 giây** (> 30s theo SRS), sau đó gọi `POST /api/login` với mật khẩu đúng.
- **Expected Result:**
  - Sau 2 lần sai, đăng nhập đúng ở lần 3 phải trả **`200 OK`** và reset bộ đếm về `0`.
  - Sau khi bị khóa đủ 30 giây, đăng nhập đúng ở giây thứ 31 phải tự mở khóa và trả **`200 OK`**.
- **Actual Result:**
  - `FR02-TC22`: Trả **`HTTP 403 Forbidden`** (`{"error": "Tài khoản đã bị khóa. Vui lòng thử lại sau."}`) ngay sau 2 lần sai (`0 + 2 + 2 = 4 >= 3`).
  - `FR02-TC27`: Sau 31 giây vẫn trả **`HTTP 403 Forbidden`** do thời hạn khóa bị đặt tới 180 giây.
- **Root Cause:** `backend/server.js:54–58` viết `const newAttempts = user.login_attempts + 2;` (tăng +2 thay vì +1) và `lockedUntil = new Date(Date.now() + 180000).toISOString();` (180.000 ms = 3 phút thay vì 30.000 ms).
- **Suggested Fix:** Sửa `backend/server.js:54` thành `const newAttempts = user.login_attempts + 1;` và dòng `57` thành `Date.now() + 30000` (cấu hình qua biến môi trường).
- **GitHub Issue Link:** [#159](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/159)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-03` — `[Human-Extended]` Password Reset (`POST /api/reset-password`) Does Not Unlock a `LOCKED` Account
- **API / Endpoint:** `POST /api/reset-password` → `POST /api/login` (`FR-02` ↔ `FR-03`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `FR-02`, `FR-03` (Khôi phục mật khẩu hợp lệ phải gỡ trạng thái khóa do nhập sai mật khẩu cũ)
- **Detected By:** **`Human-Extended (AI Missed)`**
- **Failed Test Case IDs:** `FR02-TC43` (1 TC)
- **Steps to Reproduce:**
  1. Đăng ký tài khoản mới và nhập sai mật khẩu 3 lần để tài khoản chuyển sang `LOCKED` (`403`).
  2. Gọi `POST /api/forgot-password` lấy `resetToken`.
  3. Gọi `POST /api/reset-password` đổi sang `NewPass456!` (`200 OK`).
  4. Gọi ngay `POST /api/login` với `NewPass456!` (`X-Student-Id: 23120273`).
- **Expected Result:** Đăng nhập bằng mật khẩu mới thành công (**`200 OK`** kèm JWT token).
- **Actual Result:** `FR02-TC43` trả **`HTTP 403 Forbidden`** (`"Tài khoản đã bị khóa. Vui lòng thử lại sau."`) dù vừa đặt lại mật khẩu thành công.
- **Root Cause:** `backend/server.js:89–91` chỉ chạy `UPDATE users SET password = ?, reset_token = NULL WHERE email = ? AND reset_token = ?`, quên xóa `login_attempts = 0, locked_until = NULL`.
- **Suggested Fix:** Cập nhật câu lệnh SQL tại `backend/server.js:90` thành `UPDATE users SET password = ?, reset_token = NULL, login_attempts = 0, locked_until = NULL WHERE email = ? AND reset_token = ?`.
- **GitHub Issue Link:** [#160](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/160)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-04` — `[Human-Extended]` TOCTOU Race Condition on Concurrent Failed Logins Allows Bypassing Lockout Threshold
- **API / Endpoint:** `POST /api/login` (`FR-02`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `FR-02` (Chống brute-force: tối đa 3 lần thử sai trước khi bị khóa)
- **Detected By:** **`Human-Extended (AI Missed)`**
- **Failed Test Case IDs:** `FR02-TC44` (1 TC)
- **Steps to Reproduce:**
  1. Đăng ký tài khoản mới `race_tc44@eshop.com` / `Test1234!`.
  2. Bắn **đồng thời 5 requests** `POST /api/login` (`X-Student-Id: 23120273`) với mật khẩu sai `"WrongConcurrent!"` cùng lúc (song song).
- **Expected Result:** Tối đa 3 request nhận `401 Unauthorized`, các request còn lại phải bị chặn ngay bằng `403 Forbidden` (`count_401 <= 3`).
- **Actual Result:** `FR02-TC44` ghi nhận **cả `5/5` request song song đều trả `401 Unauthorized`** (`statuses=[401,401,401,401,401]`, `expected 5 to be at most 3`).
- **Root Cause:** `backend/server.js:35–62` tách rời `db.get(...)` và `db.run("UPDATE users SET login_attempts = ? ...")` bất đồng bộ không có giao dịch nguyên tử hay cập nhật tăng trực tiếp trong SQLite (`login_attempts = login_attempts + 1`), dẫn đến cửa sổ tranh chấp TOCTOU (Time-of-Check to Time-of-Use) cho phép brute-force song song.
- **Suggested Fix:** Dùng transaction SQLite (`BEGIN IMMEDIATE`) hoặc thực hiện tăng đếm nguyên tử (`UPDATE users SET login_attempts = login_attempts + 1 ...`) kết hợp rate-limiter (`express-rate-limit`) theo IP/email.
- **GitHub Issue Link:** [#161](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/161)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-05` — `[Human-Extended]` Previously Issued JWT Remains Valid (`200 OK`) After Account Is `LOCKED`
- **API / Endpoint:** `GET /api/users/me` sau khi `POST /api/login` bị khóa (`FR-02`, `SEC-02`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `SEC-02`, `FR-02` (Ngăn phiên truy cập hoạt động trên tài khoản đang bị khóa)
- **Detected By:** **`Human-Extended (AI Missed)`**
- **Failed Test Case IDs:** `FR02-TC45` (1 TC)
- **Steps to Reproduce:**
  1. Đăng ký tài khoản mới và gọi `POST /api/login` hợp lệ lấy `active_token`.
  2. Gửi 3 lần mật khẩu sai để tài khoản chuyển sang trạng thái `LOCKED` (`403`).
  3. Dùng `active_token` cũ gọi `GET http://localhost:3000/api/users/me` (`Authorization: Bearer <active_token>`, `X-Student-Id: 23120273`).
- **Expected Result:** Từ chối bằng **`403 Forbidden`** vì tài khoản đang bị khóa.
- **Actual Result:** `FR02-TC45` trả **`HTTP 200 OK`** và tiếp tục trả toàn bộ hồ sơ người dùng (kèm mật khẩu plaintext).
- **Root Cause:** Middleware `authenticateToken` (`backend/server.js:100–110`) chỉ verify chữ ký JWT stateless bằng `jwt.verify(...)` mà không kiểm tra trạng thái `locked_until` hoặc `token_version` trong bảng `users`.
- **Suggested Fix:** Kiểm tra `locked_until` (hoặc `token_version` tăng mỗi khi khóa/đổi mật khẩu) trong `authenticateToken` và trả `403 Forbidden` nếu tài khoản đang bị khóa.
- **GitHub Issue Link:** [#162](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/162)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-06` — Missing Input Validation on `POST /api/login` (Returns `401` Instead of `400`, Including Null-Byte `\u0000`)
- **API / Endpoint:** `POST /api/login` (`FR-02`)
- **Severity:** `Medium`
- **Related SRS / SEC Rule:** `FR-01`, `FR-02`, `SEC-04`, `SEC-05`
- **Detected By:** `AI-Generated` + `Human-Extended` (`FR02-TC46`)
- **Failed Test Case IDs:** `FR02-TC02`, `FR02-TC04`, `FR02-TC05`, `FR02-TC06`, `FR02-TC07`, `FR02-TC08`, `FR02-TC10`, `FR02-TC11`, `FR02-TC12`, `FR02-TC13`, `FR02-TC19`, `FR02-TC33`, `FR02-TC34`, `FR02-TC40`, `FR02-TC46` (15 TCs)
- **Steps to Reproduce:**
  ```bash
  curl -X POST http://localhost:3000/api/login \
    -H "Content-Type: application/json" \
    -H "X-Student-Id: 23120273" \
    -d '{"email": 12345, "password": ""}'
  ```
  (Tương tự với `{}`, thiếu `email`/`password`, `email` sai định dạng/có khoảng trắng/265 ký tự, `{"$ne": null}`, `<script>alert(1)</script>`, hoặc `"test@eshop.com\u0000"`.)
- **Expected Result:** Từ chối ngay ở tầng validation bằng **`400 Bad Request`** với JSON lỗi sạch (`{"error": "..."}`), không đẩy dữ liệu hỏng xuống SQLite và không cộng dồn `login_attempts` khi thiếu `password`.
- **Actual Result:** Toàn bộ 15 test cases đều lọt xuống truy vấn SQLite và trả **`HTTP 401 Unauthorized`** (`expected response to have status code 400 but got 401`).
- **Root Cause:** `backend/server.js:32–35` destructure thẳng `const { email, password } = req.body;` và chạy ngay `db.get(...)` mà không kiểm tra kiểu `string`, rỗng, độ dài tối đa 254 (RFC 5321), regex email hay ký tự điều khiển `\u0000`.
- **Suggested Fix:** Bổ sung validator schema (`zod`/`joi` hoặc kiểm tra `typeof === "string"`, `.trim()`, regex email chuẩn, loại bỏ `\u0000`, `email.length <= 254`) ngay đầu route `/api/login` và trả `400 Bad Request` khi vi phạm.
- **GitHub Issue Link:** [#163](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/163)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-07` — Price Tampering (`total_amount = 1`), Empty Cart Checkout, Un-cleared Cart & Duplicate Checkout Race Condition
- **API / Endpoint:** `POST /api/checkout` (`FR-08`)
- **Severity:** `Critical`
- **Related SRS / SEC Rule:** `FR-07`, `FR-08` (Tự tính tổng tiền từ giỏ hàng, cấm đặt hàng khi giỏ rỗng, xóa giỏ ngay sau checkout, chống đặt trùng)
- **Detected By:** `AI-Generated` (`TC07`, `TC21`, `TC22`, `TC30`) + **`Human-Extended (AI Missed)`** (`FR08-TC45`)
- **Failed Test Case IDs:** `FR08-TC07`, `FR08-TC21`, `FR08-TC22`, `FR08-TC30`, `FR08-TC45` (5 TCs)
- **Steps to Reproduce:**
  1. Đăng nhập user và nạp giỏ hàng `200000` VND qua `POST /api/cart`.
  2. (Price Tampering — `FR08-TC30`) Gửi:
     ```bash
     curl -X POST http://localhost:3000/api/checkout \
       -H "Content-Type: application/json" \
       -H "Authorization: Bearer <USER_TOKEN>" \
       -H "X-Student-Id: 23120273" \
       -d '{"total_amount": 1, "shipping_address": "123 Le Loi, TP.HCM"}'
     ```
  3. (Race Condition — `FR08-TC45`) Bắn đồng thời 2 request `POST /api/checkout` song song cho cùng 1 giỏ hàng rồi kiểm tra `GET /api/orders/my-orders`.
- **Expected Result:**
  - Server phải kiểm tra giỏ hàng không rỗng (`400` nếu rỗng), **tự tính `total_amount = 200000`** từ `userCarts` (không lưu `1` hay `null`), xóa sạch giỏ hàng ngay sau khi đặt, và với 2 request song song chỉ tạo **duy nhất 1 đơn hàng**.
- **Actual Result:**
  - `FR08-TC30`: Trả `200 OK` và **lưu thẳng `total_amount = 1` VND** (mua hàng 200.000đ với giá 1đ!).
  - `FR08-TC07`: Bỏ `total_amount` trả `200 OK` nhưng lưu `total_amount = null`.
  - `FR08-TC21`: Giỏ hàng rỗng vẫn đặt hàng thành công (`200 OK`).
  - `FR08-TC22`: Sau checkout, `GET /api/cart` vẫn còn `1` sản phẩm và checkout lần 2 vẫn trả `200 OK`.
  - `FR08-TC45`: Bắn 2 checkout song song trả **`statuses=[200,200]`** và tạo **2 đơn hàng trùng lặp** (`orders.length === 2`).
- **Root Cause:** `backend/server.js:297–309` hoàn toàn không đọc `userCarts[userId]`, tin tưởng tuyệt đối `req.body.total_amount`, không xóa `userCarts[userId] = []`, và không có cơ chế khóa giao dịch/idempotency.
- **Suggested Fix:** Đọc & khóa `userCarts[userId]`; từ chối `400` nếu rỗng; tự tính `total_amount` từ giá sản phẩm trong bảng `products` (SQLite); xóa giỏ nguyên tử trước khi/trong cùng giao dịch `INSERT INTO orders`.
- **GitHub Issue Link:** [#164](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/164)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-08` — Unauthenticated Guest Access & IDOR on `GET /api/orders/:id` + Weak Auth Prefix (`Basic` Accepted)
- **API / Endpoint:** `GET /api/orders/:id` & `authenticateToken` (`FR-08`, `FR-11`)
- **Severity:** `Critical`
- **Related SRS / SEC Rule:** `SEC-02` (Bắt buộc `Authorization: Bearer <token>`), `FR-11` (Chỉ xem đơn của chính mình)
- **Detected By:** `AI-Generated` (`TC32`, `TC34`) + **`Human-Extended (AI Missed)`** (`FR08-TC42`)
- **Failed Test Case IDs:** `FR08-TC32`, `FR08-TC34`, `FR08-TC42` (3 TCs)
- **Steps to Reproduce:**
  ```bash
  # 1. Truy cập ẩn danh KHÔNG cần JWT (FR08-TC42):
  curl -X GET http://localhost:3000/api/orders/1 -H "X-Student-Id: 23120273"

  # 2. Gửi sai scheme Authorization: Basic <token> (FR08-TC32):
  curl -X POST http://localhost:3000/api/checkout \
    -H "Content-Type: application/json" \
    -H "Authorization: Basic <USER_TOKEN>" \
    -H "X-Student-Id: 23120273" \
    -d '{"total_amount":200000,"shipping_address":"123 Le Loi"}'
  ```
- **Expected Result:** `GET /api/orders/:id` phải trả `401 Unauthorized` cho khách ẩn danh (`TC42`) và `403`/`404` khi User B xem đơn User A (`TC34`); `Authorization: Basic ...` phải trả `401 Unauthorized` (`TC32`).
- **Actual Result:** Cả 3 ca đều trả **`HTTP 200 OK`**: khách vãng lai (`TC42`) và User B (`TC34`) đọc trọn vẹn `shipping_address`, `total_amount`, `user_id` của User A; `Basic <token>` (`TC32`) vẫn đặt hàng thành công.
- **Root Cause:**
  - `backend/server.js:344–349` không gắn `authenticateToken` và không lọc `AND user_id = ?` (trừ `admin`).
  - `backend/server.js:102` chỉ viết `authHeader && authHeader.split(" ")[1]` mà không kiểm tra `authHeader.startsWith("Bearer ")`.
- **Suggested Fix:** Gắn `authenticateToken` cho `GET /api/orders/:id`, kiểm tra `order.user_id === req.user.id || req.user.role === 'admin'`; tại `server.js:102` kiểm tra chặt `if (!authHeader || !authHeader.startsWith("Bearer ")) return res.status(401)...`.
- **GitHub Issue Link:** [#165](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/165)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-09` — Missing Admin RBAC (`role === 'admin'`) on `/api/admin/users`, `GET /api/admin/orders`, and `PUT /api/admin/orders/:id/status`
- **API / Endpoint:** `GET /api/admin/users`, `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status` (`FR-02`, `FR-08`, `FR-12`)
- **Severity:** `Critical`
- **Related SRS / SEC Rule:** `SEC-03` (*"API Admin phải kiểm tra `role = 'admin'` trong Token, không chỉ kiểm tra sự tồn tại của Token"*), `FR-12`
- **Detected By:** `AI-Generated` (`FR02-TC37`, `FR08-TC36`) + **`Human-Extended (AI Missed)`** (`FR08-TC43`)
- **Failed Test Case IDs:** `FR02-TC37`, `FR08-TC36`, `FR08-TC43` (3 TCs)
- **Steps to Reproduce:**
  ```bash
  # Dùng JWT của user thường (test@eshop.com, role = 'user'):
  curl -X GET http://localhost:3000/api/admin/orders \
    -H "Authorization: Bearer <USER_TOKEN>" \
    -H "X-Student-Id: 23120273"
  ```
  (Tương tự với `GET /api/admin/users` và `PUT /api/admin/orders/<id>/status` với `{"status":"confirmed"}`.)
- **Expected Result:** Từ chối hoàn toàn tài khoản `role = 'user'` bằng **`403 Forbidden`**.
- **Actual Result:** Cả 3 ca đều trả **`HTTP 200 OK`**: User thường đọc toàn bộ danh sách người dùng (`FR02-TC37`), toàn bộ đơn hàng toàn hệ thống kèm địa chỉ giao hàng (`FR08-TC43`), và tự ý xác nhận trạng thái đơn hàng (`FR08-TC36`).
- **Root Cause:** `backend/server.js:494, 510, 525` chỉ gắn `authenticateToken` (kiểm tra JWT hợp lệ) mà hoàn toàn **thiếu middleware `requireAdmin`** kiểm tra `req.user.role === 'admin'`.
- **Suggested Fix:** Tạo middleware `const requireAdmin = (req, res, next) => req.user?.role === 'admin' ? next() : res.status(403).json({ error: "Admin access required" });` và gắn cho toàn bộ route `/api/admin/*`.
- **GitHub Issue Link:** [#166](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/166)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-10` — Order State Machine (`FR-10`) Backdoor `canceled → delivered` & Unauthorized Self-Cancel in `shipping` State
- **API / Endpoint:** `PUT /api/admin/orders/:id/status` & `PUT /api/orders/:id/cancel` (`FR-08` / `FR-10`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `FR-10` (`canceled` là trạng thái kết thúc bất biến; User chỉ được hủy khi `pending` hoặc `confirmed`, cấm hủy khi đang `shipping`)
- **Detected By:** `AI-Generated` (`FR08-TC25`) + **`Human-Extended (AI Missed)`** (`FR08-TC41`)
- **Failed Test Case IDs:** `FR08-TC25`, `FR08-TC41` (2 TCs)
- **Steps to Reproduce:**
  1. (`FR08-TC41` — Backdoor) Tạo đơn (`pending`) → User hủy sang `canceled` (`200`) → Admin gọi:
     ```bash
     curl -X PUT http://localhost:3000/api/admin/orders/<ORDER_ID>/status \
       -H "Content-Type: application/json" \
       -H "Authorization: Bearer <ADMIN_TOKEN>" \
       -H "X-Student-Id: 23120273" \
       -d '{"status":"delivered"}'
     ```
  2. (`FR08-TC25`) Admin chuyển đơn `pending → confirmed → shipping` → User gọi `PUT /api/orders/<ORDER_ID>/cancel`.
- **Expected Result:** Cả hai thao tác phải bị từ chối bằng **`400 Bad Request`** và giữ nguyên trạng thái (`canceled` ở `TC41`, `shipping` ở `TC25`).
- **Actual Result:** Cả hai đều trả **`HTTP 200 OK`**: đơn đã hủy (`canceled`) bị hồi sinh sang `delivered` (`TC41`), và User tự hủy thành công đơn đang giao `shipping → canceled` (`TC25`).
- **Root Cause:**
  - `backend/server.js:550–551` cố tình mở cửa hậu: `if (currentStatus === "canceled" && status === "delivered") isValidTransition = true;`.
  - `backend/server.js:329` chỉ chặn `delivered || canceled` thay vì `if (order.status !== "pending" && order.status !== "confirmed")`.
- **Suggested Fix:** Xóa hoàn toàn dòng `550–551` và sửa điều kiện dòng `329` thành `if (order.status !== "pending" && order.status !== "confirmed") return res.status(400).json({ error: "Cannot cancel this order." });`.
- **GitHub Issue Link:** [#167](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/167)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-11` — Missing Input Validation & Stored XSS (`SEC-04`) on `POST /api/checkout`
- **API / Endpoint:** `POST /api/checkout` (`FR-08`)
- **Severity:** `Medium`
- **Related SRS / SEC Rule:** `FR-08`, `FR-18`, `SEC-04` (Chống XSS), `SEC-05`
- **Detected By:** `AI-Generated` + `Human-Extended` (`FR08-TC46`)
- **Failed Test Case IDs:** `FR08-TC02`, `FR08-TC03`, `FR08-TC04`, `FR08-TC05`, `FR08-TC06`, `FR08-TC08`, `FR08-TC09`, `FR08-TC10`, `FR08-TC11`, `FR08-TC13`, `FR08-TC19`, `FR08-TC39`, `FR08-TC46` (13 TCs)
- **Steps to Reproduce:**
  ```bash
  curl -X POST http://localhost:3000/api/checkout \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer <USER_TOKEN>" \
    -H "X-Student-Id: 23120273" \
    -d '{"total_amount": -100000, "shipping_address": "<script>alert(\x27xss\x27)</script>"}'
  ```
  (Tương tự với `total_amount` = `0`, `199999.99`, `999999999999999`, `"200000"`, `{"$gt": 0}`; `shipping_address` = `"   "`, thiếu trường, `12345`, 550 ký tự, mảng `["123 Le Loi"]`, body `{}`.)
- **Expected Result:** Từ chối dữ liệu không hợp lệ bằng **`400 Bad Request`** (không tạo đơn hàng) và sanitize/từ chối thẻ `<script>` theo `SEC-04`.
- **Actual Result:** Toàn bộ 13 test cases trả **`HTTP 200 OK`** và ghi thẳng giá trị âm/rỗng/`null`/Object/Array/`<script>alert('xss')</script>` vào bảng `orders`.
- **Root Cause:** `backend/server.js:299–303` truyền trực tiếp `total_amount` và `shipping_address` từ `req.body` vào `INSERT INTO orders` mà không kiểm tra kiểu dữ liệu, độ dài, giá trị dương hay sanitize XSS.
- **Suggested Fix:** Validate nghiêm ngặt `typeof shipping_address === "string"`, `trim().length` trong `[5, 500]`, sanitize HTML (`validator.escape` / DOMPurify), và loại bỏ việc tin tưởng `total_amount` từ client.
- **GitHub Issue Link:** [#168](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/168)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-12` — `[Human-Extended]` Remote Unauthenticated DoS / Server Crash: Null `price` on Even Product ID Kills `node server.js`
- **API / Endpoint:** `POST /api/products` → `GET /api/products/:id` (`FR-15` ↔ `FR-06`)
- **Severity:** **`Critical`** *(Availability / Remote Unauthenticated Process Crash — DoS)*
- **Related SRS / SEC Rule:** `FR-15`, `FR-06`, Độ ổn định & Tính sẵn sàng hệ thống
- **Detected By:** **`Human-Extended (AI Missed)`**
- **Failed Test Case IDs:** `FR15-TC42` (1 TC)
- **Steps to Reproduce:**
  1. Gọi `POST http://localhost:3000/api/products` (`X-Student-Id: 23120273`) với body **thiếu `price`** (1–2 lần cho đến khi nhận được `id` chẵn, ví dụ `id = 44`):
     ```bash
     curl -X POST http://localhost:3000/api/products \
       -H "Content-Type: application/json" \
       -H "X-Student-Id: 23120273" \
       -d '{"name":"NullPriceCrash","description":"DoS","imageUrl":"","category_id":1}'
     ```
  2. Gọi `GET http://localhost:3000/api/products/<EVEN_ID>` (ví dụ `/api/products/44`).
- **Expected Result:** Không cho tạo sản phẩm thiếu `price` (`400 Bad Request`), và `GET /api/products/:id` tuyệt đối không được crash tiến trình server (`ECONNRESET`) hay trả `500 TypeError`.
- **Actual Result:** **`read ECONNRESET`** — vì `row.price.toString()` chạy bên trong callback bất đồng bộ `db.get(...)`, `null.toString()` văng **Uncaught `TypeError: Cannot read properties of null (reading 'toString')`**, làm **thoát hẳn tiến trình `node server.js` (`exit code 1`)** và làm toàn bộ hệ thống ngừng hoạt động (mọi request sau đó nhận `connect ECONNREFUSED 127.0.0.1:3000`). Kết hợp với `BUG-14` (không cần Auth trên `POST /api/products`), bất kỳ kẻ tấn công ẩn danh nào cũng đánh sập được toàn bộ server chỉ bằng 2 HTTP requests!
- **Root Cause:** `backend/server.js:162`: `if (row.id % 2 === 0) row.price = row.price.toString();` gọi `.toString()` không kiểm tra `null` bên trong callback `db.get`, kết hợp `server.js:168` không validate `price`.
- **Suggested Fix:** Xóa hoàn toàn dòng `162` (`if (row.id % 2 === 0) ...`), bổ sung validation bắt buộc `price > 0` trên `POST/PUT /api/products`, và thêm `NOT NULL` trên cột `price` trong schema SQLite.
- **GitHub Issue Link:** [#169](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/169)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issue_169_dos.png`, `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-13` — `[Human-Extended]` Real SQL Injection (`SEC-05`, #140) in `GET /api/products?search=` Leaking Entire Table
- **API / Endpoint:** `GET /api/products?search=` (`FR-15` ↔ `FR-05`)
- **Severity:** **`Critical`**
- **Related SRS / SEC Rule:** `SEC-05` (*"Dùng Parameterized Query, không nối chuỗi SQL trực tiếp"*)
- **Detected By:** **`Human-Extended (AI Missed)`**
- **Failed Test Case IDs:** `FR15-TC44` (1 TC)
- **Steps to Reproduce:**
  ```bash
  curl -G "http://localhost:3000/api/products" \
    --data-urlencode "search=NoSuchProduct_XYZ' OR '1'='1' --" \
    -H "X-Student-Id: 23120273"
  ```
- **Expected Result:** Từ khóa không khớp sản phẩm nào phải trả mảng rỗng `[]` (`length === 0`).
- **Actual Result:** `FR15-TC44` trả **`HTTP 200 OK` với toàn bộ `5/5` sản phẩm trong bảng `products`** (`SQLi bypassed filter and leaked 5/5 products: expected 5 to deeply equal +0`). Ngoài ra, nếu truyền cú pháp SQL lỗi (vd `'`), dòng `149` còn lộ thẳng lỗi nội bộ SQLite ra HTML (`<h1>Database Error</h1><p>${err.message}</p>`).
- **Root Cause:** `backend/server.js:144` nối chuỗi trực tiếp:
  ```js
  const query = `SELECT * FROM products WHERE name LIKE '%${searchQuery}%'`;
  ```
- **Suggested Fix:** Thay bằng Parameterized Query chuẩn:
  ```js
  db.all("SELECT * FROM products WHERE name LIKE ?", [`%${searchQuery}%`], (err, rows) => { ... });
  ```
- **GitHub Issue Link:** [#170](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/170)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-14` — Complete Absence of Authentication & Admin RBAC on `POST`, `PUT`, `DELETE /api/products`
- **API / Endpoint:** `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` (`FR-15`, `FR-12`)
- **Severity:** **`Critical`**
- **Related SRS / SEC Rule:** `FR-12`, `SEC-02`, `SEC-03` (Mọi API quản trị sản phẩm bắt buộc JWT hợp lệ và `role = 'admin'`)
- **Detected By:** `AI-Generated`
- **Failed Test Case IDs:** `FR15-TC29`, `FR15-TC30`, `FR15-TC31`, `FR15-TC32`, `FR15-TC33`, `FR15-TC34`, `FR15-TC35` (7 TCs)
- **Steps to Reproduce:**
  ```bash
  # Khách chưa đăng nhập (KHÔNG gửi header Authorization) vẫn tạo/sửa/xóa được sản phẩm:
  curl -X POST http://localhost:3000/api/products \
    -H "Content-Type: application/json" \
    -H "X-Student-Id: 23120273" \
    -d '{"name":"Guest Product","price":100000,"description":"No auth","imageUrl":"","category_id":1}'
  ```
  (Tương tự: JWT sửa chữ ký `TC31`, scheme `Basic` `TC32`, hoặc User thường `role = 'user'` gọi `POST`/`PUT` hạ giá xuống `1` VND/`DELETE` ở `TC33`–`TC35`.)
- **Expected Result:** Từ chối bằng **`401 Unauthorized`** (thiếu/sai scheme `Authorization`) và **`403 Forbidden`** (JWT sai chữ ký hoặc `role = 'user'`).
- **Actual Result:** Toàn bộ **7/7 test cases đều trả `HTTP 200 OK`**: khách vãng lai & user thường thêm sản phẩm giả (`TC29`, `TC33`), hạ giá sản phẩm từ `500000` xuống `1` VND (`TC34`), và xóa vĩnh viễn sản phẩm (`TC30`, `TC35`).
- **Root Cause:** `backend/server.js:167, 179, 191` khai báo thẳng `app.post/put/delete("/api/products...", (req, res) => ...)` mà **hoàn toàn bỏ quên cả `authenticateToken` lẫn kiểm tra `role === 'admin'`**.
- **Suggested Fix:** Gắn cặp middleware `(authenticateToken, requireAdmin)` cho cả 3 endpoints `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`.
- **GitHub Issue Link:** [#171](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/171)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-15` — `[Human-Extended]` Hidden Data-Type Corruption: `GET /api/products/:id` Casts `price` to `string` on Even IDs (`id % 2 === 0`)
- **API / Endpoint:** `GET /api/products/:id` (`FR-15` ↔ `FR-06`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `FR-15`, `FR-06` (Hợp đồng kiểu dữ liệu nhất quán: `price` luôn là `number`)
- **Detected By:** **`Human-Extended (AI Missed)`** *(Bằng chứng đối chứng: `FR15-TC17` do AI sinh chỉ tạo 1 SP rơi vào ID lẻ nên PASS giả, còn `FR15-TC41` tạo 2 SP chọn chắc chắn ID chẵn đã bắt gọn lỗi!)*
- **Failed Test Case IDs:** `FR15-TC41` (1 TC)
- **Steps to Reproduce:**
  1. Gọi `POST /api/products` 2 lần với `price: 150000` để lấy sản phẩm có ID chẵn (vd `id = 42`, hoặc gọi ngay sản phẩm seed `GET /api/products/2`).
  2. Kiểm tra kiểu dữ liệu trường `price` trong JSON phản hồi:
     ```bash
     curl -X GET http://localhost:3000/api/products/2 -H "X-Student-Id: 23120273"
     ```
- **Expected Result:** `200 OK` với `"price": 150000` (`typeof jsonData.price === "number"`).
- **Actual Result:** `FR15-TC41` trả `200 OK` nhưng `"price": "150000"` kiểu **`string`** (`server.js:162 cast price to string on even id=42: expected '150000' to be a number`), gây sai lệch phép cộng/so sánh giá phía Frontend (vd `"150000" + 50000 === "15000050000"`).
- **Root Cause:** `backend/server.js:162`: `if (row.id % 2 === 0) row.price = row.price.toString();`.
- **Suggested Fix:** Xóa dòng `backend/server.js:162` để giữ nguyên kiểu `number` nhất quán cho mọi ID sản phẩm.
- **GitHub Issue Link:** [#172](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/172)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-16` — Missing Validation, Partial `PUT` Overwriting Columns with `NULL`, Fake `200 OK`/`200 {}` on Missing/Deleted IDs & Stored XSS on `/api/products`
- **API / Endpoint:** `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`, `GET /api/products/:id` (`FR-15`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `FR-15` (Validate `name`, `price > 0`, `category_id` hợp lệ), `SEC-04` (Stored XSS `<script>`, `javascript:`), `SEC-05` (Type Safety)
- **Detected By:** `AI-Generated` (21 TCs) + `Human-Extended` (`FR15-TC43`, `FR15-TC45`, `FR15-TC46` — 3 TCs)
- **Failed Test Case IDs:** `FR15-TC03`, `TC04`, `TC05`, `TC06`, `TC07`, `TC08`, `TC10`, `TC11`, `TC12`, `TC13`, `TC14`, `TC19`, `TC20`, `TC21`, `TC22`, `TC23`, `TC26`, `TC27`, `TC28`, `TC37`, `TC38`, `TC43`, `TC45`, `TC46` (24 TCs)
- **Steps to Reproduce:**
  ```bash
  # (a) Fake 200 OK cho ID không tồn tại (FR15-TC13, TC20, TC22, TC23, TC37):
  curl -X DELETE http://localhost:3000/api/products/999999 -H "X-Student-Id: 23120273"

  # (b) Partial PUT xóa trắng cột name/category_id thành NULL (FR15-TC27):
  curl -X PUT http://localhost:3000/api/products/<TEMP_ID> \
    -H "Content-Type: application/json" -H "X-Student-Id: 23120273" \
    -d '{"price": 300000}'

  # (c) Stored XSS qua imageUrl javascript: (FR15-TC43) & Object/Array Injection (FR15-TC46):
  curl -X POST http://localhost:3000/api/products \
    -H "Content-Type: application/json" -H "X-Student-Id: 23120273" \
    -d '{"name":"SP XSS","price":100000,"description":"<img src=x onerror=alert(1)>","imageUrl":"javascript:alert(1)","category_id":1}'
  ```
- **Expected Result:**
  - Trả `404 Not Found` khi `GET`/`PUT`/`DELETE` trên `:id` không tồn tại hoặc đã bị xóa.
  - Trả `400 Bad Request` cho `name` rỗng/khoảng trắng/>255 ký tự, `price <= 0`/sai kiểu/thiếu, `category_id` không tồn tại (`99999`), `imageUrl` sai URL/giao thức `javascript:`, body `{}`, Object/Array Injection.
  - Partial `PUT` cấm ghi đè `NULL` lên trường bị thiếu; Stored XSS (`<script>`, `onerror=`, `javascript:`) phải bị từ chối hoặc sanitize.
- **Actual Result:** Toàn bộ 24 ca đều trả **`HTTP 200 OK`**: `GET /:id` trả `200 {}` sau khi xóa (`TC03`, `TC21`); `PUT`/`DELETE` trả `200 OK` giả cho `999999`, ID đã xóa, `1 OR 1=1` (`TC13`, `TC20`, `TC22`, `TC23`, `TC37`); Partial `PUT` ghi đè `name = null` (`TC27`); lưu thẳng `price = 0` trên `PUT` (`TC45`), Object/Array (`TC46`), `<script>` (`TC38`), và `javascript:alert(1)` (`TC43`).
- **Root Cause:**
  - `backend/server.js:161`: `if (!row) return res.status(200).json({});` thay vì `404`.
  - `backend/server.js:181, 192`: không kiểm tra `if (this.changes === 0) return res.status(404)...`.
  - `backend/server.js:168–188`: thiếu toàn bộ input validation, foreign-key check `categories`, sanitize XSS và giữ giá trị cũ khi Partial `PUT`.
- **Suggested Fix:** Trả `404` khi `!row` hoặc `this.changes === 0`; thêm lớp validation đầu vào nghiêm ngặt (chỉ chấp nhận `imageUrl` bắt đầu bằng `http://`/`https://` hoặc `""`, `typeof price === "number" && price > 0`, `1 <= name.trim().length <= 255`, tồn tại `category_id`, sanitize HTML); bật `PRAGMA foreign_keys = ON`.
- **GitHub Issue Link:** [#173](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/173)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`

---

### `BUG-17` — Express 5 Crash (`500 TypeError`) When Missing `Content-Type` Header & Stack Trace Leakage on Malformed JSON
- **API / Endpoint:** Toàn bộ POST APIs (`POST /api/login`, `POST /api/checkout`, `POST /api/products`)
- **Severity:** `High`
- **Related SRS / SEC Rule:** `SEC-05` / Security Error Handling (Không trả `500` do thiếu header chuẩn và tuyệt đối không lộ cấu trúc thư mục server `node_modules`)
- **Detected By:** `AI-Generated`
- **Failed Test Case IDs:** `FR02-TC14`, `FR02-TC15`, `FR08-TC14`, `FR08-TC15`, `FR15-TC15`, `FR15-TC16` (6 TCs)
- **Steps to Reproduce:**
  ```bash
  # (a) Bỏ hoàn toàn header Content-Type (TC15/TC16):
  curl -X POST http://localhost:3000/api/login \
    -H "X-Student-Id: 23120273" \
    -d '{"email":"test@eshop.com","password":"Test1234!"}'

  # (b) Gửi Malformed JSON (thiếu dấu '}' đóng):
  curl -X POST http://localhost:3000/api/login \
    -H "Content-Type: application/json" \
    -H "X-Student-Id: 23120273" \
    -d '{"email":"test@eshop.com","password":"Test1234!"'
  ```
- **Expected Result:** Cả hai trường hợp trả **`400 Bad Request`** dạng JSON sạch (`{"error": "Invalid JSON payload"}`), không crash `500` và không lộ đường dẫn tệp nội bộ.
- **Actual Result:**
  - Thiếu `Content-Type`: Server trả **`HTTP 500 Internal Server Error`** dạng HTML lộ `TypeError: Cannot destructure property ... of 'req.body' as it is undefined.` kèm đường dẫn thật `C:\...\backend\server.js`.
  - Malformed JSON: Trả `HTTP 400 Bad Request` nhưng dưới dạng HTML lộ toàn bộ stack trace `node_modules\body-parser\lib\types\json.js`.
- **Root Cause:** Trên Express 5 (`express@^5.2.1`) + `body-parser@^2.2.2` (`server.js:12`), khi thiếu `Content-Type: application/json`, `req.body` là `undefined` (khác với `{}` trên Express 4); đồng thời ứng dụng không đăng ký global error-handling middleware `(err, req, res, next)` nên Express mặc định in toàn bộ stack trace ra HTML.
- **Suggested Fix:** Thêm global JSON error handler `(err, req, res, next)` sau `app.use(bodyParser.json())` để bắt `SyntaxError` (trả `400` JSON sạch) và chuẩn hóa `req.body = req.body || {}` (hoặc trả `400`/`415` nếu thiếu `Content-Type: application/json`).
- **GitHub Issue Link:** [#174](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/174)
- **Evidence Screenshot:** `docs/hw06_screenshots/github_issues_hw06.png` & `docs/hw06_screenshots/newman_run_output.png`
