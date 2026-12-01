# AI Audit Report — HW05

I use AI tools for the following tasks,

---

## Interaction 001 — Đề xuất bảng thông số JMeter cho 3 kịch bản Load, Stress, Spike

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-11-30 16:52:00

### User Prompt

> Tôi đang làm bài tập Performance Testing bằng Apache JMeter trên máy local (Windows) cho backend EShop (Node.js + Express + SQLite, chạy tại http://localhost:3000).
>
> Luồng E2E của tôi gồm 3 API đại diện cho 3 nhóm endpoint:
>
> Auth-heavy (FR-02): POST /api/login — Body: {"email": "${email}", "password": "${password}"} (trả về JWT token, có cơ chế khóa tài khoản nếu đăng nhập sai nhiều lần).
>
> Read-heavy (FR-05): GET /api/products?search=${keyword} (trả về danh sách JSON sản phẩm).
>
> Transactional (FR-08): POST /api/checkout — Header: Authorization: Bearer ${token}, Body: {"total_amount": ${total_amount}, "shipping_address": "${shipping_address}"} (trả về orderId).
>
> Hãy đề xuất bảng thông số chi tiết (Number of Threads, Ramp-up Period, Duration/Loop Count, Think-time) cho 3 kịch bản: Load Test, Stress Test, và Spike Test. Giải thích ngắn gọn lý do chọn các thông số đó sao cho phù hợp với backend Node.js + SQLite chạy trên máy cá nhân.

### AI Output

#### 1. Bảng đề xuất thông số JMeter cho 3 kịch bản

| Thông số | Load Test (Tải bình thường) | Stress Test (Tải cực đại / tìm điểm gãy) | Spike Test (Tải đột biến) |
| --- | --- | --- | --- |
| **Mục tiêu** | Kiểm chứng độ ổn định ở tải vận hành kỳ vọng (baseline) | Đẩy tải vượt ngưỡng chịu đựng để tìm điểm bão hòa và điểm gãy | Kiểm tra khả năng chịu sốc tải đột ngột (flash sale) và phục hồi |
| **Number of Threads (VU)** | **25 VU** *(khoảng 20–30)* | **120 VU** *(khoảng 100–150)* | **150 VU** *(khoảng 150–200; có thể kèm Synchronizing Timer)* |
| **Ramp-up Period** | **30 giây** *(~0.8–1 VU/s)* | **60 giây** *(~2 VU/s)* | **5 giây** *(3–5s, tăng dựng đứng)* |
| **Duration / Loop Count** | **Duration: 180 giây (3 phút)**, Loop Count: *Infinite* (bật Scheduler) | **Duration: 240 giây (4 phút)**, Loop Count: *Infinite* (bật Scheduler) | **Duration: 60–90 giây** (Loop: *Infinite*) hoặc **Loop Count: 3–5** không dùng Scheduler |
| **Think-time (giữa các API)** | **1000 – 3000 ms** *(Uniform Random Timer: Offset 1000ms, Range 2000ms)* | **500 – 1000 ms** *(Uniform Random Timer: Offset 500ms, Range 500ms)* | **0 – 300 ms** *(Constant Timer 200ms hoặc 0ms tại đỉnh xung)* |
| **Lưu lượng ước tính** | ~8 – 15 req/s | ~40 – 90+ req/s | >100 req/s dồn dập trong vài giây đầu |

#### 2. Lý do lựa chọn thông số phù hợp với Node.js + Express + SQLite trên máy Windows local

1. **Đặc thù điểm nghẽn ghi của SQLite trong EShop:**
   - Trong `backend/server.js`, cả `POST /api/checkout` (`INSERT INTO orders`) và `POST /api/login` (`UPDATE users SET login_attempts = 0, locked_until = NULL`) đều ghi xuống SQLite, trong khi `backend/database.js` chạy chế độ journal mặc định (chưa bật WAL, chưa đặt `busy_timeout`).
   - Do SQLite khóa ghi ở mức file, mức **25 VU** với think-time **1–3s** ở **Load Test** dàn trải thao tác ghi để giữ hệ thống ổn định làm baseline, còn **120 VU** (think-time **0.5–1s**) ở **Stress Test** đủ kích hoạt tranh chấp khóa ghi (`SQLITE_BUSY`) và nghẽn hàng đợi `libuv` thread pool (mặc định 4 luồng).
2. **Bảo vệ máy cá nhân Windows khỏi nút cổ chai phía JMeter (Client-side bottleneck):**
   - Vì JMeter (JVM) và `node.exe` chạy chung CPU/RAM/Disk trên một máy Windows, giữ đỉnh tải ở **120–150 VU** (và chạy chế độ Non-GUI `jmeter -n -t ... -l ...`) tránh tình trạng JMeter tự chiếm cạn tài nguyên hoặc cạn cổng TCP Windows trước khi đo đúng giới hạn của backend.
3. **Phân tách rõ hành vi của Ramp-up và Duration giữa 3 kịch bản:**
   - **Load (Ramp-up 30s, Duration 180s):** Đủ dài để vượt qua giai đoạn warm-up của V8/JVM và thu mẫu đủ lớn cho p95/p99.
   - **Stress (Ramp-up 60s, Duration 240s):** Tăng tải từ từ giúp nhìn rõ đường cong chuyển trạng thái từ ổn định → suy giảm → gãy trên biểu đồ.
   - **Spike (Ramp-up 5s, Duration 60–90s, Think-time 0–300ms):** Dồn yêu cầu đồng thời vào 1 cửa sổ thời gian ngắn để kiểm tra biên độ tăng vọt của latency/error rate và khả năng xả hàng đợi sau xung mà không làm treo máy.
4. **Lưu ý thiết kế dữ liệu & hành vi SUT:**
   - Cần seed đủ nhiều tài khoản hợp lệ trong `users.csv` (tránh mọi VU dồn vào 1–2 dòng user gây tranh chấp cập nhật cùng bản ghi) và đảm bảo mật khẩu chính xác vì logic `POST /api/login` cộng `+2` mỗi lần sai (`>= 3` là khóa 3 phút, tức sai 2 lần đã bị khóa).
   - Luồng 3 bước nối tiếp qua `JSON Extractor` lấy `${token}` bao phủ đủ 3 nhóm: Auth-heavy (`POST /api/login`), Read-heavy (`GET /api/products?search=`), và Transactional (`POST /api/checkout`).

---

## Interaction 002 — Tạo JMeter Test Plan cho kịch bản Load Test (`23120273_Load_20261130.jmx`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-11-30 16:57:37

### User Prompt

> Dựa trên thông số Load Test vừa chốt (25 VU, Ramp-up 30s, Duration 180s, Loop Infinite, Think-time 1000–3000ms), hãy tạo file JMeter test plan hoàn chỉnh (tương thích Apache JMeter 5.6.3) và lưu tại performance/23120273_Load_20261130.jmx.
>
> Yêu cầu kỹ thuật bắt buộc:
>
> Dùng HTTP Request Defaults trỏ về http://localhost:3000.
>
> Dùng HTTP Header Manager cấp Thread Group gửi Content-Type: application/json.
>
> Dùng 2 CSV Data Set Config với đường dẫn tương đối (Ignore first line = true, Recycle on EOF = true, Sharing mode = All threads):
>
> data/users_load.csv (biến: email,password)
>
> data/checkout_data.csv (biến: keyword,total_amount,shipping_address)
>
> Luồng 3 request tuần tự:
>
> 1. POST Login (/api/login): Body JSON dùng ${email}, ${password}. Bên trong có JSON Extractor trích $.token thành biến token, kèm Response Assertion (HTTP 200) và JSON Assertion kiểm tra $.token tồn tại.
>
> 2. GET Search Products (/api/products?search=${keyword}): kèm Response Assertion (HTTP 200) và JSON Assertion kiểm tra $[0].id tồn tại.
>
> 3. POST Checkout (/api/checkout): có HTTP Header Manager riêng gắn Authorization: Bearer ${token}, Body JSON {"total_amount": ${total_amount}, "shipping_address": "${shipping_address}"}, kèm Response Assertion (HTTP 200) và JSON Assertion kiểm tra $.orderId tồn tại.
>
> Đặt Uniform Random Timer (Offset 1000 ms, Range 2000 ms) hợp lý giữa các bước.
>
> Chỉ gắn duy nhất 1 Listener là Summary Report (để không trùng với Aggregate Report ở Stress và View Results Tree ở Spike).

### AI Output

- **File đã tạo:** `eshop-sut-homework/performance/23120273_Load_20261130.jmx` (tương thích Apache JMeter 5.6.3, đã kiểm tra cú pháp XML hợp lệ bằng PowerShell `[xml]`).
- **Cấu trúc Test Plan đã xây dựng:**
  - `ThreadGroup`: `25` Threads, Ramp-up `30s`, Scheduler bật với Duration `180s`, Loop Count `-1` (Infinite).
  - `ConfigTestElement` (`HTTP Request Defaults`): `http://localhost:3000`, encoding `UTF-8`.
  - `HeaderManager` (cấp Thread Group): `Content-Type: application/json`.
  - `CSVDataSet` #1: `data/users_load.csv` (`email,password`, `ignoreFirstLine=true`, `recycle=true`, `shareMode=shareMode.all`).
  - `CSVDataSet` #2: `data/checkout_data.csv` (`keyword,total_amount,shipping_address`, `ignoreFirstLine=true`, `recycle=true`, `shareMode=shareMode.all`).
  - `UniformRandomTimer` (cấp Thread Group): `ConstantTimer.delay = 1000`, `RandomTimer.range = 2000.0` (tạo think-time 1000–3000 ms giữa các bước và giữa các vòng lặp).
  - `1. POST Login` (`/api/login`): Body `{"email": "${email}", "password": "${password}"}`, kèm `JSONPostProcessor` (`$.token` -> `token`, default `NOT_FOUND`), `ResponseAssertion` (HTTP 200), `JSONPathAssertion` (`$.token` exists).
  - `2. GET Search Products` (`/api/products` với query param `search=${keyword}`): kèm `ResponseAssertion` (HTTP 200), `JSONPathAssertion` (`$[0].id` exists).
  - `3. POST Checkout` (`/api/checkout`): kèm `HeaderManager` riêng (`Authorization: Bearer ${token}`), Body `{"total_amount": ${total_amount}, "shipping_address": "${shipping_address}"}`, `ResponseAssertion` (HTTP 200), `JSONPathAssertion` (`$.orderId` exists).
  - Duy nhất 1 Listener: `Summary Report` (`ResultCollector`, `guiclass="SummaryReport"`).
- **Lệnh xác thực đã chạy:**
  - `[xml]$doc = Get-Content -Raw "C:\Users\Gia Huy\Downloads\HW4\eshop-sut-homework\performance\23120273_Load_20261130.jmx"` → `XML valid! Root: jmeterTestPlan | JMeter: 5.6.3`.

---

## Interaction 003 — Tạo JMeter Test Plan cho kịch bản Stress Test và Spike Test (`23120273_Stress_20261130.jmx`, `23120273_Spike_20261130.jmx`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-11-30 22:19:35

### User Prompt

> Dựa trên cấu trúc chuẩn của file `performance/23120273_Load_20261130.jmx` (cùng luồng 3 API: `POST /api/login` trích `$.token`, `GET /api/products?search=${keyword}`, `POST /api/checkout` kèm Bearer token và các Assertion tương ứng), hãy tạo thêm 2 file JMeter 5.6.3 test plan sau:
>
> 1. File `performance/23120273_Stress_20261130.jmx` (Stress Test):
>    - 1 Thread Group: `120 VU`, Ramp-up `120s`, Duration `240s`, Loop Infinite (`-1`), Scheduler `true`.
>    - Think-time: `Uniform Random Timer` (Offset `500` ms, Range `500` ms).
>    - CSV Data Set Config: dùng `data/users_stress.csv` (có chứa tài khoản sai mật khẩu để kích hoạt Account Lockout) và `data/checkout_data.csv`.
>    - Listener duy nhất: **Aggregate Report** (không dùng Summary Report hay View Results Tree).
>
> 2. File `performance/23120273_Spike_20261130.jmx` (Spike Test - kiểm tra cả xung đột biến lẫn khả năng phục hồi):
>    - Không dùng `Synchronizing Timer` để tránh deadlock khi hết Scheduler.
>    - Dùng 2 Thread Group chạy song song, cùng dùng `data/users_stress.csv` và `data/checkout_data.csv`:
>      * Thread Group 1 (Baseline): `15 VU`, Ramp-up `10s`, Startup Delay `0s`, Duration `120s`, Loop Infinite, `Uniform Random Timer` (Offset `1000` ms, Range `1000` ms).
>      * Thread Group 2 (Spike): `130 VU`, Ramp-up `5s`, Startup Delay `30s`, Duration `25s`, Loop Infinite, `Uniform Random Timer` (Offset `0` ms, Range `200` ms).
>    - Listener duy nhất: **View Results Tree** (đặt ở cấp Test Plan, không dùng Summary/Aggregate Report).

### AI Output

- **Các file đã tạo (tương thích Apache JMeter 5.6.3):**
  1. `eshop-sut-homework/performance/23120273_Stress_20261130.jmx`
     - `ThreadGroup`: `120` VU, Ramp-up `120s`, Duration `240s`, Delay `0s`, Loop Infinite (`-1`), Scheduler `true`.
     - `HTTP Request Defaults` (`http://localhost:3000`, `UTF-8`), `HTTP Header Manager` (`Content-Type: application/json`), 2 `CSV Data Set Config` (`data/users_stress.csv`, `data/checkout_data.csv`, `ignoreFirstLine=true`, `recycle=true`, `shareMode.all`).
     - `UniformRandomTimer`: Offset `500 ms`, Range `500.0 ms` (500–1000 ms).
     - Luồng 3 API chuẩn (`1. POST Login` + JSON Extractor `$.token` → `token`, `2. GET Search Products`, `3. POST Checkout` + Bearer Header Manager) cùng đầy đủ Response Assertion (HTTP 200) và JSON Assertion (`$.token`, `$[0].id`, `$.orderId`).
     - Listener duy nhất: `Aggregate Report` (`guiclass="StatVisualizer"`).
  2. `eshop-sut-homework/performance/23120273_Spike_20261130.jmx`
     - Không dùng `Synchronizing Timer`; `TestPlan.serialize_threadgroups = false` để 2 Thread Group chạy song song.
     - Các thành phần dùng chung đặt ở cấp Test Plan: `HTTP Request Defaults`, `HTTP Header Manager (JSON)`, `CSV Data Set Config` (`data/users_stress.csv` và `data/checkout_data.csv`, `shareMode.all`).
     - `Thread Group 1 - Baseline`: `15` VU, Ramp-up `10s`, Startup Delay `0s`, Duration `120s`, Loop Infinite (`-1`), `UniformRandomTimer` (Offset `1000 ms`, Range `1000.0 ms`), luồng 3 API chuẩn.
     - `Thread Group 2 - Spike`: `130` VU, Ramp-up `5s`, Startup Delay `30s`, Duration `25s`, Loop Infinite (`-1`), `UniformRandomTimer` (Offset `0 ms`, Range `200.0 ms`), luồng 3 API chuẩn.
     - Listener duy nhất đặt ở cấp Test Plan: `View Results Tree` (`guiclass="ViewResultsFullVisualizer"`).
- **Lệnh xác thực XML đã chạy:**
  - `23120273_Stress_20261130.jmx -> VALID XML | JMeter=5.6.3 | ThreadGroups=1 | Samplers=3 | Listeners=StatVisualizer`
  - `23120273_Spike_20261130.jmx -> VALID XML | JMeter=5.6.3 | ThreadGroups=2 | Samplers=6 | Listeners=ViewResultsFullVisualizer`

---

## Interaction 004 — Phân tích hiệu năng chuyên sâu Task 2 (`docs/Task2_AI_Draft_Analysis.md`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-01 00:12:15

### User Prompt

> Hãy thực hiện phân tích hiệu năng chuyên sâu (Task 2 - AI-Assisted Log Analysis) dựa trên kết quả 3 kịch bản JMeter tôi vừa chạy cho hệ thống EShop:
>
> 1. Đọc số liệu tổng hợp chính xác từ 3 file:
>    - `performance/reports/23120273_Load_20261130_html/statistics.json`
>    - `performance/reports/23120273_Stress_20261130_html/statistics.json`
>    - `performance/reports/23120273_Spike_20261130_html/statistics.json`
> 2. Kiểm tra nhanh các mã lỗi và thông điệp lỗi xuất hiện trong `performance/results/23120273_Stress_20261130.jtl` và `performance/results/23120273_Spike_20261130.jtl` (chỉ trích mẫu hoặc thống kê bằng script/lệnh, không đọc tràn ngữ cảnh).
> 3. Đọc mã nguồn `backend/server.js` để đối chiếu nguyên nhân gốc rễ (Root Cause Analysis).
>
> Xuất báo cáo phân tích (tiếng Việt, lưu nháp vào `docs/Task2_AI_Draft_Analysis.md`) gồm 4 phần:
> - Bảng so sánh chi tiết chỉ số của 3 kịch bản (Samples, Error %, Avg, p95, p99, Max, Throughput).
> - Phân tích nguyên nhân gốc rễ của tỷ lệ lỗi (~11%) trong Stress Test và Spike Test.
> - Đánh giá nút cổ chai hiệu năng (bottleneck) trên từng API (`Login`, `Search`, `Checkout`) và giải thích sự nhảy vọt độ trễ ở Spike Test.
> - Đề xuất các giải pháp tối ưu cụ thể về mã nguồn/kiến trúc cho `backend/server.js` và SQLite.

### AI Output

- **File đã tạo:** `eshop-sut-homework/docs/Task2_AI_Draft_Analysis.md`.
- **Dữ liệu đã đọc và kiểm chứng:**
  - `statistics.json` của 3 kịch bản (Load: `2,041` samples, `0.00%` lỗi, Avg `5.17 ms`, p95 `12 ms`, p99 `15 ms`, Max `270 ms`, `11.44 req/s`; Stress: `28,569` samples, `10.99%` lỗi, Avg `6.07 ms`, p95 `16 ms`, p99 `50 ms`, Max `327 ms`, `119.53 req/s`; Spike: `15,046` samples, `10.97%` lỗi, Avg `104.72 ms`, p95 `185 ms`, p99 `276.12 ms`, Max `597 ms`, `127.41 req/s`).
  - Thống kê lỗi bằng lệnh PowerShell trên raw `.jtl`: Stress có `3,141` lỗi (`18` HTTP 401 Login + `1,560` HTTP 403 Login + `1,563` HTTP 403 Checkout, `0` lỗi 5xx); Spike có `1,650` lỗi (`10` HTTP 401 Login + `824` HTTP 403 Login + `816` HTTP 403 Checkout, `0` lỗi 5xx).
  - Phân rã 3 pha Spike từ raw `.jtl`: Pha 1 Baseline 0–30s (`710` samples, Avg `6.40 ms`, p95 `17 ms`), Pha 2 Spike 30–55s (`13,706` samples ~`548 req/s`, Avg `114.43 ms`, p95 `188 ms`, p99 `301 ms`, Max `597 ms`), Pha 3 Recovery 55–120s (`630` samples, Avg `4.18 ms`, p95 `16 ms`, Max `26 ms`).
  - Đối chiếu `performance/data/users_stress.csv` và `backend/server.js` + `backend/database.js`: chứng minh tỷ lệ lỗi ~11% là do Account Lockout (`4/24 = 16.67%` dòng của `user1`/`user2` bị khóa 180s sớm do bug `+2` tại `server.js:54`) kết hợp hiệu ứng dây chuyền `on_sample_error=continue` (`token=NOT_FOUND` -> Checkout 403 -> `(16.67% + 0% + 16.67%)/3 = 11.11%`).
  - Phân tích nút cổ chai từng API (`Login` ghi `UPDATE` thừa mỗi lần thành công; `Search` dùng `LIKE '%...%'` full scan + SQLi; `Checkout` ghi `INSERT` đồng bộ fsync) và đề xuất 6 nhóm tối ưu (SQLite WAL/busy_timeout, Indexes/FTS5, bỏ `UPDATE` thừa + sửa bug `+2`, sửa SQLi + in-memory cache, `express-rate-limit`, `UV_THREADPOOL_SIZE` / chuyển PostgreSQL + Cluster khi scale) cùng bảng ngưỡng SLA đề xuất.

---

## Interaction 005 — Human Review phản biện 5 lỗi phân tích của AI & xuất bản hoàn chỉnh (`docs/Task2_Final_Analysis.md`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-01 01:33:55

### User Prompt

> Tôi đã thực hiện review đối với `docs/Task2_AI_Draft_Analysis.md` và phát hiện 5 lỗi sau của:
> 1. Resource Blindness: AI kết luận "không có rò rỉ tài nguyên" chỉ từ độ trễ Pha 3 (4.18 ms), bỏ qua dữ liệu Task Manager thực tế ghi nhận `node.exe` tăng RAM từ 21.7 MB lên 143.5 MB sau Stress Test và không giải phóng sau khi dừng tải (cần kiểm chứng thêm bằng Endurance/Soak Test và kiểm tra `userCarts`).
> 2. Bỏ sót lỗi Race Condition (TOCTOU) trong `POST /api/login`: Với 2 tài khoản sai mật khẩu và thời gian khóa 180s, Spike Test (120s) theo lý thuyết tuần tự chỉ có tối đa 4 lỗi `401`, nhưng thực tế phát sinh 10 lỗi `401` (và 18 lỗi `401` ở Stress Test) do nhiều VU đọc đồng thời trạng thái `locked_until = NULL` trước khi SQLite kịp ghi UPDATE.
> 3. Lệch cửa sổ thời gian (Window Misalignment) khi tách pha Spike Test: 15 VU (Think-time 1–2s) tối đa chỉ đạt ~10 req/s (~250–300 samples trong 30s đầu), nên con số `710 samples (~23.7 req/s)` ở Pha 1 bị sai do cắt mốc +30s tính từ `min(timeStamp)` làm dính ~1.5s đầu của pha Spike 130 VU. Hãy tính lại bảng 3 pha theo mốc thời gian chính xác của Test Plan (hoặc dùng `threadName` để tách riêng Thread Group 1 Baseline vs Thread Group 2 Spike).
> 4. Sửa 3 đề xuất tối ưu chưa chính xác: (a) bỏ nhận định tăng `UV_THREADPOOL_SIZE=16` sẽ tăng song song trên 1 instance `node-sqlite3` duy nhất; (b) làm rõ `jwt.sign/verify` async không phải nút cổ chai chính bằng SQLite lock; (c) bổ sung yêu cầu giới hạn kích thước cache (LRU + TTL) cho `/api/products` để tránh rò rỉ RAM mới.
> 5. Điều chỉnh mục 4.4: Stress Test 120 VU (`p95 = 16 ms`, 0 lỗi 5xx) chưa chạm điểm gãy thực sự của hệ thống (cần đánh dấu là "chưa chạm điểm bão hòa, cần nâng tải >200 VU / giảm think-time để tìm breaking point").
>
> Hãy thực hiện 2 task:
> - Cập nhật bản phân tích hoàn chỉnh sau Human Review vào `docs/Task2_Final_Analysis.md`.
> - Ghi đầy đủ lượt phản biện 5 lỗi trên (kèm bảng phân loại mức độ lỗi AI) vào AI_Audit_Report_HW05.md`.

### AI Output

- **File đã tạo:** `eshop-sut-homework/docs/Task2_Final_Analysis.md` (bản phân tích hoàn chỉnh sau khi tiếp thu và kiểm chứng lại toàn bộ 5 điểm phản biện bằng dữ liệu raw `.jtl`).
- **Kiểm chứng lại dữ liệu thô từ `23120273_Spike_20261130.jtl` và `23120273_Stress_20261130.jtl`:**
  - **Phân tách pha Spike chính xác theo `threadName` và mốc kích hoạt thực tế (`t0 = 1796055870885`, `tSpikeStart = t0 + 28.142s`, `tSpikeEnd = t0 + 53.133s`, tổng thời lượng `118.082s`):**
    - `Phase 1 (Pre-Spike Baseline, TG1 only, 28.14s)`: **248 samples**, **8.81 req/s**, Avg **4.50 ms**, Median **2 ms**, p95 **12 ms**, p99 **14 ms**, Max **38 ms**.
    - `Phase 2 (Active Spike, TG1 + TG2, 24.99s)`: **14,149 samples**, **566.19 req/s**, Avg **111.05 ms**, Median **110 ms**, p95 **187 ms**, p99 **284 ms**, Max **597 ms** *(riêng TG1 trong pha Spike: 237 samples, Avg **111.75 ms**, p95 **190 ms**, p99 **500 ms**, Max **577 ms**; riêng TG2: 13,912 samples, 556.70 req/s, Avg **111.04 ms**, p95 **187 ms**)*.
    - `Phase 3 (Recovery, TG1 only, 64.95s)`: **649 samples**, **9.99 req/s**, Avg **4.84 ms**, Median **2 ms**, p95 **17 ms**, p99 **22 ms**, Max **163 ms**.
  - **Bằng chứng timestamp TOCTOU của lỗi `401`:**
    - `Spike (10 lỗi 401)`: 6 lỗi đầu (`+8.29s/+8.67s`, `+16.09s/+16.59s`, `+23.11s/+23.84s`) do reset xen kẽ ở tải thấp + **4 lỗi liên tiếp trong 748 ms** (`+28.678s`, `+29.017s`, `+29.311s`, `+29.426s`) ngay khi TG2 130 VU bật lên do đọc đồng thời trạng thái chưa khóa (TOCTOU).
    - `Stress (18 lỗi 401)`: 12 lỗi ở giai đoạn đầu (`+8.407s`–`+27.403s`) + 6 lỗi ngay sau khi hết khóa 180s (`+198.817s`–`+209.101s`), bao gồm cặp chỉ cách nhau **24 ms** (`+198.817s` thread `1-29` và `+198.841s` thread `1-95`).

#### Bảng phân loại mức độ 5 lỗi của AI (AI Misinterpretation & Hallucination Matrix)

| Mã lỗi | Loại lỗi AI | Mức độ nghiêm trọng (Severity) | Nhận định sai / thiếu sót ở bản nháp (`Task2_AI_Draft_Analysis.md`) | Giá trị / Bằng chứng đúng sau Human Review | Khắc phục trong `Task2_Final_Analysis.md` |
| :---: | --- | :---: | --- | --- | --- |
| **ERR-01** | **Resource Blindness** *(Suy diễn sai ngoài phạm vi dữ liệu)* | **High (Cao)** | Khẳng định *"không có rò rỉ tài nguyên"* chỉ vì độ trễ Pha 3 giảm về `4.18 ms`. | Windows Task Manager ghi nhận `node.exe` tăng RAM từ **`21.7 MB` → `143.5 MB`** (+121.8 MB) sau Stress Test và chưa tự giải phóng khi dừng tải; mã nguồn còn có `const userCarts = {};` (`server.js:14`) không có giới hạn/TTL. | Bổ sung Mục 3.3 phân tách rõ phục hồi độ trễ hàng đợi với rủi ro giữ/rò rỉ RAM, yêu cầu kiểm chứng bằng Endurance/Soak Test (10–15 phút) và giám sát `process.memoryUsage()`. |
| **ERR-02** | **Missed Concurrency Defect (TOCTOU)** *(Phân tích nguyên nhân nông)* | **High (Cao)** | Giải thích qua loa các lỗi `401` (18 ở Stress, 10 ở Spike) chỉ là "vài lượt đọc dòng sai ban đầu", bỏ sót lỗi Race Condition. | Spike Test dài 120s (< 180s lockout) nhưng có tới **`10` lỗi `401`** (4 lỗi dồn trong `748 ms` đầu pha Spike); Stress có **`18` lỗi `401`** (có cặp cách nhau **`24 ms`**) do `SELECT` rồi `UPDATE` không nguyên tử trong `server.js:35–65` cộng hưởng interleaved reset. | Bổ sung Mục 2.2 phân tích chi tiết lỗ hổng TOCTOU kèm bằng chứng timestamp raw `.jtl` và bổ sung giải pháp `UPDATE` nguyên tử trong Mục 4.1. |
| **ERR-03** | **Window Misalignment** *(Lỗi tính toán thống kê từ raw log)* | **High (Cao)** | Cắt Pha 1 Spike tại `min(timeStamp) + 30s` cho ra `710 samples (~23.7 req/s)`, Avg `6.40 ms`, p95 `17 ms`, Max Pha 3 `26 ms`. | Do Timer ban đầu làm `t0` trễ ~1.86s, TG2 thực tế bắt đầu tại **`t0 + 28.142s`**. Giá trị đúng: Pha 1 **`248 samples` (`8.81 req/s`, Avg `4.50 ms`, p95 `12 ms`)**; Pha 2 **`14,149 samples` (`566.19 req/s`, Avg `111.05 ms`, p95 `187 ms`)**; Pha 3 **`649 samples` (`9.99 req/s`, Avg `4.84 ms`, p95 `17 ms`, Max `163 ms`)**. | Cập nhật toàn bộ Mục 3.2 với 2 bảng chi tiết: Bảng 3.2a (3 pha thời gian thực tế) và Bảng 3.2b (tách riêng theo `threadName` TG1 vs TG2). |
| **ERR-04** | **Hallucinated / Flawed Optimizations** *(Ảo giác & thiếu ràng buộc kỹ thuật)* | **Medium–High (Trung bình–Cao)** | (a) Khuyên tăng `UV_THREADPOOL_SIZE=16` để tăng song song trên `node-sqlite3`; (b) gán `jwt.sign/verify` đồng bộ như nút cổ chai đáng kể; (c) gợi ý cache `Map` mà không giới hạn bộ nhớ. | (a) `database.js` chỉ có **1 kết nối `db` duy nhất** nên `node-sqlite3` vẫn tuần tự hóa lệnh, tăng thread pool không tạo song song; (b) `HS256` JWT tốn <0.3 ms, nhỏ hơn rất nhiều so với SQLite lock; (c) `Map` không giới hạn tạo rủi ro memory leak mới với từ khóa tìm kiếm tùy ý. | Thay bằng bảng thẩm định **Khả thi / Ảo giác / Độ ưu tiên thấp** ở Mục 4.1: loại bỏ `UV_THREADPOOL_SIZE=16`, hạ mức ưu tiên `jwt` async, và bắt buộc **Bounded LRU Cache + TTL** cho `/api/products`. |
| **ERR-05** | **Goal Misinterpretation** *(Đánh giá sai mục tiêu Stress Test)* | **Medium (Trung bình)** | Đánh dấu Stress Test 120 VU (`p95 = 16 ms`, `0` lỗi 5xx) là *"Đạt về latency"* mà không chỉ ra việc chưa đạt mục đích tìm điểm gãy. | Mục tiêu Stress Test là tìm **saturation / breaking point**; với `p95 = 16 ms` và `0` lỗi 5xx ở 120 VU, hệ thống chưa chạm ngưỡng bão hòa. | Sửa Mục 4.2: ghi rõ Stress Test 120 VU **"chưa chạm điểm bão hòa / điểm gãy"** và khuyến nghị nâng tải **`> 200 VU`** hoặc giảm think-time để xác định breaking point thực tế. |

---

## Interaction 006 — Tạo 4 GitHub Issues chuẩn kỹ thuật từ bằng chứng HW05 (`#137` – `#140`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-01 02:31:32

### User Prompt

> Đọc bằng chứng thực nghiệm và số liệu đã kiểm chứng trong `docs/Task2_Final_Analysis.md`, hãy tạo 4 GitHub Issues chuẩn kỹ thuật (gồm: Mô tả lỗi, Vị trí mã nguồn, Bằng chứng từ JMeter/Task Manager, Mức độ nghiêm trọng, và Đề xuất khắc phục) cho các vấn đề sau:
> 1. [Bug/Security] Account Lockout khóa sớm sau 2 lần sai (`login_attempts + 2`) và lỗ hổng TOCTOU Race Condition tại `POST /api/login` (`backend/server.js:35-65`).
> 2. [Performance] SQLite Write Amplification (`UPDATE users` thừa khi login thành công) và thiếu WAL/Index gây nhảy vọt độ trễ pha Spike (`p95 = 187 ms`, `566.19 req/s`) (`backend/server.js:47-50`, `backend/database.js`).
> 3. [Performance/Memory] Nguy cơ rò rỉ bộ nhớ từ biến toàn cục `userCarts` (`backend/server.js:14`) và RAM `node.exe` tăng `21.7 MB -> 143.5 MB` không tự giải phóng sau Stress Test.
> 4. [Security] Lỗ hổng SQL Injection trong `GET /api/products?search=` (`backend/server.js:144`).
>
> Quy tắc thực thi bắt buộc:
> - Trước tiên kiểm tra `git remote -v` để chắc chắn đang thao tác trên repo cá nhân của tôi, và kiểm tra `gh auth status`.
> - Nếu `gh` đã đăng nhập: tạo trực tiếp 4 Issues bằng lệnh `gh issue create --title ... --body ...` (dùng label có sẵn trên repo như `bug`, `enhancement` hoặc bỏ qua flag `--label` nếu repo chưa có label tương ứng).
> - Nếu máy chưa có `gh` hoặc chưa đăng nhập: xuất sẵn nội dung 4 Issues ra file `docs/hw05_github_issues_draft.md` để tôi copy lên GitHub.
> - Ghi lại lượt tương tác này vào `docs/AI_Audit_Report_HW05.md`.

### AI Output

- **Kiểm tra điều kiện tiên quyết:**
  - `git remote -v`: `origin https://github.com/SoftwareTesting-Group13/eshop-sut-homework.git` (đúng repo bài tập nhóm, không phải repo gốc của giảng viên).
  - `gh auth status` (`C:\Program Files\GitHub CLI\gh.exe`): đã đăng nhập tài khoản `GiaHuyHCMUS05` với đầy đủ quyền `repo`.
  - Kiểm tra label sẵn có trên repo (`gh label list`): sử dụng các label đã tồn tại (`bug`, `security`, `backend`, `enhancement`, `database`, `cart`, `critical-severity`).
- **4 GitHub Issues đã được tạo trực tiếp trên `SoftwareTesting-Group13/eshop-sut-homework` (đầy đủ 5 mục: Mô tả lỗi, Vị trí mã nguồn, Bằng chứng JMeter/Task Manager, Mức độ nghiêm trọng, Đề xuất khắc phục):**
  1. **#137** — `[HW05][Bug/Security] Account Lockout khóa sớm sau 2 lần sai (login_attempts + 2) và lỗ hổng TOCTOU Race Condition tại POST /api/login` (`bug`, `security`, `backend`) — https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/137
  2. **#138** — `[HW05][Performance] SQLite Write Amplification khi login thành công và thiếu WAL/Index gây nhảy vọt độ trễ pha Spike (p95 = 187 ms)` (`enhancement`, `backend`, `database`) — https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/138
  3. **#139** — `[HW05][Performance/Memory] Nguy cơ rò rỉ bộ nhớ từ biến toàn cục userCarts và RAM node.exe tăng 21.7 MB -> 143.5 MB không tự giải phóng sau Stress Test` (`bug`, `backend`, `cart`) — https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/139
  4. **#140** — `[HW05][Security] Lỗ hổng SQL Injection trong endpoint GET /api/products?search=` (`bug`, `security`, `backend`, `critical-severity`) — https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/140

---

## Interaction 007 — Viết đề xuất Kiểm thử Hiệu năng Liên tục Task 3 (`docs/Task3_Continuous_Perf_Proposal.md`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-01 02:44:33

### User Prompt

> Hãy viết chi tiết Task 3 — Đề xuất mô hình Kiểm thử Hiệu năng Liên tục (Continuous Performance Testing Proposal — Bloom-AI G9.6) lưu tại `docs/Task3_Continuous_Perf_Proposal.md` cho hệ thống EShop (`Node.js + Express + SQLite`), dựa trên các phát hiện thực tế từ `docs/Task2_Final_Analysis.md`.
>
> Yêu cầu bắt buộc phải có đầy đủ 4 phần sau (viết bằng tiếng Việt chuẩn kỹ thuật):
> 1. Kiến trúc tổng thể & cơ chế theo dõi commit (Commit-Aware Triggering):
>    - Cách pipeline (GitHub Actions + JMeter CLI / k6) theo dõi commit/PR trên repo SUT.
>    - Bộ quy tắc phân tầng quyết định (Change-based Decision Gate): bỏ qua nếu chỉ sửa `docs/`, `README.md`, comment; chạy Smoke/Load nhanh (25 VU, 60–90s) nếu chạm `frontend/` hoặc route phụ; chạy Full Performance Suite (Load + Stress/Spike + kiểm tra RAM) nếu commit chạm vào các tệp nhạy cảm về hiệu năng (`backend/server.js`, `backend/database.js`, schema SQL, middleware xác thực, `package.json`).
> 2. Sơ đồ luồng (Flowchart):
>    - Vẽ bằng cú pháp Mermaid (`flowchart TD`) thể hiện rõ toàn bộ vòng đời: `Git Push / PR` -> `Diff Analyzer (phân loại thay đổi)` -> `Skip / Smoke Perf / Full Perf` -> `Reset & Seed DB sạch` -> `Run JMeter Non-GUI + Monitor RAM` -> `So sánh p95 & Error 5xx với Baseline động (rolling baseline)` -> `Phát hiện Regression (vượt ngưỡng p95)` -> `Block PR / Cảnh báo GitHub Comment + Artifact HTML` hoặc `Pass & cập nhật Baseline`.
> 3. Cơ chế phát hiện suy giảm p95 (p95 Regression Detection):
>    - Lấy mốc thực tế từ bài đo của EShop làm ví dụ minh họa (Load baseline `p95 = 12 ms`, Spike recovery `p95 = 17 ms`, RAM nền `21.7 MB`).
>    - Kết hợp ngưỡng tương đối (ví dụ `p95` tăng > 20–25% so với trung bình trượt 5 lần chạy gần nhất trên nhánh `main`) VÀ ngưỡng tuyệt đối tối thiểu (ví dụ chênh lệch tối thiểu > 10 ms) để tránh nhiễu khi độ trễ nền quá nhỏ (12 ms -> 15 ms là +25% nhưng chỉ lệch 3 ms).
>    - Tách biệt lỗi hệ thống (HTTP 5xx, timeout) với lỗi nghiệp vụ cố ý (`401/403` từ kịch bản Account Lockout).
> 4. Phân tích đánh đổi (Trade-offs: Cost vs. False Alarms):
>    - Bảng phân tích chi tiết giữa Chi phí (Compute/CI minutes, thời gian chờ của dev, chi phí duy trì dedicated runner) và Cảnh báo giả (False Alarms / Noisy Neighbors trên GitHub-hosted runner chia sẻ CPU/I/O, dao động GC của V8/JVM, nhiễu môi trường) cùng giải pháp giảm thiểu cụ thể (chạy trên self-hosted runner cố định hoặc chạy lặp xác nhận — retry-on-regression trước khi block PR, tách luồng PR gate nhẹ với nightly Stress/Soak test).

### AI Output

- **File đã tạo:** `eshop-sut-homework/docs/Task3_Continuous_Perf_Proposal.md`.
- **Cấu trúc đầy đủ 4 phần bám sát số liệu EShop (`docs/Task2_Final_Analysis.md` và Issues `#137`–`#140`):**
  1. **Kiến trúc & Commit-Aware Triggering:** Thiết kế pipeline GitHub Actions + Apache JMeter CLI (Non-GUI) cùng bảng **Change-Based Decision Gate 4 tầng** (Tier 0 Skip cho `docs/`/`*.md`/comment; Tier 1 Smoke Load 25 VU 60–90s cho `frontend-*/` và route phụ; Tier 2 Full Perf Suite Load + Spike + RAM Monitor cho `backend/server.js`, `backend/database.js`, SQL, auth middleware, `package.json`, `.jmx`; Tier 3 Nightly Deep Stress >200 VU & Soak 15 phút) kèm mẫu YAML `dorny/paths-filter`.
  2. **Sơ đồ luồng Mermaid (`flowchart TD`):** Bao phủ trọn vòng đời từ `Git Push / PR / Nightly Cron` → `Diff Analyzer` → 4 tầng thực thi → `Reset & Seed DB sạch` → `JMeter Non-GUI + Telemetry RAM/CPU` → `Rolling Baseline (5 lần chạy main gần nhất)` → `Retry-on-Regression (2/2)` → `Block PR + Comment + Artifact HTML` hoặc `Pass & cập nhật Rolling Baseline`.
  3. **Cơ chế phát hiện suy giảm p95 (Dual-Guard Threshold):** Công thức kết hợp điều kiện kép `(C_p95 - B_p95)/B_p95 > 25%` VÀ `(C_p95 - B_p95) > 10 ms` (kèm Golden Release Anchor chống baseline drift), minh họa trực tiếp bằng số liệu EShop (`12 ms → 15 ms` và `17 ms → 22 ms` không báo giả; `12 ms → 25 ms` và `187 ms → 245 ms` bắt regression), tách 3 rổ lỗi (`HTTP 5xx`/timeout hard fail; `401/403` lockout kiểm soát riêng kèm đếm `401` bắt hồi quy TOCTOU; giám sát RAM nền `21.7 MB` và độ dốc heap/rss trong Nightly Soak).
  4. **Phân tích đánh đổi (Cost vs. False Alarms):** Bảng 5 trục đánh đổi chi tiết (phạm vi chạy trên commit, GitHub-hosted Noisy Neighbors vs. Self-hosted runner, độ nhạy ngưỡng p95/GC jitter, Blocking vs. Advisory PR gate, Reset DB & Soak Test) kèm chiến lược giảm thiểu tối ưu (2-Tier PR vs. Nightly, Self-hosted runner cố định, Warm-up 15–30s, Dual-Guard, Retry-on-Regression 2/2).

---

## Interaction 008 — Tạo JMeter Test Plan cho Endurance / Soak Test (`23120273_Endurance_20261201.jmx`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-01 18:57:09

### User Prompt

> Dựa trên cấu trúc chuẩn của file `performance/23120273_Load_20261130.jmx` (cùng luồng 3 API: `POST /api/login` trích `$.token`, `GET /api/products?search=${keyword}`, `POST /api/checkout` kèm Bearer token và các Assertion), hãy tạo file JMeter 5.6.3 test plan cho Endurance / Soak Test lưu tại `performance/23120273_Endurance_20261201.jmx`:
>
> - 1 Thread Group: `80 VU`, Ramp-up `30s`, Duration `600s` (10 phút), Loop Infinite (`-1`), Scheduler `true`.
> - Think-time: `Uniform Random Timer` (Offset `300` ms, Range `300` ms).
> - CSV Data Set Config: bắt buộc dùng `data/users_load.csv` (toàn tài khoản hợp lệ, không kích hoạt lockout) và `data/checkout_data.csv` (`ignoreFirstLine=true`, `recycle=true`, `shareMode.all`).
> - Listener: `Summary Report`.
>
> Xác thực cú pháp XML hợp lệ bằng PowerShell

### AI Output

- **File đã tạo:** `eshop-sut-homework/performance/23120273_Endurance_20261201.jmx` (tương thích Apache JMeter 5.6.3).
- **Cấu hình đã thiết lập:**
  - `ThreadGroup`: `80` VU, Ramp-up `30s`, Duration `600s` (10 phút), Delay `0s`, Loop Infinite (`-1`), Scheduler `true`.
  - `HTTP Request Defaults` (`http://localhost:3000`, `UTF-8`), `HTTP Header Manager` (`Content-Type: application/json`).
  - 2 `CSV Data Set Config` (`ignoreFirstLine=true`, `recycle=true`, `shareMode=shareMode.all`): `data/users_load.csv` (`email,password`) và `data/checkout_data.csv` (`keyword,total_amount,shipping_address`).
  - `UniformRandomTimer`: Offset `300 ms`, Range `300.0 ms` (think-time 300–600 ms).
  - Luồng 3 API tuần tự giữ nguyên cấu trúc chuẩn (`1. POST Login` + JSON Extractor `$.token` → `token`, `2. GET Search Products`, `3. POST Checkout` + Bearer Header Manager) kèm đầy đủ Response Assertion (`HTTP 200`) và JSON Assertion (`$.token`, `$[0].id`, `$.orderId`).
  - Listener: `Summary Report` (`guiclass="SummaryReport"`).
- **Kết quả xác thực XML bằng PowerShell:**
  - `VALID XML | JMeter=5.6.3 | VU=80 | RampUp=30s | Duration=600s | Loops=-1 | Scheduler=true | Timer=300ms+300.0ms | CSV=[data/users_load.csv, data/checkout_data.csv] | Listener=SummaryReport`.
