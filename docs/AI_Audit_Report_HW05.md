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
