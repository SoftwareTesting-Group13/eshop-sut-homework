# Báo Cáo Chính HW05 — Kiểm Thử Hiệu Năng Hệ Thống EShop (Performance Testing)

- **Môn học:** Kiểm thử Phần mềm (Software Testing) — Mã bài tập: **HW05-AI**
- **Sinh viên thực hiện:** Nguyễn Gia Huy — MSSV: **23120273**
- **Hệ thống kiểm thử (SUT):** EShop (`Node.js + Express + SQLite`, `http://localhost:3000`)
- **Repository nộp bài (Public):** https://github.com/SoftwareTesting-Group13/eshop-sut-homework
- **Công cụ sử dụng:** Apache JMeter `5.6.3`, Windows Task Manager / PowerShell Resource Monitor, Antigravity IDE (`Gemini 4 Neon`)
- **Mức độ Bloom-AI đáp ứng:** `G9.2 (Apply)`, `G9.3 (Analyse)`, `G9.4 (Collaborate)`, `G9.6 (Disrupt)`

---

## Mục Lục

1. [Phần 1 — Tổng Quan & Môi Trường Kiểm Thử](#phần-1--tổng-quan--môi-trường-kiểm-thử)
2. [Phần 2 — Task 1: Thiết Kế, Human Review, Thực Thi & Endurance Threshold](#phần-2--task-1-thiết-kế-human-review-thực-thi--endurance-threshold)
3. [Phần 3 — Task 2: Phân Tích Bằng AI & Săn Lỗi Hiểu Sai (Misinterpretation Hunt)](#phần-3--task-2-phân-tích-bằng-ai--săn-lỗi-hiểu-sai-misinterpretation-hunt)
4. [Phần 4 — Task 3: Đề Xuất Kiểm Thử Hiệu Năng Liên Tục (Bloom-AI G9.6)](#phần-4--task-3-đề-xuất-kiểm-thử-hiệu-năng-liên-tục-bloom-ai-g96)
5. [Phần 5 — AI Critique & Danh Mục Phụ Lục](#phần-5--ai-critique--danh-mục-phụ-lục)

---

## Phần 1 — Tổng Quan & Môi Trường Kiểm Thử

### 1.1. Thông tin hệ thống cần kiểm thử (SUT)
- **Ứng dụng:** EShop — ứng dụng thương mại điện tử demo phục vụ thực hành kiểm thử phần mềm (nguồn gốc: https://github.com/ttbhanh/eshop-sut).
- **Kiến trúc Backend:** REST API xây dựng trên `Node.js + Express` kết nối cơ sở dữ liệu tệp đơn `SQLite` (`backend/database.sqlite`, chế độ journal mặc định `DELETE`, chưa bật WAL, chưa cấu hình `busy_timeout`), lắng nghe tại `http://localhost:3000`.
- **Xác thực:** JWT (`jsonwebtoken`, thuật toán `HS256`), truyền qua header `Authorization: Bearer <token>`.

### 1.2. Phạm vi & 3 nhóm Endpoint trong luồng End-to-End (E2E)
Cả 4 kịch bản kiểm thử (**Load, Stress, Spike, Endurance**) đều thực thi trên **cùng một luồng mua hàng End-to-End tuần tự**, nối tiếp trạng thái đăng nhập qua `JSON Extractor` (`$.token` → `${token}`), bao phủ đầy đủ 3 nhóm backend API theo yêu cầu Mục 5 đề HW05:

| STT | Nhóm Endpoint | Yêu cầu | Endpoint & Phương thức | Payload / Tham số & Kiểm chứng (Assertions) | Vai trò bao phủ hiệu năng |
| :-: | --- | :---: | --- | --- | --- |
| 1 | **Auth-heavy** | FR-02 | `POST /api/login` | Body `{"email":"${email}","password":"${password}"}` • Trích `$.token` → `${token}` • Assert `HTTP 200` + `$.token` tồn tại | Kiểm tra tải xác thực, ký JWT, truy vấn bảng `users` (`SELECT` + `UPDATE`) và hành vi khóa tài khoản (Account Lockout). |
| 2 | **Read-heavy** | FR-05 | `GET /api/products?search=${keyword}` | Query param `search=${keyword}` (URL-encoded) • Assert `HTTP 200` + `$[0].id` tồn tại | Kiểm tra tải đọc JSON và truy vấn tìm kiếm `LIKE '%keyword%'` trên bảng `products`. |
| 3 | **Transactional** | FR-08 | `POST /api/checkout` | Header `Authorization: Bearer ${token}` • Body `{"total_amount":${total_amount},"shipping_address":"${shipping_address}"}` • Assert `HTTP 200` + `$.orderId` tồn tại | Kiểm tra tải ghi giao dịch (`INSERT INTO orders`), xác thực JWT middleware và tranh chấp khóa ghi file SQLite. |

### 1.3. Báo cáo cấu hình phần cứng (Hardware Report)

| Thông số | Giá trị trên máy thực thi kiểm thử |
| --- | --- |
| **Hostname (Computer Name)** | `LAPTOP-C6R0JL2D` *(LENOVO 83GS, BIOS `NECN44WW`)* |
| **Hệ điều hành (OS)** | `Windows 11 Home Single Language 64-bit (10.0, Build 26300)` |
| **Bộ xử lý (CPU)** | `12th Gen Intel(R) Core(TM) i5-12450HX (12 CPUs), ~2.4GHz` |
| **Bộ nhớ RAM** | `12288 MB` (`12 GB RAM`) |
| **Ổ cứng (Storage)** | Ổ `C:` `475 GB` (`512 GB SSD`, trống ~`94.9 GB`) |
| **Node.js / Apache JMeter** | Node.js `v24.22.0` / Apache JMeter `5.6.3` |

![Ảnh chụp thông số phần cứng từ dxdiag](hw05_screenshots/01_dxdiag.png)

---

## Phần 2 — Task 1: Thiết Kế, Human Review, Thực Thi & Endurance Threshold

### 2.1. Thiết kế kịch bản với AI & Các hiệu chỉnh từ Human Review

Quá trình thiết kế được thực hiện từng bước theo chiến lược **AI-First** (ghi nhận đầy đủ trong `docs/AI_Audit_Report_HW05.md`, `Interaction 001`–`003` và `008`), sau đó sinh viên trực tiếp rà soát, kiểm thử thử nghiệm và tinh chỉnh các điểm AI chưa tối ưu:

| Hạng mục rà soát | Đề xuất ban đầu của AI / Rủi ro tiềm ẩn | Hiệu chỉnh của sinh viên (Human Review) | Nguyên nhân AI bỏ sót / Lý do chỉnh sửa |
| --- | --- | --- | --- |
| **Tách dữ liệu CSV & Account Lockout** | Gợi ý chung 1 file `users.csv` (ban đầu chỉ có 2 tài khoản mặc định) và cảnh báo khóa tài khoản. | Viết `performance/seed_users.js` tạo thêm 20 user (`user1`–`user20`), tách thành **`data/users_load.csv`** (22 dòng hợp lệ 100% cho Load & Endurance) và **`data/users_stress.csv`** (24 dòng: 22 đúng + 2 dòng `WrongPass123!` cho `user1`, `user2` để chủ động kiểm tra cơ chế Lockout ở Stress & Spike). | Đặc thù của `backend/server.js:54` (khóa sau 2 lần sai trong 180s) dễ làm nhiễu baseline Load nếu không tách riêng tập CSV sạch và tập CSV có mật khẩu sai. |
| **Tránh deadlock ở Spike Test** | Đề xuất ban đầu có nhắc tới `Synchronizing Timer` để dồn 150 VU đồng loạt. | **Loại bỏ `Synchronizing Timer`** để tránh deadlock khi Scheduler kết thúc sớm; thiết kế lại thành **2 Thread Group chạy song song**: Baseline `15 VU` (120s) + Spike `130 VU` (Delay `30s`, Duration `25s`, Ramp-up `5s`, Think `0–200ms`) để đo cả 3 pha: Baseline → Spike → Recovery. | Giới hạn của đề xuất nhanh ban đầu không xét tương tác giữa `Synchronizing Timer` với `ThreadGroup.scheduler=true` khi kết thúc thời gian chạy. |
| **Ramp-up của Stress Test** | Đề xuất ban đầu Ramp-up `60s` cho `120 VU`. | Tăng Ramp-up lên **`120s`** (~1 VU/giây, Duration `240s`) để quan sát mượt hơn diễn biến độ trễ và tài nguyên khi tải tăng tuyến tính trên máy cá nhân. | Hiệu chỉnh thực nghiệm phù hợp tài nguyên máy local Windows. |
| **Không trùng lặp Listener** | Cần đảm bảo quy định Mục 6 đề bài (3 kịch bản chính dùng 3 loại report view khác nhau). | Chuẩn hóa mỗi file `.jmx` chính chỉ gắn **1 Listener riêng biệt**: Load → **Summary Report**, Stress → **Aggregate Report**, Spike → **View Results Tree** (đặt ở cấp Test Plan). | Tuân thủ chặt tiêu chí chấm điểm Task 1. |

### 2.2. Bảng thông số chi tiết 4 kịch bản JMeter (`Apache JMeter 5.6.3`)

Tất cả test plan đều cấu hình `HTTP Request Defaults` (`http://localhost:3000`, `UTF-8`), `HTTP Header Manager` (`Content-Type: application/json`), `CSV Data Set Config` dùng đường dẫn tương đối (`ignoreFirstLine=true`, `recycle=true`, `shareMode=shareMode.all`), và chạy thực tế ở chế độ **Non-GUI** (`jmeter -n -t ... -l ... -e -o ...`).

| Thuộc tính | Load Test | Stress Test | Spike Test | Endurance / Soak Test |
| --- | --- | --- | --- | --- |
| **Tên file `.jmx`** | `23120273_Load_20261130.jmx` | `23120273_Stress_20261130.jmx` | `23120273_Spike_20261130.jmx` | `23120273_Endurance_20261201.jmx` |
| **Số VU (Threads)** | `25 VU` | `120 VU` | TG1 Baseline: `15 VU` • TG2 Spike: `130 VU` (song song) | `80 VU` |
| **Ramp-up / Delay** | Ramp-up `30s`, Delay `0s` | Ramp-up `120s`, Delay `0s` | TG1: Ramp `10s`, Delay `0s` • TG2: Ramp `5s`, Delay `30s` | Ramp-up `30s`, Delay `0s` |
| **Duration / Loop** | `180s` (3 phút), Loop `-1` | `240s` (4 phút), Loop `-1` | TG1: `120s` • TG2: `25s`, Loop `-1` | `600s` (10 phút), Loop `-1` |
| **Think-time (Uniform Random Timer)** | `1000–3000 ms` (Offset `1000`, Range `2000`) | `500–1000 ms` (Offset `500`, Range `500`) | TG1: `1000–2000 ms` • TG2: `0–200 ms` | `300–600 ms` (Offset `300`, Range `300`) |
| **File CSV đầu vào** | `data/users_load.csv`, `data/checkout_data.csv` | `data/users_stress.csv`, `data/checkout_data.csv` | `data/users_stress.csv`, `data/checkout_data.csv` | `data/users_load.csv`, `data/checkout_data.csv` |
| **Listener duy nhất** | **Summary Report** | **Aggregate Report** | **View Results Tree** (cấp Test Plan) | **Summary Report** |

**Bằng chứng 3 loại Listener / Report View khác nhau trên 3 kịch bản chính:**

![Listener Load Test — Summary Report](hw05_screenshots/08_listener_load_summary.png)

![Listener Stress Test — Aggregate Report](hw05_screenshots/09_listener_stress_aggregate.png)

![Listener Spike Test — View Results Tree](hw05_screenshots/10_listener_spike_tree.png)

### 2.3. Quy trình Reset Account Lockout giữa các lần chạy Stress và Spike
Do `data/users_stress.csv` cố ý kích hoạt cơ chế khóa tài khoản 180 giây cho `user1@eshop.com` và `user2@eshop.com`, trước mỗi lần chạy Stress Test, Spike Test và Endurance Test, môi trường backend được đưa về trạng thái sạch theo quy trình cố định:
1. Dừng tiến trình `node.exe` hiện tại (`Ctrl + C`) để xóa bộ nhớ tạm và đóng kết nối `backend/database.sqlite`.
2. Khởi động lại backend (`cd backend; node server.js`) để `backend/database.js` chạy `initDatabase()` khởi tạo lại bảng SQLite sạch (xóa toàn bộ trạng thái `login_attempts`, `locked_until` và đơn hàng tồn dư) và xác nhận mức RAM nền.
3. Chạy lại script seed (`cd performance; node seed_users.js`) để tạo mới 20 tài khoản kiểm thử (`user1`–`user20`) vào DB sạch trước khi chạy JMeter Non-GUI.

![Bằng chứng quy trình Reset Account Lockout và khởi tạo lại dữ liệu](hw05_screenshots/04_reset_lockout.png)

### 2.4. Tổng hợp kết quả thực thi 4 kịch bản

| Kịch bản | Raw Log `.jtl` | Samples | Errors | Error % | Avg (ms) | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Load** | `23120273_Load_20261130.jtl` | 2,041 | 0 | **0.00%** | 5.17 | 3.00 | 12.00 | 15.00 | 270.00 | 11.44 |
| **Stress** | `23120273_Stress_20261130.jtl` | 28,569 | 3,141* | **10.99%*** | 6.07 | 3.00 | 16.00 | 50.00 | 327.00 | 119.53 |
| **Spike** | `23120273_Spike_20261130.jtl` | 15,046 | 1,650* | **10.97%*** | 104.72 | 107.00 | 185.00 | 276.12 | 597.00 | 127.41 *(pha xung 566.19)* |
| **Endurance (10 phút)** | `23120273_Endurance_20261201.jtl` | **101,570** | **0** | **0.00%** | **10.79** | **3.00** | **18.00** | **40.00** | **1,115.00** | **169.48** |

*\*Ghi chú: 100% lỗi ở Stress và Spike là HTTP `401`/`403` từ kịch bản Account Lockout trong `users_stress.csv`; **0 lỗi HTTP 500** trên cả 4 kịch bản.*

**Bằng chứng ảnh chụp thực thi (JMeter + Task Manager cùng khung hình):**

![Load Test — JMeter và giám sát tài nguyên node.exe](hw05_screenshots/02_load_monitor.png)

![Stress Test — JMeter và giám sát tài nguyên node.exe](hw05_screenshots/03_stress_monitor.png)

![Spike Test — JMeter và giám sát tài nguyên node.exe](hw05_screenshots/05_spike_monitor.png)

### 2.5. Xác định Ngưỡng Chịu Tải Bền Bỉ (Endurance Threshold — Soak Test 10 phút)

Bài chạy **Endurance / Soak Test** (`23120273_Endurance_20261201.jmx`) được thực thi liên tục trong **600 giây (10 phút)** ở mức tải duy trì **`80 VU`** (`Think-time 300–600 ms`, `users_load.csv`), đồng thời ghi log tài nguyên tiến trình `node.exe` mỗi 10 giây vào `performance/results/endurance_resource_log.csv` (67 điểm đo từ `19:01:54` đến `19:12:55`, bao gồm cả giai đoạn nền trước test và 40 giây idle sau test).

#### A. Chỉ số hiệu năng từng API trong Endurance Test (`statistics.json`)

| Endpoint | Samples | Errors | Error % | Avg (ms) | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1. POST Login** | 33,882 | 0 | 0.00% | 9.45 | 1.00 | 25.00 | 408.99 | 1,115.00 | 56.54 |
| **2. GET Search Products** | 33,857 | 0 | 0.00% | 8.78 | 1.00 | 25.00 | 340.99 | 1,023.00 | 56.55 |
| **3. POST Checkout** | 33,831 | 0 | 0.00% | 14.12 | 6.00 | 36.00 | 368.00 | 1,032.00 | 56.55 |
| **Tổng cộng (Total)** | **101,570** | **0** | **0.00%** | **10.79** | **3.00** | **18.00** | **40.00** | **1,115.00** | **169.48** |

#### B. Diễn biến tài nguyên `node.exe` & Phân tích hiện tượng V8 Heap Step-Expansion

| Giai đoạn (`endurance_resource_log.csv`) | Khoảng thời gian (`ElapsedSec`) | Working Set (MB) | Private Memory (MB) | CPU tích lũy (`CPU_Sec`) | Nhận xét kỹ thuật |
| --- | :---: | :---: | :---: | :---: | --- |
| **Nền trước test (Idle)** | `3s – 23s` | `50.48` | `58.58` | `0.30 s` | Trạng thái sạch ngay sau khi khởi động backend. |
| **Ramp-up 80 VU** | `33s – 73s` | `56.66 → 117.88` | `64.52 → 140.07` | `0.97 → 13.62 s` | Cấp phát bộ đệm ban đầu cho 80 luồng đồng thời. |
| **Bậc thang 1 (Ổn định ~6.5 phút)** | `83s – 463s` | `119.93 – 124.46` | `141.89 – 146.10` | `17.19 → 117.72 s` | RAM đi ngang cực kỳ ổn định suốt ~380 giây tải liên tục. |
| **Bước nhảy V8 Heap Expansion** | **`463s – 494s`** | `123.95 → 171.98` | **`144.75 → 207.96`** *(+63.21 MB)* | `117.72 → 124.91 s` | Private Memory nhảy **`+63.21 MB`** ngay tại `t = 463–474s`, Working Set bắt kịp tới `171.98 MB` tại `t = 494s` do V8 mở rộng thế hệ Old-Space kèm Major GC pause, tạo ra đỉnh độ trễ **`Max = 1,115 ms`**. |
| **Bậc thang 2 (Ổn định đến cuối test)** | `494s – 614s` | `171.84 – 174.83` *(đỉnh tại `524s`)* | `207.71 – 210.66` *(đỉnh tại `524s`)* | `124.91 → 156.77 s` | RAM tiếp tục đi ngang hoàn toàn sau bước nhảy thứ 2, không tăng tuyến tính. |
| **Idle sau khi dừng tải (40 giây)** | `624s – 664s` | **`172.52`** | **`208.58`** | `158.95 s` *(không đổi)* | V8 giữ lại vùng nhớ đã cấp phát (high-water mark) ở mức ổn định, CPU về 0%. |

- **Kết luận Ngưỡng Chịu Tải Bền Bỉ (Endurance Threshold) trên phần cứng hiện tại:**
  - **Maximum Stable Throughput (RPS bền bỉ):** **`169.48 req/s`** duy trì liên tục 10 phút với **`101,570` requests**, **`0.00%` lỗi**, `Avg = 10.79 ms`, `p95 = 18.00 ms`, `p99 = 40.00 ms`.
  - **Memory Ceiling (`node.exe`):** Đỉnh Working Set = **`174.83 MB`** (nền `50.48 MB`, idle sau test `172.52 MB`); Đỉnh Private Memory = **`210.66 MB`** (nền `58.58 MB`, idle sau test `208.58 MB`).
  - **Mức sử dụng CPU (`node.exe`):** Tổng tiêu thụ `158.65 CPU-seconds` trong `601s` chịu tải → trung bình **`26.4%` của 1 core CPU** (Event Loop vẫn còn dư địa xử lý tốt).
  - **Phân biệt V8 Heap Step-Expansion vs. Memory Leak:** Đồ thị RAM của Endurance Test tăng theo **2 bậc thang phẳng** (`~123 MB` rồi `~173 MB` Working Set) thay vì tăng dốc tuyến tính vô hạn, chứng minh luồng 3 API hiện tại (`Login → Search → Checkout`) **không rò rỉ bộ nhớ không kiểm soát**; việc RAM không giảm về `50.48 MB` sau khi dừng tải là hành vi giữ heap (V8 heap retention). Tuy nhiên, nguy cơ rò rỉ thật sự vẫn tồn tại trong mã nguồn ở biến toàn cục `userCarts` (`backend/server.js:14`) nếu luồng có gọi `POST /api/cart` (đã log Issue `#139`).

![Ảnh chụp giám sát tài nguyên Endurance Test 10 phút](hw05_screenshots/07_endurance_monitor.png)

![Biểu đồ hiệu năng Endurance Test 10 phút](hw05_screenshots/12_endurance_chart.png)

### 2.6. Danh sách 4 GitHub Issues đã báo cáo & Video Demo

Toàn bộ các lỗi chức năng, hiệu năng, quản lý bộ nhớ và bảo mật phát hiện trong quá trình kiểm thử đã được ghi nhận trên trang GitHub Issues của repo:

| Issue # | Tiêu đề | Labels | Mức độ | Đường dẫn trực tiếp |
| :-: | --- | --- | :---: | --- |
| **#137** | `[HW05][Bug/Security] Account Lockout khóa sớm sau 2 lần sai (login_attempts + 2) và lỗ hổng TOCTOU Race Condition tại POST /api/login` | `bug`, `security`, `backend` | High | https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/137 |
| **#138** | `[HW05][Performance] SQLite Write Amplification khi login thành công và thiếu WAL/Index gây nhảy vọt độ trễ pha Spike (p95 = 187 ms)` | `enhancement`, `backend`, `database` | High | https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/138 |
| **#139** | `[HW05][Performance/Memory] Nguy cơ rò rỉ bộ nhớ từ biến toàn cục userCarts và RAM node.exe tăng 21.7 MB -> 143.5 MB không tự giải phóng sau Stress Test` | `bug`, `backend`, `cart` | Medium–High | https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/139 |
| **#140** | `[HW05][Security] Lỗ hổng SQL Injection trong endpoint GET /api/products?search=` | `bug`, `security`, `backend`, `critical-severity` | Critical | https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/140 |

- **Ảnh chụp trang GitHub Issues (`#137`–`#140`):**

![Ảnh chụp trang GitHub Issues #137 đến #140](hw05_screenshots/06_github_issues.png)

- **Video Demo (YouTube Unlisted, tổng thời lượng ≥ 6 phút, thuyết minh tiếng Việt, hiển thị JMeter và Task Manager trong cùng một khung hình):**
  - https://youtu.be/hllFp1za7JQ

---

## Phần 3 — Task 2: Phân Tích Bằng AI & Săn Lỗi Hiểu Sai (Misinterpretation Hunt)

*(Tổng hợp đầy đủ kết quả đã kiểm chứng từ `docs/Task2_Final_Analysis.md`, đối chiếu giữa bản nháp AI `docs/Task2_AI_Draft_Analysis.md` và raw `.jtl` / mã nguồn `backend/server.js`.)*

### 3.1. Bảng so sánh chi tiết 3 kịch bản chính theo từng API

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
| **Total (Toàn luồng)** | **Load** | 2,041 | 0 | **0.00%** | 5.17 | 12.00 | 15.00 | 270.00 | 11.44 |
| | **Stress** | 28,569 | 3,141 | **10.99%** | 6.07 | 16.00 | 50.00 | 327.00 | 119.53 |
| | **Spike** | 15,046 | 1,650 | **10.97%** | **104.72** | **185.00** | **276.12** | **597.00** | 127.41 |

### 3.2. Nguyên nhân gốc rễ tỷ lệ lỗi ~11% & Lỗ hổng TOCTOU Race Condition

- **Phân bố lỗi từ raw `.jtl`:** Stress có `18` lỗi `401` + `1,560` lỗi `403` (Login) và `1,563` lỗi `403` (Checkout); Spike có `10` lỗi `401` + `824` lỗi `403` (Login) và `816` lỗi `403` (Checkout); **`0` lỗi HTTP 500**.
- **Giải thích tỷ lệ ~11%:** Trong `users_stress.csv` (24 dòng), 2 tài khoản `user1` và `user2` vừa có dòng đúng vừa có dòng sai (`4/24 = 16.67%`). Do bug `login_attempts + 2` (`backend/server.js:54`), chỉ cần 2 lần sai đã khóa 180s → cả 4/24 dòng nhận `403` (`~16.5%` lỗi Login). Với `on_sample_error = continue`, `token = NOT_FOUND` khiến `Search` (public) vẫn `0%` lỗi còn `Checkout` dính `403` từ `jwt.verify` (`~16.5%`) → trung bình toàn luồng `(16.67% + 0% + 16.67%) / 3 = 11.11% ≈ 11%`.
- **Lỗ hổng TOCTOU Race Condition tại `POST /api/login` (`server.js:35–65`):**
  - Theo lý thuyết tuần tự, Spike Test (120s < thời gian khóa 180s) chỉ có tối đa **4 lỗi `401`**, nhưng raw `.jtl` ghi nhận **`10` lỗi `401`** (6 lỗi ở tải thấp do dòng đúng xen kẽ reset `login_attempts = 0`, cộng với **4 lỗi liên tiếp trong `748 ms`** ngay khi TG2 130 VU bật lên: `t=+28.678s`, `+29.017s`, `+29.311s`, `+29.426s`).
  - Ở Stress Test (`18` lỗi `401`), ngay khi hết chu kỳ khóa 180s xuất hiện cặp request cách nhau đúng **`24 ms`** (`t=+198.817s` thread `1-29` và `t=+198.841s` thread `1-95`) cùng vượt qua kiểm tra `locked_until` do `SELECT` và `UPDATE` không nguyên tử.

### 3.3. Phân tách chính xác 3 pha Spike Test (Đã hiệu chỉnh theo `threadName`)

Mốc kích hoạt thực tế của Thread Group 2 (Spike) trong `23120273_Spike_20261130.jtl` là `tSpikeStart = t0 + 28.142s` và `tSpikeEnd = t0 + 53.133s` (do `UniformRandomTimer` ban đầu của TG1 làm `t0` trễ ~1.86s so với đồng hồ Test Plan):

| Pha thời gian / Nhóm Thread | Thời lượng | Samples | Throughput (req/s) | Avg (ms) | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Pha 1: Pre-Spike Baseline (`0 → +28.14s`, chỉ TG1)** | 28.14 s | **248** | **8.81** | **4.50** | 2 | **12** | 14 | 38 |
| **Pha 2: Active Spike (`+28.14 → +53.13s`, TG1 + TG2)** | 24.99 s | **14,149** | **566.19** | **111.05** | 110 | **187** | 284 | 597 |
| *— Riêng TG1 Baseline (15 VU) trong pha Spike* | 24.99 s | *237* | *9.48* | ***111.75*** | *107* | ***190*** | ***500*** | *577* |
| *— Riêng TG2 Spike (130 VU)* | 24.99 s | *13,912* | *556.70* | *111.04* | *110* | *187* | *282* | *597* |
| **Pha 3: Recovery (`+53.13 → +118.08s`, chỉ TG1)** | 64.95 s | **649** | **9.99** | **4.84** | 2 | **17** | 22 | 163 |

→ Khi lưu lượng nhảy lên **`566.19 req/s`** (gấp ~4.7× Stress), tranh chấp khóa ghi file SQLite (`DELETE` mode) kết hợp Write Amplification của `POST /api/login` đẩy độ trễ của chính nhóm người dùng thường (TG1) tăng **~24.8 lần** (`4.50 ms → 111.75 ms`, `p99 = 500 ms`).

![Biểu đồ Response Times Over Time thể hiện 3 pha Baseline - Spike - Recovery](hw05_screenshots/11_spike_recovery_chart.png)

### 3.4. Săn lỗi hiểu sai của AI (Misinterpretation Hunt — 5 lỗi phát hiện qua Human Review)

| Mã lỗi | Loại lỗi AI | Mức độ | Nhận định sai trong bản nháp AI (`Task2_AI_Draft_Analysis.md`) | Giá trị / Bằng chứng đúng từ raw `.jtl` & giám sát thực tế |
| :-: | --- | :---: | --- | --- |
| **ERR-01** | **Resource Blindness** | High | Kết luận *"không có rò rỉ tài nguyên"* chỉ vì độ trễ Pha 3 giảm về `4.18 ms`. | Task Manager ghi nhận RAM `node.exe` tăng từ **`21.7 MB` → `143.5 MB`** sau Stress Test và chưa tự giải phóng; mã nguồn còn chứa `const userCarts = {};` (`server.js:14`). Đã kiểm chứng tiếp bằng Endurance Test 10 phút (đỉnh `174.83 MB` WS / `210.66 MB` Private). |
| **ERR-02** | **Missed Concurrency Defect (TOCTOU)** | High | Quy toàn bộ lỗi `401` cho vài lượt đọc CSV đầu tiên, bỏ sót lỗi Race Condition. | Raw `.jtl` ghi nhận **`10` lỗi `401`** ở Spike (4 lỗi trong `748 ms` đầu pha Spike) và **`18` lỗi `401`** ở Stress (cặp cách nhau **`24 ms`** tại `+198.817s` & `+198.841s`) do `SELECT` rồi `UPDATE` không nguyên tử. |
| **ERR-03** | **Window Misalignment** | High | Cắt Pha 1 Spike tại `min(timeStamp) + 30s` cho ra **`710 samples` (`23.7 req/s`, Avg `6.40 ms`, p95 `17 ms`)** và Pha 3 Max `26 ms`. | Do `t0` trễ ~1.86s, mốc `+30s` nuốt ~462 mẫu của TG2 Spike. Giá trị đúng theo `threadName`: Pha 1 **`248 samples` (`8.81 req/s`, Avg `4.50 ms`, p95 `12 ms`)**, Pha 2 **`14,149 samples` (`566.19 req/s`, Avg `111.05 ms`, p95 `187 ms`)**, Pha 3 **`649 samples` (`9.99 req/s`, Avg `4.84 ms`, p95 `17 ms`, Max `163 ms`)**. |
| **ERR-04** | **Hallucinated / Flawed Optimizations** | Medium–High | Khuyên tăng `UV_THREADPOOL_SIZE=16` trên `node-sqlite3`; nhấn mạnh `jwt` async như nút cổ chai chính; gợi ý cache `Map` không giới hạn. | `database.js` chỉ có **1 kết nối `db` duy nhất** (tăng thread pool không tạo song song); `HS256` JWT tốn <0.3 ms (không phải nút cổ chai chính bằng SQLite lock); cache `Map` không giới hạn tạo lỗ hổng memory leak mới (phải dùng **Bounded LRU Cache + TTL**). |
| **ERR-05** | **Goal Misinterpretation** | Medium | Đánh dấu Stress Test 120 VU (`p95 = 16 ms`, `0` lỗi 5xx) là *"Đạt về latency"*. | Mục tiêu Stress Test là tìm **breaking point**; ở 120 VU hệ thống **chưa chạm điểm bão hòa**, cần nâng tải `> 200 VU` hoặc giảm think-time để tìm điểm gãy thực sự. |

### 3.5. Thẩm định các đề xuất tối ưu hóa của AI (Feasible vs. Hallucinated)

| STT | Giải pháp AI đề xuất | Phân loại thẩm định | Lý giải kỹ thuật |
| :-: | --- | :---: | --- |
| 1 | Bật SQLite WAL + `synchronous=NORMAL` + `busy_timeout=5000` (`database.js`) | **Khả thi (Ưu tiên cao)** | Cho phép đọc (`GET /api/products`) chạy song song không bị chặn bởi ghi, giảm chi phí `fsync`. |
| 2 | Bỏ `UPDATE users` thừa khi login hợp lệ + sửa `+2 → +1` + Atomic `UPDATE` chống TOCTOU (`server.js:35–65`) | **Khả thi (Ưu tiên cao)** | Cắt ~50% lệnh ghi SQLite trên luồng E2E hợp lệ và vá triệt để Issue `#137`. |
| 3 | Tạo Index cho `users(email)`, `orders(user_id)` & dùng FTS5 khi dữ liệu lớn | **Khả thi (Ưu tiên trung bình)** | Loại bỏ full table scan khi bảng tăng kích thước. |
| 4 | Sửa SQL Injection bằng Parameterized Query + **Bounded LRU Cache (+ TTL 30–60s)** cho `/api/products` | **Khả thi (Có điều kiện ràng buộc)** | Vá Issue `#140` và giảm áp lực đọc; bắt buộc giới hạn `max` entries + TTL thay vì `Map` vô hạn để tránh tạo memory leak mới. |
| 5 | Thêm `express-rate-limit` & `expiresIn` cho JWT | **Khả thi (Bảo mật)** | Chống brute-force ở tầng ứng dụng trước khi chạm DB. |
| 6 | Chuyển PostgreSQL + Connection Pool + PM2 Cluster (khi mở rộng) | **Khả thi (Dài hạn)** | Phù hợp khi tải ghi vượt trần single-writer của SQLite. |
| 7 | Tăng `UV_THREADPOOL_SIZE=16` để tăng song song trên `node-sqlite3` | **Ảo giác (Hallucinated)** | Sai bản chất: `database.js` chỉ dùng 1 đối tượng `sqlite3.Database` duy nhất (tuần tự hóa hàng đợi trên 1 kết nối + single-writer lock). |
| 8 | Chuyển `jwt.sign/verify` sang async để giải quyết độ trễ Spike | **Lệch trọng tâm (Độ ưu tiên thấp)** | `HS256` chỉ tốn <0.3 ms, không đáng kể so với ~111 ms hàng đợi khóa SQLite. |

---

## Phần 4 — Task 3: Đề Xuất Kiểm Thử Hiệu Năng Liên Tục (Bloom-AI G9.6)

*(Tích hợp đầy đủ từ `docs/Task3_Continuous_Perf_Proposal.md`, có bổ sung điều kiện guard `if: github.event_name != 'schedule'` cho bước `dorny/paths-filter@v3`.)*

### 4.1. Kiến trúc tổng thể & Change-Based Decision Gate (Commit-Aware Triggering)

Mô hình tích hợp **GitHub Actions + Apache JMeter CLI (Non-GUI)** gắn vào `pull_request` (nhắm vào `main`), `push` lên `main`, và `schedule` hàng đêm với **4 tầng quyết định theo `git diff`**:

| Tầng (Tier) | Điều kiện kích hoạt (Đường dẫn / Sự kiện Git) | Bộ kiểm thử thực thi | Thời gian dự kiến | Hành động Gate |
| --- | --- | --- | :---: | --- |
| **Tier 0 — Skip** | Chỉ sửa `docs/**`, `**/*.md`, `.gitignore`, comment | Bỏ qua kiểm thử hiệu năng | ~10s | Pass ngay |
| **Tier 1 — Smoke Load** | Sửa `frontend-*/**` hoặc route phụ ít rủi ro DB | Smoke Load (`25 VU`, `60–90s`, `users_load.csv`) | ~2 phút | Kiểm tra nhanh `p95`, `HTTP 5xx = 0` |
| **Tier 2 — Full Perf Suite** | Chạm tệp nhạy cảm: `backend/server.js`, `backend/database.js`, schema SQL, middleware Auth, `backend/package.json`, `performance/**/*.jmx` | Load (`25 VU`, `120s`) + Spike (`15 + 130 VU`, `120s`) + Giám sát RAM `node.exe` + kiểm tra hồi quy `401` TOCTOU | ~6–8 phút | **Hard Gate:** So sánh Rolling Baseline; Block PR nếu xác nhận Regression |
| **Tier 3 — Nightly Stress & Soak** | `schedule` tự động lúc 02:00 sáng giờ VN (`cron: '0 19 * * *'` UTC) trên `main` | Deep Stress (`>200 VU` tìm Breaking Point) + Endurance/Soak (`10–15 phút`) kiểm tra RAM slope | ~20–25 phút | Tự mở GitHub Issue nếu tụt ngưỡng chịu tải hoặc phát hiện Memory Leak |

#### Cấu trúc Workflow mẫu (`.github/workflows/perf-ci.yml`)

```yaml
on:
  pull_request:
    branches: [ main ]
  push:
    branches: [ main ]
  schedule:
    - cron: '0 19 * * *' # 02:00 AM UTC+7 (Nightly Stress & Endurance/Soak)

jobs:
  diff-analyzer:
    runs-on: ubuntu-latest
    outputs:
      tier: ${{ steps.classify.outputs.tier }}
    steps:
      - uses: actions/checkout@v4
      - uses: dorny/paths-filter@v3
        if: github.event_name != 'schedule'
        id: filter
        with:
          filters: |
            critical_perf:
              - 'backend/server.js'
              - 'backend/database.js'
              - 'backend/package.json'
              - 'backend/**/*.sql'
              - 'performance/**/*.jmx'
            minor_app:
              - 'frontend-*/**'
              - 'backend/**'
            docs_only:
              - 'docs/**'
              - '**/*.md'
      - id: classify
        run: |
          if [ "${{ github.event_name }}" == "schedule" ]; then
            echo "tier=nightly" >> $GITHUB_OUTPUT
          elif [ "${{ steps.filter.outputs.critical_perf }}" == "true" ]; then
            echo "tier=full" >> $GITHUB_OUTPUT
          elif [ "${{ steps.filter.outputs.minor_app }}" == "true" ]; then
            echo "tier=smoke" >> $GITHUB_OUTPUT
          else
            echo "tier=skip" >> $GITHUB_OUTPUT
          fi
```

### 4.2. Sơ đồ luồng (Flowchart — Mermaid)

```mermaid
flowchart TD
    A["Git Push / Pull Request / Nightly Cron"] --> B["Diff Analyzer (Phân loại thay đổi theo đường dẫn tệp)"]

    B -->|"Chỉ sửa docs/, *.md, comment"| C0["Tier 0: Skip Performance Test"]
    C0 --> ZPASS["Pass CI Gate"]

    B -->|"Sửa frontend/ hoặc route phụ"| C1["Tier 1: Smoke Load (25 VU, 60-90s)"]
    B -->|"Sửa server.js, database.js, SQL, Auth, package.json"| C2["Tier 2: Full Perf Suite (Load + Spike + RAM Monitor)"]
    B -->|"Nightly Schedule 02:00 AM"| C3["Tier 3: Deep Stress (>200 VU) & Soak Test (15 phút)"]

    C1 --> D["Reset & Seed DB sạch (Xóa trạng thái Account Lockout tồn dư)"]
    C2 --> D
    C3 --> D

    D --> E["Khởi chạy SUT (Node.js) + Bật Telemetry RAM/CPU"]
    E --> F["Chạy JMeter Non-GUI + Warm-up ngắn -> Xuất .jtl & HTML Report"]
    F --> G["Trích xuất chỉ số: p95 theo pha, System Error 5xx, Lockout 401/403, RAM Delta"]
    G --> H["So sánh với Rolling Baseline (5 lần chạy hợp lệ gần nhất trên main)"]

    H --> I{"Có HTTP 5xx > 0.1% HOẶC p95 vượt cả ngưỡng tương đối (>25%) & tuyệt đối (>10ms) HOẶC RAM vượt trần?"}

    I -->|"Không"| M["Đạt chuẩn hiệu năng"]
    M --> N{"Sự kiện là push lên main?"}
    N -->|"Có"| O["Cập nhật Rolling Baseline (JSON) & Lưu Artifact HTML"]
    N -->|"Không (PR)"| P["Comment bảng so sánh lên PR & Lưu Artifact HTML"]
    O --> ZPASS
    P --> ZPASS

    I -->|"Có (Nghi ngờ Regression)"| J{"Đã chạy Retry xác nhận chưa?"}
    J -->|"Chưa (Lần 1)"| K["Retry-on-Regression: Reset DB & Chạy lại 1 lần để loại nhiễu"]
    K --> E
    J -->|"Rồi (Xác nhận 2/2 lần vượt ngưỡng)"| L["Gắn cờ Regression: Block Merge PR + Comment phân tích chi tiết + Đính kèm HTML Report Artifact"]
    L --> ZFAIL["Fail CI Gate / Tự mở GitHub Issue nếu là Nightly"]
```

### 4.3. Cơ chế phát hiện suy giảm p95 (Dual-Guard Threshold) & Phân loại lỗi

- **Điều kiện kép chống nhiễu nền nhỏ (Dual-Guard Threshold):** So sánh $C_{p95}$ của PR với Rolling Baseline $B_{p95}$ (trung vị/trung bình trượt 5 lần chạy gần nhất trên `main`), chỉ gắn cờ Regression khi thỏa đồng thời:
  $$\left(\frac{C_{p95} - B_{p95}}{B_{p95}} > 25\%\right) \;\land\; \left(C_{p95} - B_{p95} > 10\text{ ms}\right)$$
  *(Kèm Golden Release Anchor kiểm soát trôi baseline chậm: cảnh báo nếu tăng >50% VÀ >15 ms so với mốc release gốc.)*
- **Minh họa trực tiếp trên số liệu EShop:**
  - Load `12 ms → 15 ms` (`+25%`, nhưng chỉ lệch `+3 ms ≤ 10 ms`) hoặc Spike Recovery `17 ms → 22 ms` (`+29.4%`, lệch `+5 ms ≤ 10 ms`) → **PASS, không báo động giả**.
  - Load `12 ms → 25 ms` (`+108%` VÀ `+13 ms > 10 ms`) hoặc Spike Active `187 ms → 245 ms` (`+31%` VÀ `+58 ms > 10 ms`) → **REGRESSION** (kích hoạt Retry → Block PR nếu tái hiện 2/2).
- **Tách rạch ròi 3 rổ lỗi & RAM:**
  1. **System Error (`HTTP 5xx`, timeout, connection reset):** Ngưỡng cứng `0.00%` (Load) / `< 0.10%` (Spike/Stress) → **Hard Fail ngay**.
  2. **Expected Business Error (`401`/`403` từ `users_stress.csv`):** Không gộp vào System Error; đối chiếu theo dải kỳ vọng (`~15%–18%` trên Login) và giới hạn số lỗi `401` (`<= 6` sau khi vá Issue `#137`) để bắt hồi quy TOCTOU.
  3. **Memory Health Check (`node.exe`):** So sánh `RAM_idle` so với nền (`21.7–50.48 MB`) và kiểm tra độ dốc tuyến tính (`slope`) của Working Set / Private Memory trong Nightly Soak Test 15 phút để phân biệt V8 step-expansion với Memory Leak thật.

### 4.4. Phân tích đánh đổi (Trade-offs: Cost vs. False Alarms)

| Trục đánh đổi | Chi phí (Cost) | Nguy cơ Cảnh báo giả / Bỏ lọt | Giải pháp giảm thiểu cho EShop |
| --- | --- | --- | --- |
| **Phạm vi chạy mỗi commit** | Chạy Full Suite mọi PR đốt hạn mức CI minutes và làm chậm merge của dev. | Bỏ qua quá nhiều đường dẫn có thể lọt hồi quy từ `package.json`. | Dùng **Change-Based Decision Gate 4 tầng** (bỏ qua `docs/`, chỉ chạy Tier 2 khi chạm backend/DB/JMX; đẩy Stress/Soak xuống Nightly). |
| **GitHub-hosted vs. Self-hosted Runner** | Self-hosted runner cố định tốn phí thuê VM (~20–40 USD/tháng) và công vận hành. | GitHub-hosted runner chia sẻ CPU/Disk (**Noisy Neighbors**) làm `p95` SQLite nhảy ngẫu nhiên 20–50 ms → **False Alarms** & *Alert Fatigue*. | Chạy Tier 2/3 trên **Self-hosted runner pin CPU/RAM**; nếu dùng GitHub-hosted thì kết hợp Soft Warning + Retry xác nhận. |
| **Độ nhạy ngưỡng p95** | Ngưỡng quá chặt tốn chi phí retry và công kỹ sư điều tra cảnh báo giả. | Ngưỡng quá chặt dính nhiễu V8/JVM GC; quá lỏng bỏ lọt suy giảm nhỏ tích tụ (*baseline drift*). | Kết hợp **Dual-Guard (`>25%` VÀ `>10 ms`)** + **Warm-up 15–30s** + **Golden Anchor Check**. |
| **Hard Block vs. Advisory** | Block ngay lần 1 dễ làm tắc luồng dev khi gặp nhiễu thoáng qua. | Chỉ cảnh báo không chặn dễ bị dev bỏ qua khi gấp tiến độ. | **Retry-on-Regression (Confirm 2/2):** chỉ Hard Block khi 2/2 lần chạy vượt ngưỡng hoặc có `HTTP 5xx > 0`; nếu 1/2 thì gắn Soft Warning. |
| **Reset DB & Kiểm thử Soak** | Chạy Soak 15 phút ngay trên PR làm vòng phản hồi quá chậm. | Không reset DB làm tồn dư khóa tài khoản 180s; bỏ Soak không bắt được Memory Leak. | Mọi lượt đều **Reset & Seed DB** (<3s), còn **Endurance/Soak 15 phút** tách sang **Nightly Pipeline**. |

---

## Phần 5 — AI Critique & Danh Mục Phụ Lục

### 5.1. Phê bình AI (AI Critique — 200–300 từ, bắt buộc)
Nội dung phê bình AI hoàn chỉnh được lưu riêng tại **[AI_Critique_HW05.md](AI_Critique_HW05.md)** (và xuất bản PDF đính kèm gói nộp bài), tóm lược 5 sai sót của AI ở Task 2 (*Resource Blindness*, bỏ sót *TOCTOU*, *Window Misalignment*, tối ưu hóa ảo giác `UV_THREADPOOL_SIZE=16`/cache `Map` vô hạn, và đánh giá sai mục tiêu Stress 120 VU), nguyên nhân gốc và nguyên tắc cộng tác kiểm chứng chéo với AI.

### 5.2. Danh mục tài liệu & bằng chứng đính kèm
- **Báo cáo chính:** `docs/Main_Report.md` (+ bản PDF)
- **Phân tích Task 2 (Bản nháp AI & Bản Final sau Human Review):** `docs/Task2_AI_Draft_Analysis.md`, `docs/Task2_Final_Analysis.md`
- **Đề xuất Task 3 (G9.6):** `docs/Task3_Continuous_Perf_Proposal.md`
- **AI Critique (Bắt buộc):** `docs/AI_Critique_HW05.md` (+ bản PDF)
- **AI Audit Report (Phụ lục bắt buộc — 8 lượt tương tác có timestamp thực):** `docs/AI_Audit_Report_HW05.md` (+ bản PDF)
- **Git Commit Log:** `git_commit_log.txt`
- **4 Test Plans (`.jmx`) & Dữ liệu CSV:** `performance/23120273_{Load,Stress,Spike}_20261130.jmx`, `performance/23120273_Endurance_20261201.jmx`, `performance/data/{users_load,users_stress,checkout_data}.csv`, `performance/seed_users.js`
- **Raw `.jtl` logs, Resource log & HTML Report folders:** `performance/results/23120273_*.jtl`, `performance/results/endurance_resource_log.csv`, `performance/reports/23120273_*_html/`
- **Ảnh chụp phần cứng, giám sát tài nguyên & GitHub Issues:** `docs/hw05_screenshots/`
