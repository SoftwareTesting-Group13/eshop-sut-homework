# Task 2 — Báo Cáo Phân Tích Hiệu Năng Hoàn Chỉnh (Sau Human Review)

> **Hệ thống kiểm thử (SUT):** EShop Backend (`Node.js + Express + SQLite`, `http://localhost:3000`)  
> **Nguồn dữ liệu kiểm chứng:**
> - Báo cáo tổng hợp: `performance/reports/23120273_{Load,Stress,Spike}_20261130_html/statistics.json`
> - Nhật ký thô (raw logs): `performance/results/23120273_{Load,Stress,Spike}_20261130.jtl`
> - Dữ liệu kiểm thử & mã nguồn: `performance/data/users_stress.csv`, `backend/server.js`, `backend/database.js`
> - Bằng chứng tài nguyên hệ thống: Windows Task Manager (`node.exe`) ghi nhận trong quá trình chạy thực tế
> - Bản nháp AI trước review: `docs/Task2_AI_Draft_Analysis.md`

---

## 1. Bảng So Sánh Chi Tiết Chỉ Số Của 3 Kịch Bản

*(Trong `statistics.json` của Apache JMeter 5.6.3: `pct1ResTime` = p90, `pct2ResTime` = **p95**, `pct3ResTime` = **p99**.)*

### 1.1. Tổng hợp toàn luồng (Total)

| Kịch bản | Cấu hình tải | Samples | Errors | Error % | Avg (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Load Test** | 25 VU, Ramp-up 30s, 180s, Think 1–3s | 2,041 | 0 | **0.00%** | 5.17 | 12.00 | 15.00 | 270.00 | 11.44 |
| **Stress Test** | 120 VU, Ramp-up 120s, 240s, Think 0.5–1s | 28,569 | 3,141 | **10.99%** | 6.07 | 16.00 | 50.00 | 327.00 | 119.53 |
| **Spike Test** | Baseline 15 VU (120s) + Spike 130 VU (Delay 30s, 25s, Think 0–0.2s) | 15,046 | 1,650 | **10.97%** | **104.72** | **185.00** | **276.12** | **597.00** | 127.41 *(pha xung thực tế 566.19 req/s)* |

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

> **Xác nhận từ raw logs:** Cả 3 kịch bản có **0 lỗi HTTP 500 (`SQLITE_BUSY` / Server Crash)** và **0 lỗi timeout/kết nối**. 100% lỗi trong Stress và Spike là `401` và `403`.

---

## 2. Phân Tích Nguyên Nhân Gốc Rễ (Root Cause Analysis) Của Tỷ Lệ Lỗi ~11% & Lỗi Race Condition (TOCTOU)

### 2.1. Chuỗi nguyên nhân dẫn tới tỷ lệ lỗi tổng ~11%

1. **Cấu trúc dữ liệu `performance/data/users_stress.csv`:**
   - Gồm **24 dòng dữ liệu** (22 dòng đúng mật khẩu + 2 dòng sai mật khẩu cho chính `user1@eshop.com` và `user2@eshop.com`).
   - Do đó, `user1` và `user2` chiếm **4/24 dòng (`16.67%`)** lưu lượng đăng nhập.
2. **Cơ chế Account Lockout (kèm bug tăng bộ đếm `+2`) trong `backend/server.js` (dòng 40–64):**
   - Mỗi lần đăng nhập sai cộng `login_attempts + 2` (thay vì `+1`) và khóa tài khoản trong **180 giây (3 phút)** khi `newAttempts >= 3` — tức chỉ sau **2 lần sai liên tiếp** tài khoản đã bị khóa.
   - Khi `user1` và `user2` bị khóa (`locked_until > now`), **cả 4/24 dòng** (kể cả 2 dòng mật khẩu đúng) đều nhận **HTTP 403 Forbidden** → tỷ lệ lỗi `1. POST Login` hội tụ về **`16.50%` (Stress)** và **`16.46%` (Spike)** (sát với lý thuyết `4/24 = 16.67%`).
3. **Lỗi lan truyền (Cascading Failure) sang `3. POST Checkout`:**
   - Khi Login thất bại (`401`/`403`), `JSON Extractor` gán `token = NOT_FOUND`. Vì `on_sample_error = continue`, luồng vẫn chạy `2. GET Search Products` (public → **0% lỗi**) và gửi `3. POST Checkout` với `Authorization: Bearer NOT_FOUND` → middleware `authenticateToken` (`server.js:100–110`) trả **HTTP 403 Forbidden** (`16.48%` ở Stress, `16.42%` ở Spike).
   - Trung bình 3 API: `(16.67% + 0% + 16.67%) / 3 = 11.11%`, khớp sát thực đo **`10.99%`** (Stress) và **`10.97%`** (Spike).

### 2.2. Phát hiện lỗi Race Condition (TOCTOU) trong `POST /api/login` *(Bổ sung sau Human Review)*

Theo mô hình thực thi tuần tự lý tưởng với 2 tài khoản bị sai mật khẩu và thời gian khóa `180s`, kịch bản **Spike Test (tổng thời lượng 120s < 180s)** chỉ nên phát sinh **tối đa 4 lỗi `401`** (2 lần sai cho `user1` + 2 lần sai cho `user2` rồi bị khóa cứng đến hết bài test). Tuy nhiên, dữ liệu raw `.jtl` ghi nhận tới **10 lỗi `401` trong Spike Test** và **18 lỗi `401` trong Stress Test**.

Đối chiếu timestamp từng lỗi `401` trong raw `.jtl` và mã nguồn `backend/server.js:35–65` chỉ ra **2 cơ chế phối hợp**, trong đó trọng tâm là **lỗ hổng Race Condition (TOCTOU — Time-of-Check to Time-of-Use)**:

1. **Lỗ hổng TOCTOU không nguyên tử (Non-atomic Check-then-Act) trong `POST /api/login`:**
   - Mã nguồn thực hiện tách rời `SELECT * FROM users WHERE email = ?` (kiểm tra `locked_until` và đọc `user.login_attempts` trong RAM JS) rồi mới gọi `db.run("UPDATE users SET login_attempts = ?, locked_until = ? ...")` bất đồng bộ mà **không bọc trong transaction / không dùng câu lệnh `UPDATE` nguyên tử**.
   - Khi nhiều Virtual Users cùng gửi yêu cầu đăng nhập sai ở mật độ cao, nhiều request đồng thời đọc cùng trạng thái cũ (`locked_until = NULL`, `login_attempts = 0` hoặc `2`) trước khi lệnh `UPDATE` khóa tài khoản kịp ghi xong vào SQLite.
   - **Bằng chứng trực tiếp từ raw `.jtl`:**
     - **Spike Test (`23120273_Spike_20261130.jtl`):** Ngay khi Thread Group 2 (130 VU) bùng phát, có **4 lỗi `401` liên tiếp chỉ trong 748 ms**: `t=+28.678s` (thread `2-15`), `t=+29.017s` (`2-11`), `t=+29.311s` (`2-31`), `t=+29.426s` (`2-2`) trước khi trạng thái khóa kịp có hiệu lực toàn bộ.
     - **Stress Test (`23120273_Stress_20261130.jtl`):** Sau khi hết chu kỳ khóa 180s, xuất hiện cụm **6 lỗi `401`** từ `t=+198.817s` đến `+209.101s`, trong đó có cặp request chỉ cách nhau **24 ms** (`t=+198.817s` bởi thread `1-29` và `t=+198.841s` bởi thread `1-95`) cùng vượt qua bước kiểm tra khóa.
2. **Tác động cộng hưởng từ dữ liệu CSV xen kẽ (Interleaved Reset):**
   - Trong giai đoạn tải thấp đầu bài chạy (`0–28s` ở Spike có 6 lỗi `401` tại `+8.29s/+8.67s`, `+16.09s/+16.59s`, `+23.11s/+23.84s`), mỗi lần dòng `WrongPass123!` nâng `login_attempts` từ `0 → 2` (chưa đạt `>= 3`), nhưng ngay vòng lặp sau một VU khác đọc trúng dòng mật khẩu ĐÚNG của `user1`/`user2` lại chạy `UPDATE users SET login_attempts = 0` (`server.js:48`), xóa bộ đếm trước khi lần sai thứ 2 kịp tới — cho đến khi tải tăng mạnh làm các lượt sai đè lên nhau (và kích hoạt TOCTOU).

> **Hệ quả bảo mật:** Lỗi TOCTOU trong `POST /api/login` cho phép kẻ tấn công gửi đồng thời nhiều request brute-force song song để vượt quá ngưỡng giới hạn thử mật khẩu trước khi tài khoản bị khóa.

---

## 3. Đánh Giá Nút Cổ Chai Hiệu Năng, Phân Tách Chính Xác Pha Spike & Cảnh Báo Tài Nguyên RAM

### 3.1. Nút cổ chai theo từng API

| API | Xử lý trong `backend/server.js` | Nút cổ chai & tác động thực tế |
| --- | --- | --- |
| **1. POST Login** | `SELECT * FROM users WHERE email = ?` (chưa có index) → so sánh plaintext → **luôn chạy `UPDATE users SET login_attempts = 0, locked_until = NULL`** kể cả khi đăng nhập hợp lệ (`server.js:47–50`) → `jwt.sign`. | Gây **write amplification** (nhân đôi số lệnh ghi xuống SQLite trong mỗi chu kỳ E2E). Tại pha xung Spike, Login có **Avg cao nhất (`110.19 ms`) và p99 cao nhất (`307.31 ms`)**. |
| **2. GET Search Products** | `SELECT * FROM products WHERE name LIKE '%${searchQuery}%'` (`server.js:144`). | Nhanh nhất ở Load (`Avg 2.04 ms`, `Max 10 ms`) do bảng `products` nhỏ. Tuy nhiên dùng `LIKE '%...%'` (full table scan), dính **SQL Injection**, và vẫn bị chậm dây chuyền lên `Avg 104.88 ms` ở Spike do chờ khóa file SQLite / hàng đợi chung. |
| **3. POST Checkout** | `jwt.verify` → `INSERT INTO orders (...)` (`server.js:301–308`). | Nặng I/O đĩa nhất ở tải bình thường (`Load Avg 10.54 ms`, `p95 14 ms`, `p99 66.14 ms`) do SQLite chế độ journal mặc định (`DELETE`) phải khóa file và `fsync` cho từng lệnh `INSERT`. *(Ở Stress, Avg giảm còn `8.99 ms` do `16.48%` request fail sớm ở bước `jwt.verify` mà không chạm SQLite.)* |

### 3.2. Phân tách chính xác 3 pha Spike Test theo `threadName` và mốc kích hoạt thực tế *(Đã hiệu chỉnh lỗi Window Misalignment)*

> **Hiệu chỉnh từ bản nháp AI:** Bản nháp trước cắt Pha 1 theo mốc `min(timeStamp) + 30s`, nhưng do Thread Group 1 có `UniformRandomTimer` (1000–2000ms) chờ trước request đầu tiên, `min(timeStamp)` (`1796055870885`) bị trễ **`~1.86s`** so với đồng hồ Test Plan. Vì vậy Thread Group 2 (Startup Delay `30s`) thực tế bắn phát đầu tiên tại **`t0 + 28.142s`**. Cắt tại `+30.0s` làm trộn ~462 mẫu của pha Spike vào Pha 1 (`710 samples`, `23.7 req/s`). Dưới đây là số liệu **đã hiệu chỉnh chính xác** bằng `threadName` và đúng mốc thời gian `tSpikeStart = t0 + 28.142s`, `tSpikeEnd = t0 + 53.133s`:

#### Bảng 3.2a — Phân tách theo 3 pha thời gian thực tế

| Pha thời gian (theo đồng hồ `.jtl` tính từ `t0`) | Thành phần VU | Thời lượng | Samples | Throughput (req/s) | Avg (ms) | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Pha 1: Pre-Spike Baseline** (`0s → +28.14s`) | Chỉ TG1 (15 VU) | 28.14 s | **248** | **8.81** | **4.50** | 2 | **12** | 14 | 38 |
| **Pha 2: Active Spike** (`+28.14s → +53.13s`) | TG1 (15) + TG2 (130) | 24.99 s | **14,149** | **566.19** | **111.05** | 110 | **187** | 284 | 597 |
| **Pha 3: Recovery** (`+53.13s → +118.08s`) | Chỉ TG1 (15 VU) | 64.95 s | **649** | **9.99** | **4.84** | 2 | **17** | 22 | 163* |

*\*Lưu ý Pha 3: `Max = 163 ms` rơi vào vài request đầu ngay sau giây `+53.13s` khi hàng đợi cuối pha Spike vừa kịp xả xong; 95% request phục hồi hoàn toàn về `≤ 17 ms`.*

#### Bảng 3.2b — Phân tách riêng theo `threadName` (Đo trực tiếp tác động lên người dùng bình thường)

| Nhóm Thread (`threadName`) | Phạm vi thời gian | Samples | Throughput (req/s) | Avg (ms) | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **TG1 – Baseline (Toàn bộ bài chạy)** | 118.08 s | 1,134 | 9.60 | 27.11 | 2 | 140 | 190 | 577 |
| **TG1 – Baseline (Riêng trong pha Spike 25s)** | 24.99 s | **237** | 9.48 | **111.75** | 107 | **190** | **500** | 577 |
| **TG2 – Spike (130 VU)** | 24.99 s | **13,912** | **556.70** | **111.04** | 110 | **187** | 282 | 597 |

**Nhận định cốt lõi:**
- Số liệu Pha 1 (`248 samples`, `8.81 req/s`, `Avg 4.50 ms`, `p95 12 ms`) hoàn toàn phù hợp lý thuyết cho 15 VU có Think-time 1–2s (mỗi VU ~0.6–0.7 req/s → 15 VU ≈ 9–10 req/s).
- Khi TG2 (130 VU, Think-time 0–200ms) đẩy tải tức thời lên **`566.19 req/s`** (gấp ~4.7× Stress Test `119.53 req/s`), nút cổ chai hàng đợi tại Event Loop đơn luồng + khóa ghi toàn file của SQLite (`journal_mode = DELETE`) làm độ trễ của **chính nhóm người dùng bình thường (TG1)** tăng vọt **~24.8 lần** (Avg từ `4.50 ms` lên `111.75 ms`, p99 lên `500 ms`).

### 3.3. Giám sát tài nguyên & Nghi vấn rò rỉ bộ nhớ (Memory Retention / Leak Risk) *(Khắc phục lỗi Resource Blindness của bản nháp AI)*

- **Bằng chứng thực tế từ Windows Task Manager:** Quá trình theo dõi tiến trình `node.exe` trong lúc thực thi cho thấy mức tiêu thụ RAM tăng từ **`21.7 MB`** (trước test) lên tới **`143.5 MB`** (tăng **~6.6 lần**, tương đương `+121.8 MB`) sau Stress Test, và **không tự giải phóng về mức nền sau khi dừng hoàn toàn tải JMeter**.
- **Vì sao không thể kết luận "không có rò rỉ tài nguyên" chỉ dựa vào độ trễ Pha 3 (`4.84 ms`)?**
  - Độ trễ phản hồi phục hồi nhanh chỉ xác nhận **hàng đợi CPU / I/O lock đã được xả**, hoàn toàn **không đồng nghĩa bộ nhớ Heap/Native đã được thu hồi**.
  - Các nguồn giữ/rò rỉ bộ nhớ tiềm ẩn cần kiểm chứng trong mã nguồn `backend/server.js`:
    1. **Biến toàn cục `const userCarts = {};` (`server.js:14`):** Lưu trữ giỏ hàng trực tiếp trên RAM vô thời hạn (không có TTL, không xóa sau `POST /api/checkout`, không giới hạn dung lượng) — nếu luồng thực tế có thêm bước `POST /api/cart` với nhiều user, đây là nguồn memory leak chắc chắn.
    2. **V8 Heap retention & `sqlite3` native statement/buffer allocation:** Sau các đợt tạo ~28,569 request/SQLite callback liên tiếp, V8 thường giữ lại vùng nhớ đã cấp phát (high-water mark) hoặc tích tụ các object/closure chờ Full GC.
- **Kết luận hành động:** Cần chạy **Endurance / Soak Test (10–15 phút ở tải ổn định)** kèm theo dõi định kỳ `process.memoryUsage()` (`rss`, `heapUsed`, `external`) và Task Manager để phân biệt rõ giữa **V8 heap retention bình thường** (đồ thị RAM đi ngang sau khi đạt trần) với **Memory Leak thực sự** (đồ thị RAM tăng tuyến tính không dừng cho đến OOM).

---

## 4. Đề Xuất Giải Pháp Tối Ưu Hóa (Đã Thẩm Định) & Đánh Giá Ngưỡng Hiệu Năng

### 4.1. Thẩm định các giải pháp tối ưu cho `backend/server.js` và SQLite

| STT | Giải pháp tối ưu | Phân loại thẩm định | Lý giải kỹ thuật chi tiết |
| :---: | --- | :---: | --- |
| **1** | **Bật SQLite WAL + `synchronous=NORMAL` + `busy_timeout=5000`** (`backend/database.js`) | **Khả thi (Ưu tiên cao)** | Cho phép truy vấn đọc (`GET /api/products`) chạy song song không bị chặn bởi truy vấn ghi (`Login`, `Checkout`), giảm chi phí `fsync` mỗi transaction và phòng ngừa `SQLITE_BUSY` khi tải tăng cao hơn. |
| **2** | **Sửa lỗi logic + loại bỏ `UPDATE` thừa + chống TOCTOU trong `POST /api/login`** (`server.js:35–65`) | **Khả thi (Ưu tiên cao)** | (a) Chỉ chạy `UPDATE users SET login_attempts = 0, locked_until = NULL` khi `user.login_attempts > 0 \|\| user.locked_until !== null` → cắt giảm ~50% lệnh ghi SQLite trên luồng E2E hợp lệ; (b) sửa `+2` → `+1` khớp đặc tả FR-02; (c) xử lý nguyên tử (`UPDATE users SET login_attempts = login_attempts + 1, locked_until = CASE WHEN login_attempts + 1 >= 3 THEN ? ELSE locked_until END WHERE id = ?`) để triệt tiêu lỗi Race Condition TOCTOU; (d) thêm callback kiểm tra lỗi cho `db.run`. |
| **3** | **Tạo Index cho `users(email)` và `orders(user_id)`** (`backend/database.js`) | **Khả thi (Ưu tiên trung bình)** | `CREATE UNIQUE INDEX idx_users_email ON users(email);` và `CREATE INDEX idx_orders_user_id ON orders(user_id);` giúp tránh full table scan khi bảng phình lớn. Với tìm kiếm `LIKE '%keyword%'` ở quy mô lớn cần **SQLite FTS5**. |
| **4** | **Sửa SQL Injection & thêm Bounded LRU Cache (+ TTL) cho `GET /api/products`** (`server.js:141–157`) | **Khả thi (Có điều kiện ràng buộc)** | Chuyển sang parameterized query `WHERE name LIKE ?`. Nếu cache kết quả tìm kiếm trên RAM, **bắt buộc dùng Bounded LRU Cache có giới hạn số entry tối đa (`max`) + TTL ngắn (30–60s) + xóa cache khi Admin cập nhật sản phẩm** *(không dùng `Map` không giới hạn kích thước vì sẽ tạo ra lỗ hổng rò rỉ RAM mới với các từ khóa tìm kiếm tùy biến)*. |
| **5** | **Thêm `express-rate-limit` & `expiresIn` cho JWT** | **Khả thi (Bảo mật + Ổn định)** | Hạn chế lưu lượng brute-force đẩy xuống DB ở `/api/login` và đảm bảo token có thời hạn hợp lệ. |
| **6** | **Nâng cấp kiến trúc (PostgreSQL + Connection Pool + Node Cluster/PM2)** | **Khả thi (Dài hạn khi scale)** | Phù hợp khi tải ghi vượt giới hạn single-writer của SQLite; không cần thiết ngay cho demo local nhưng là lộ trình mở rộng chuẩn xác. |
| **7** | **Tăng `UV_THREADPOOL_SIZE=16` để tăng song song trên `node-sqlite3`** | **Ảo giác / Không hiệu quả trên 1 kết nối SQLite** | **Đã loại bỏ sau Human Review:** Trong `backend/database.js`, ứng dụng chỉ khởi tạo **1 instance kết nối `db` duy nhất** (`new sqlite3.Database(dbPath)`). `node-sqlite3` tuần tự hóa hàng đợi lệnh trên cùng một kết nối đơn lẻ, và SQLite vốn chỉ cho 1 writer tại một thời điểm; do đó tăng `UV_THREADPOOL_SIZE` từ 4 lên 16 **không** giúp tăng song song truy vấn trên 1 kết nối DB duy nhất. |
| **8** | **Chuyển `jwt.sign` / `jwt.verify` sang async để giải quyết nút cổ chai Spike** | **Độ ưu tiên thấp / Chẩn đoán lệch trọng tâm** | **Đã điều chỉnh sau Human Review:** Với thuật toán HMAC-SHA256 (`HS256` mặc định của `jsonwebtoken`), `jwt.sign`/`verify` tốn dưới ~0.1–0.3 ms mỗi lệnh, **không phải nút cổ chai chính** so với tranh chấp khóa ghi và I/O `fsync` của SQLite (chiếm phần lớn trong độ trễ ~111 ms ở pha Spike). |

### 4.2. Ngưỡng hiệu năng (SLA) đề xuất & Đánh giá trạng thái hiện tại *(Đã hiệu chỉnh Mục 4.4)*

| Kịch bản | Ngưỡng p95 đề xuất | Ngưỡng p99 đề xuất | Ngưỡng lỗi hệ thống (HTTP 5xx / timeout) | Đánh giá kết quả thực đo hiện tại |
| --- | :---: | :---: | :---: | --- |
| **Load (25 VU)** | < 50 ms | < 100 ms | 0.00% | **Đạt** (`p95 = 12 ms`, `p99 = 15 ms`, `0%` lỗi). |
| **Stress (120 VU)** | < 100 ms | < 200 ms | < 1% *(tách riêng 401/403 cố ý từ dữ liệu lockout)* | **Chưa chạm điểm bão hòa / điểm gãy (Breaking Point):** Mặc dù đạt `p95 = 16 ms`, `0` lỗi 5xx ở 120 VU (~119.5 req/s), hệ thống vẫn còn dư địa xử lý và **chưa lộ điểm gãy thực sự**. Cần nâng tải **> 200 VU** hoặc giảm think-time xuống `0–200 ms` (tương đương mức >500 req/s như pha xung Spike) kết hợp theo dõi RAM để tìm chính xác breaking point của phần cứng. |
| **Spike (15 + 130 VU)** | < 250 ms | < 400 ms | < 1% *(tách riêng 401/403 cố ý)*; Recovery p95 < 30 ms | **Đạt về độ trễ & phục hồi hàng đợi** (Pha Spike `p95 = 187 ms`, Pha Recovery `p95 = 17 ms`), **cảnh báo cần kiểm chứng thêm về RAM** (`node.exe` tăng lên `143.5 MB` sau tải nặng). |

---

## 5. Tổng Kết 5 Điểm Hiệu Chỉnh Từ Human Review (Misinterpretation Hunt)

| # | Hạng mục lỗi của AI (ở `Task2_AI_Draft_Analysis.md`) | Loại lỗi | Giá trị / Bằng chứng đúng sau kiểm chứng |
| :-: | --- | --- | --- |
| 1 | Kết luận *"không có rò rỉ tài nguyên"* chỉ từ độ trễ Pha 3 (`4.18 ms`) | **Resource Blindness** *(Bỏ qua chỉ số hệ thống)* | Task Manager ghi nhận `node.exe` tăng RAM từ **`21.7 MB` → `143.5 MB`** sau Stress Test và chưa tự giải phóng sau khi dừng tải; cần Endurance/Soak Test và kiểm tra `userCarts` (`server.js:14`). |
| 2 | Chỉ quy lỗi `401` cho vài lượt đọc CSV đầu tiên, bỏ sót **Race Condition (TOCTOU)** | **Missed Concurrency Defect** | Spike (120s < 180s khóa) lý thuyết tuần tự chỉ có tối đa `4` lỗi `401` nhưng raw `.jtl` ghi nhận **`10` lỗi `401`** (4 lỗi trong `748 ms` đầu pha Spike); Stress ghi nhận **`18` lỗi `401`** (có cặp cách nhau **`24 ms`** tại `+198.817s` & `+198.841s`). |
| 3 | Tách Pha 1 Spike theo `min(timeStamp) + 30s` ra `710 samples` (`23.7 req/s`, Avg `6.40 ms`, p95 `17 ms`) | **Window Misalignment** *(Lỗi tính toán thống kê)* | `t0` bị trễ ~1.86s do Timer đầu tiên, làm mốc `+30s` nuốt ~1.86s đầu pha Spike (`tSpikeStart = t0 + 28.142s`). Giá trị đúng của Pha 1: **`248 samples`**, **`8.81 req/s`**, Avg **`4.50 ms`**, p95 **`12 ms`**; Pha 2: **`14,149 samples`**, **`566.19 req/s`**, Avg **`111.05 ms`**, p95 **`187 ms`**; Pha 3: **`649 samples`**, **`9.99 req/s`**, Avg **`4.84 ms`**, p95 **`17 ms`**, Max **`163 ms`**. |
| 4 | Đề xuất tối ưu thiếu chính xác (`UV_THREADPOOL_SIZE=16`, `jwt` async, cache `Map` không giới hạn) | **Hallucinated / Flawed Optimization** | (a) Loại bỏ `UV_THREADPOOL_SIZE=16` vì ứng dụng chỉ dùng 1 kết nối `db` `node-sqlite3`; (b) hạ ưu tiên `jwt` async vì không phải bottleneck chính; (c) bắt buộc **Bounded LRU Cache + TTL** cho `/api/products` để tránh tạo rò rỉ RAM mới. |
| 5 | Chấm Stress Test 120 VU là *"Đạt về latency"* mà không chỉ rõ chưa đạt mục tiêu tìm breaking point | **Goal Misinterpretation** | 120 VU (`p95 = 16 ms`, `0` lỗi 5xx) **chưa chạm điểm bão hòa/điểm gãy**; cần tăng tải `> 200 VU` hoặc giảm think-time để tìm giới hạn thực tế. |
