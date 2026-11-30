# Task 2 — Bản Nháp Phân Tích Hiệu Năng Có Hỗ Trợ AI (AI-Assisted Log Analysis)

> **Hệ thống kiểm thử (SUT):** EShop Backend (`Node.js + Express + SQLite`, `http://localhost:3000`)  
> **Nguồn dữ liệu:** `performance/reports/*_html/statistics.json`, `performance/results/*.jtl`, `performance/data/users_stress.csv`, `backend/server.js`, `backend/database.js`  
> **Lưu ý:** Đây là bản phân tích nháp do AI tạo ra phục vụ Task 2; sinh viên cần rà soát phản biện (Human Review), đối chiếu raw `.jtl` và thẩm định tính khả thi của từng đề xuất tối ưu.

---

## 1. Bảng So Sánh Chi Tiết Chỉ Số Của 3 Kịch Bản

*(Trong `statistics.json` của Apache JMeter 5.6.3: `pct1ResTime` = p90, `pct2ResTime` = **p95**, `pct3ResTime` = **p99**.)*

### 1.1. Tổng hợp toàn luồng (Total)

| Kịch bản | Cấu hình tải | Samples | Errors | Error % | Avg (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Load Test** | 25 VU, Ramp-up 30s, 180s, Think 1–3s | 2,041 | 0 | **0.00%** | 5.17 | 12.00 | 15.00 | 270.00 | 11.44 |
| **Stress Test** | 120 VU, Ramp-up 120s, 240s, Think 0.5–1s | 28,569 | 3,141 | **10.99%** | 6.07 | 16.00 | 50.00 | 327.00 | 119.53 |
| **Spike Test** | Baseline 15 VU (120s) + Spike 130 VU (Delay 30s, 25s, Think 0–0.2s) | 15,046 | 1,650 | **10.97%** | **104.72** | **185.00** | **276.12** | **597.00** | 127.41 *(pha xung ~548 req/s)* |

### 1.2. Chi tiết theo từng API

| API (Endpoint) | Kịch bản | Samples | Errors | Error % | Avg (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1. POST Login** (`POST /api/login`) | Load | 689 | 0 | 0.00% | 3.01 | 5.00 | 9.00 | 205.00 | 3.87 |
| | Stress | 9,565 | 1,578 | **16.50%** | 4.84 | 12.00 | 32.00 | 327.00 | 40.02 |
| | Spike | 5,066 | 834 | **16.46%** | **110.19** | **191.65** | **307.31** | 581.00 | 43.03 |
| **2. GET Search Products** (`GET /api/products?search=`) | Load | 680 | 0 | 0.00% | 2.04 | 4.00 | 6.00 | 10.00 | 3.85 |
| | Stress | 9,522 | 0 | **0.00%** | 4.41 | 11.00 | 35.77 | 323.00 | 39.97 |
| | Spike | 5,011 | 0 | **0.00%** | **104.88** | **182.00** | **277.28** | 595.00 | 43.04 |
| **3. POST Checkout** (`POST /api/checkout`) | Load | 672 | 0 | 0.00% | 10.54 | 14.00 | 66.14 | 270.00 | 3.85 |
| | Stress | 9,482 | 1,563 | **16.48%** | 8.99 | 18.00 | 38.00 | 323.00 | 39.94 |
| | Spike | 4,969 | 816 | **16.42%** | **98.98** | **181.50** | **262.30** | **597.00** | 43.03 |

### 1.3. Thống kê phân bố mã lỗi từ Raw `.jtl`

| File log `.jtl` | API gặp lỗi | HTTP Code | Số lượng | Tỷ trọng trong tổng lỗi |
| --- | --- | :---: | ---: | ---: |
| `23120273_Load_20261130.jtl` | *(Không có)* | — | 0 | 0% |
| `23120273_Stress_20261130.jtl` | `1. POST Login` | `401 Unauthorized` | 18 | 0.57% |
| | `1. POST Login` | `403 Forbidden` | 1,560 | 49.67% |
| | `3. POST Checkout` | `403 Forbidden` | 1,563 | 49.76% |
| `23120273_Spike_20261130.jtl` | `1. POST Login` | `401 Unauthorized` | 10 | 0.61% |
| | `1. POST Login` | `403 Forbidden` | 824 | 49.94% |
| | `3. POST Checkout` | `403 Forbidden` | 816 | 49.45% |

> **Nhận xét quan trọng:** Cả 3 bài chạy ghi nhận **0 lỗi HTTP 500 (`SQLITE_BUSY` / Server Crash)** và **0 lỗi kết nối/timeout**. Toàn bộ 100% lỗi trong Stress và Spike đều là `401` và `403`.

---

## 2. Phân Tích Nguyên Nhân Gốc Rễ (Root Cause Analysis) Của Tỷ Lệ Lỗi ~11%

Tỷ lệ lỗi gần như trùng khớp giữa Stress (`10.99%`) và Spike (`10.97%`) **không phải do sập hệ thống hay quá tải SQLite**, mà bắt nguồn từ **chuỗi 4 nguyên nhân liên kết trực tiếp giữa dữ liệu test, mã nguồn `backend/server.js`, và cấu hình JMeter**:

1. **Dữ liệu `performance/data/users_stress.csv` chứa 2 dòng sai mật khẩu trùng với tài khoản hợp lệ:**
   - File có tổng cộng **24 dòng dữ liệu** (không tính header): 22 tài khoản đúng mật khẩu (`test`, `admin`, `user1`–`user20`) và 2 dòng sai mật khẩu ở cuối (`user1@eshop.com,WrongPass123!`, `user2@eshop.com,WrongPass123!`).
   - Do đó, 2 tài khoản `user1` và `user2` chiếm **4/24 dòng (`16.67%`)** lưu lượng đăng nhập (2 dòng đúng + 2 dòng sai).
2. **Cơ chế Account Lockout (kèm bug tăng bộ đếm `+2`) trong `backend/server.js` (dòng 40–64):**
   ```js
   if (user.locked_until && new Date() < new Date(user.locked_until)) {
     return res.status(403).json({ error: "Tài khoản đã bị khóa. Vui lòng thử lại sau." });
   }
   ...
   const newAttempts = user.login_attempts + 2; // Lỗi nghiệp vụ: cộng +2 thay vì +1
   if (newAttempts >= 3) {
     lockedUntil = new Date(Date.now() + 180000).toISOString(); // Khóa 180 giây (3 phút)
   }
   ```
   - Vì bộ đếm cộng `+2` mỗi lần sai, chỉ cần **2 lần đọc dòng `WrongPass123!`** (gây ra nhóm nhỏ lỗi `401`: 18 lần ở Stress, 10 lần ở Spike), cả `user1@eshop.com` và `user2@eshop.com` lập tức bị khóa suốt **180 giây**.
   - Trong suốt thời gian bị khóa, **mọi request đăng nhập của `user1` và `user2` — kể cả dòng có mật khẩu ĐÚNG** — đều bị trả về **HTTP 403 Forbidden**. Vì vậy tỷ lệ lỗi của `1. POST Login` hội tụ ngay về **`16.50%` (Stress)** và **`16.46%` (Spike)** — khớp sát với lý thuyết `4/24 = 16.67%`.
3. **Lỗi lan truyền (Cascading Failure) từ `Login` sang `Checkout` do cấu hình `on_sample_error = continue`:**
   - Khi `1. POST Login` trả về `401`/`403`, response không có trường `$.token`, khiến `JSON Extractor` gán giá trị mặc định `token = NOT_FOUND`.
   - Do Thread Group cấu hình `on_sample_error = continue`, Virtual User tiếp tục chạy:
     - `2. GET Search Products`: là endpoint công khai (không gọi `authenticateToken`) → **0.00% lỗi**.
     - `3. POST Checkout`: gửi header `Authorization: Bearer NOT_FOUND`. Middleware `authenticateToken` (`backend/server.js`, dòng 100–110) chạy `jwt.verify("NOT_FOUND", SECRET_KEY)` bị lỗi và trả **HTTP 403 Forbidden**.
   - Điều này khiến `3. POST Checkout` chịu đúng tỷ lệ lỗi tương đương Login: **`16.48%`** (1,563 lỗi 403 ở Stress) và **`16.42%`** (816 lỗi 403 ở Spike).
4. **Hội tụ toán học về ~11% trên tổng toàn luồng:**
   - Trung bình cộng tỷ lệ lỗi của 3 API: `(16.67% + 0% + 16.67%) / 3 = 11.11%`, giải thích chính xác kết quả đo thực tế **`10.99%`** (Stress) và **`10.97%`** (Spike).

---

## 3. Đánh Giá Nút Cổ Chai Hiệu Năng (Bottleneck) & Giải Thích Nhảy Vọt Độ Trễ Ở Spike Test

### 3.1. Nút cổ chai theo từng API (đối chiếu `backend/server.js` & `backend/database.js`)

| API | Đặc điểm xử lý trong `server.js` | Đánh giá nút cổ chai thực tế |
| --- | --- | --- |
| **1. POST Login** (`POST /api/login`) | `SELECT * FROM users WHERE email = ?` (không có index trên `email`) → so sánh mật khẩu plaintext → **luôn gọi `UPDATE users SET login_attempts = 0, locked_until = NULL`** kể cả khi đăng nhập thành công (`server.js:47–50`) → ký JWT (`jwt.sign`). | Ở Load nhẹ (`Avg 3.01 ms`, `p95 5 ms`) vì không dùng bcrypt và bảng `users` ít bản ghi. Tuy nhiên đây là **tác nhân nhân đôi áp lực ghi (write amplification)** lên SQLite: cứ 1 vòng E2E phát sinh tới 2 thao tác ghi (`UPDATE users` + `INSERT orders`). Tại pha Spike, Login có **Avg cao nhất (`110.19 ms`) và p99 cao nhất (`307.31 ms`)**. |
| **2. GET Search Products** (`GET /api/products?search=`) | `SELECT * FROM products WHERE name LIKE '%${searchQuery}%'` (`server.js:144`). | Nhanh nhất ở Load (`Avg 2.04 ms`, `Max 10 ms`) vì chỉ đọc và bảng `products` rất nhỏ. Tuy nhiên: (1) `LIKE '%...%'` ép **full table scan**, sẽ suy giảm tuyến tính khi dữ liệu phình lớn; (2) tồn tại **lỗ hổng SQL Injection** do nối chuỗi trực tiếp; (3) khi SQLite bị khóa ghi hàng loạt ở Spike, các truy vấn đọc vẫn phải chờ hàng đợi, đẩy Avg tăng lên **`104.88 ms`**. |
| **3. POST Checkout** (`POST /api/checkout`) | Middleware `jwt.verify` → `INSERT INTO orders (...) VALUES (...)` (`server.js:301–308`). | **API tốn I/O đĩa nhất ở tải bình thường**: ở Load Test có `Avg 10.54 ms`, `p95 14 ms`, `p99 66.14 ms` (chậm gấp ~3.5× Login và ~5× Search) do SQLite ở chế độ journal mặc định (`DELETE` mode) phải khóa file và thực hiện `fsync` cho từng giao dịch `INSERT`. *(Đáng chú ý: ở Stress Test, Avg của Checkout giảm nhẹ xuống `8.99 ms` vì `16.48%` request thất bại sớm ngay tại `jwt.verify` với thời gian ~1ms mà không chạm tới SQLite.)* |

### 3.2. Giải thích sự nhảy vọt độ trễ ở Spike Test (Avg tăng ~17×, p95 tăng ~11.6×)

Phân tách raw log `23120273_Spike_20261130.jtl` theo đúng 3 pha thời gian của kịch bản cho thấy bức tranh rất rõ:

| Pha thời gian (Spike Test) | Số VU hoạt động | Samples | Throughput ước tính | Avg (ms) | p95 (ms) | p99 (ms) | Max (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Pha 1: Baseline (0–30s)** | 15 VU (Think 1–2s) | 710 | ~23.7 req/s | 6.40 | 17 | 26 | 38 |
| **Pha 2: Spike (30–55s)** | **145 VU** (+130 VU trong 5s, Think 0–0.2s) | **13,706** | **~548.2 req/s** | **114.43** | **188** | **301** | **597** |
| **Pha 3: Recovery (55–120s)** | 15 VU (Think 1–2s) | 630 | ~9.7 req/s | **4.18** | **16** | **22** | **26** |

**Tại sao Stress (120 VU) có Avg chỉ `6.07 ms` trong khi Spike (145 VU) vọt lên `104.72 ms` (riêng pha xung `114.43 ms`)?**

1. **Cường độ đến (Arrival Rate) cao gấp ~4.6 lần Stress:** Stress tăng tải chậm trong 120s và có think-time trung bình `750 ms` → lưu lượng chỉ đạt `~119.5 req/s`. Ngược lại, Spike kích hoạt `130 VU` trong `5s` với think-time gần bằng 0 (`0–200 ms`, trung bình `100 ms`), tạo luồng xung thực tế **`~548 req/s`** dồn vào cùng một cửa sổ 25 giây.
2. **Hiệu ứng xếp hàng (Queueing Delay) tại 3 nút cổ chai nối tiếp nhau:**
   - **Event Loop đơn luồng của Node.js:** Một tiến trình `node.exe` duy nhất phải xử lý đồng thời parse JSON (`body-parser`), ký/xác thực JWT đồng bộ (`jwt.sign` / `jwt.verify`) và điều phối hàng trăm kết nối HTTP.
   - **`libuv` Thread Pool mặc định chỉ có 4 luồng:** Thư viện `sqlite3` đẩy các tác vụ I/O DB vào thread pool 4 luồng của `libuv`. Khi >500 req/s đổ tới (trong đó 2/3 là ghi DB), phần lớn request bị ứ đọng trong hàng đợi chờ thread rảnh.
   - **Khóa file tuần tự của SQLite (`DELETE` journal mode, không có WAL):** Mọi thao tác ghi (`UPDATE users` ở Login và `INSERT orders` ở Checkout) khóa độc quyền file `database.sqlite`, chặn cả các truy vấn đọc (`GET /api/products`). Chính vì độ trễ chủ yếu đến từ **thời gian chờ hàng đợi chung** thay vì thời gian thực thi riêng lẻ, cả 3 API đều nhảy đồng loạt lên mốc `~99–110 ms` ở Spike Test.
3. **Đánh giá khả năng phục hồi (Recovery):** Ngay sau khi pha xung kết thúc tại giây 55, độ trễ ở Pha 3 tụt ngay về `Avg 4.18 ms`, `p95 16 ms`, `Max 26 ms` (thậm chí tốt hơn Pha 1 do V8 JIT và OS page cache đã nóng). Điều này chứng minh SUT **có khả năng tự phục hồi tốt**, không bị kẹt lock hay rò rỉ tài nguyên sau cú sốc tải.

---

## 4. Đề Xuất Giải Pháp Tối Ưu Hóa & Ngưỡng Hiệu Năng

### 4.1. Tối ưu trực tiếp cho SQLite (`backend/database.js`)

1. **Bật chế độ WAL (Write-Ahead Logging) và cấu hình `PRAGMA` ngay khi kết nối DB:**
   ```js
   db.serialize(() => {
     db.run("PRAGMA journal_mode = WAL;");
     db.run("PRAGMA synchronous = NORMAL;");
     db.run("PRAGMA busy_timeout = 5000;");
     db.run("PRAGMA cache_size = -16000;"); // ~16MB page cache
   });
   ```
   - *Tác dụng:* Cho phép truy vấn đọc (`GET /api/products`) chạy song song không bị chặn bởi truy vấn ghi (`POST /api/login`, `POST /api/checkout`), giảm đáng kể chi phí `fsync` mỗi lệnh `INSERT/UPDATE` và phòng ngừa lỗi `SQLITE_BUSY` khi tăng tải cao hơn nữa.
2. **Bổ sung Database Indexes cho các cột truy vấn tần suất cao:**
   ```sql
   CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);
   CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
   CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
   ```
   - *Tác dụng:* Loại bỏ full table scan khi đăng nhập theo `email` và khi tra cứu lịch sử đơn hàng; về lâu dài khi bảng `products` lớn, nên dùng **SQLite FTS5** thay cho `LIKE '%keyword%'`.

### 4.2. Tối ưu mã nguồn & sửa lỗi trong `backend/server.js`

3. **Loại bỏ lệnh `UPDATE` thừa trong `POST /api/login` (`server.js:46–52`) & sửa bug khóa tài khoản (`server.js:54`):**
   - Chỉ thực hiện `UPDATE users SET login_attempts = 0, locked_until = NULL` **khi `user.login_attempts > 0 || user.locked_until !== null`**. Với 100% người dùng đăng nhập đúng liên tiếp, cải tiến này **cắt giảm ~50% tổng số lệnh ghi xuống SQLite** trong luồng E2E!
   - Sửa `const newAttempts = user.login_attempts + 2;` thành `+ 1` để khớp đúng đặc tả FR-02 (khóa sau 3 lần sai), và thêm callback xử lý lỗi `(err) => { ... }` cho mọi lệnh `db.run`.
4. **Sửa lỗ hổng SQL Injection & thêm bộ nhớ đệm (Cache) cho `GET /api/products` (`server.js:141–157`):**
   - Dùng parameterized query: `db.all("SELECT * FROM products WHERE name LIKE ?", [\`%\${searchQuery}%\`], ...)`.
   - Áp dụng **in-memory cache** (ví dụ `Map` / `node-cache` với TTL 30–60s, tự xóa cache khi Admin thêm/sửa/xóa sản phẩm) cho `GET /api/products` để giảm áp lực đọc DB xuống gần 0 trong các đợt Spike/Flash Sale.
5. **Chuyển `jwt.sign` / `jwt.verify` sang bất đồng bộ hoặc giảm tải Event Loop + thêm Rate Limiting:**
   - Thêm `express-rate-limit` cho `/api/login` để chặn tấn công brute-force mà không đẩy toàn bộ lưu lượng xấu xuống DB.
   - Bổ sung tham số `expiresIn` khi gọi `jwt.sign(...)` để bảo mật token.

### 4.3. Tối ưu kiến trúc khi mở rộng (Scaling)

6. **Tăng `UV_THREADPOOL_SIZE` (ngắn hạn) hoặc chuyển sang PostgreSQL + Connection Pool (dài hạn):**
   - Trên môi trường hiện tại dùng `node-sqlite3`, đặt biến môi trường `UV_THREADPOOL_SIZE=16` giúp giảm nghẽn hàng đợi `libuv` cho các thao tác đọc song song sau khi bật WAL.
   - Khi hệ thống vượt ngưỡng tải ghi của một file SQLite duy nhất (ví dụ >500–1000 write req/s), cần chuyển sang **PostgreSQL / MySQL có Connection Pool** kết hợp chạy Node.js đa tiến trình (**PM2 cluster mode** / container replicas sau reverse proxy).

### 4.4. Đề xuất ngưỡng hiệu năng (Performance Thresholds / SLA) cho EShop Local

| Kịch bản | Ngưỡng p95 đề xuất | Ngưỡng p99 đề xuất | Ngưỡng Error Rate (HTTP 5xx / hệ thống) | Đánh giá kết quả hiện tại |
| --- | :---: | :---: | :---: | --- |
| **Load (25 VU)** | < 50 ms | < 100 ms | 0.00% | **Đạt** (`p95 = 12 ms`, `0%` lỗi) |
| **Stress (120 VU)** | < 100 ms | < 200 ms | < 1% *(không tính lỗi 401/403 cố ý từ dữ liệu lockout)* | **Đạt về latency** (`p95 = 16 ms`, `0` lỗi 5xx), cần chú thích rõ lỗi lockout |
| **Spike (15 + 130 VU)** | < 250 ms | < 400 ms | < 1% *(không tính lỗi 401/403 cố ý)*; Recovery p95 < 30 ms | **Đạt** (`p95 = 185 ms`, Recovery `p95 = 16 ms`) |
