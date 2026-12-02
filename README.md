# HW05 — Performance Testing (EShop SUT)

- **Sinh viên thực hiện:** Nguyễn Gia Huy
- **MSSV:** `23120273`
- **Hệ thống kiểm thử (SUT):** EShop Backend (`Node.js + Express + SQLite`, `http://localhost:3000`) — dựa trên https://github.com/ttbhanh/eshop-sut
- **Public GitHub Repository:** https://github.com/SoftwareTesting-Group13/eshop-sut-homework
- **Video Demo (YouTube Unlisted, ≥ 6 phút, thuyết minh tiếng Việt):** https://youtu.be/hllFp1za7JQ
- **Công cụ sử dụng:** Apache JMeter `5.6.3`, Windows Task Manager / PowerShell Resource Monitor, Antigravity IDE (`Gemini 4 Neon`)

---

## 1. Bảng Tự Đánh Giá (Assessment Template — Mục 15)

| No. | Criteria | Grade | Self-Assessed Grade | Ghi chú tự đánh giá |
| :-: | --- | :-: | :-: | --- |
| **1** | Task 1 — Load testing | 30 | **30** | Đầy đủ test plan (`23120273_Load_20261130.jmx`), CSV data-driven, Summary Report, raw `.jtl`, HTML report, Endurance Test 10 phút tìm ngưỡng phần cứng, bằng chứng tài nguyên & video demo. |
| **2** | Task 1 — Stress testing | 20 | **20** | Đầy đủ test plan (`23120273_Stress_20261130.jmx`), `users_stress.csv` kiểm thử Account Lockout, Aggregate Report, raw `.jtl`, HTML report, quy trình reset DB & bằng chứng Task Manager. |
| **3** | Task 1 — Spike testing | 20 | **20** | Kiến trúc 2 Thread Group song song (Baseline + Spike, không dùng `Synchronizing Timer`), View Results Tree, raw `.jtl`, HTML report, đo đủ 3 pha Baseline → Spike → Recovery. |
| **4** | Task 2 — AI analysis + misinterpretation hunt (with correct values from raw logs) | 10 | **10** | Đầy đủ bản nháp AI (`Task2_AI_Draft_Analysis.md`), bản hoàn chỉnh sau Human Review (`Task2_Final_Analysis.md`), săn 5 lỗi AI có trích dẫn chính xác từ raw `.jtl` & Task Manager, thẩm định giải pháp khả thi/ảo giác. |
| **5** | Task 3 — Continuous Performance Testing proposal (G9.6) | 10 | **10** | Đầy đủ kiến trúc Commit-Aware Triggering 4 tầng, lưu đồ Mermaid, cơ chế Dual-Guard p95 Regression Detection và phân tích đánh đổi Cost vs. False Alarms (`Task3_Continuous_Perf_Proposal.md`). |
| **6** | Agent Skills | 10 | **0** | Không nộp Agent Skill kèm video minh họa riêng. |
| | **Total** | **100** | **90** | Tên file nộp bài dự kiến: `23120273_HW05_AI_Performance_090.zip` |

---

## 2. Báo Cáo Tóm Tắt Kiểm Thử (Test Summary Report — Mục 14)

### 2.1. Phạm vi 3 nhóm Endpoint bao phủ (End-to-End Workflow)
Toàn bộ các kịch bản đều chạy trên cùng luồng mua hàng End-to-End tuần tự, tham số hóa dữ liệu bằng file CSV (`performance/data/users_load.csv`, `users_stress.csv`, `checkout_data.csv`):
1. **Auth-heavy (FR-02):** `POST /api/login` — đăng nhập, trích xuất JWT `$.token`, kiểm tra hành vi Account Lockout.
2. **Read-heavy (FR-05):** `GET /api/products?search=${keyword}` — tìm kiếm danh sách sản phẩm theo từ khóa.
3. **Transactional (FR-08):** `POST /api/checkout` — gửi header `Authorization: Bearer ${token}`, tạo đơn hàng mới ghi vào SQLite.

### 2.2. Các kịch bản đã chạy & Kết quả tổng hợp

| Kịch bản | File Test Plan (`.jmx`) | Cấu hình tải chính | Listener sử dụng | Samples | Error % | Avg (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Load** | `performance/23120273_Load_20261130.jmx` | 25 VU, Ramp 30s, 180s, Think 1–3s | Summary Report | 2,041 | 0.00% | 5.17 | 12.00 | 15.00 | 270.00 | 11.44 |
| **Stress** | `performance/23120273_Stress_20261130.jmx` | 120 VU, Ramp 120s, 240s, Think 0.5–1s | Aggregate Report | 28,569 | 10.99%* | 6.07 | 16.00 | 50.00 | 327.00 | 119.53 |
| **Spike** | `performance/23120273_Spike_20261130.jmx` | Baseline 15 VU (120s) + Spike 130 VU (Delay 30s, 25s) | View Results Tree | 15,046 | 10.97%* | 104.72 | 185.00 | 276.12 | 597.00 | 127.41 *(pha xung 566.19)* |
| **Endurance / Soak** | `performance/23120273_Endurance_20261201.jmx` | 80 VU, Ramp 30s, **600s (10 phút)**, Think 300–600ms | Summary Report | **101,570** | **0.00%** | **10.79** | **18.00** | **40.00** | **1,115.00** | **169.48** |

*\*Toàn bộ 100% lỗi trong Stress và Spike là HTTP `401`/`403` do 2 dòng sai mật khẩu cố ý trong `users_stress.csv` kích hoạt Account Lockout + lan truyền sang Checkout; **0 lỗi HTTP 500** trên cả 4 kịch bản.*

### 2.3. Ngưỡng Chịu Tải Bền Bỉ (Endurance Threshold)
Kết quả thực nghiệm từ bài chạy **Endurance / Soak Test 10 phút (80 VU)** (`performance/reports/23120273_Endurance_20261201_html/statistics.json` & `performance/results/endurance_resource_log.csv`):
- **Maximum Stable Throughput (RPS ổn định tối đa):** **`169.48 req/s`** (`101,570` requests trong 10 phút, **`0.00%` lỗi**, `Avg = 10.79 ms`, `p95 = 18.00 ms`, `p99 = 40.00 ms`, `Max = 1,115 ms`).
- **Memory Ceiling (`node.exe`):**
  - **Working Set:** đỉnh **`174.83 MB`** (nền `50.48 MB`, idle sau test `172.52 MB`).
  - **Private Memory:** đỉnh **`210.66 MB`** (nền `58.58 MB`, idle sau test `208.58 MB`).
- **CPU (`node.exe`):** trung bình **`26.4%` của 1 core** (`158.65 CPU-seconds` trong 601 giây tải).
- **Nhận xét bộ nhớ:** Xuất hiện hiện tượng **V8 Heap step-expansion 2 bậc thang** (bước nhảy `+63.21 MB` Private Memory tại giây `463–474`, gây spike độ trễ `Max = 1,115 ms`), sau đó RAM đi ngang ổn định đến hết test và trong 40s idle.

### 2.4. Bugs & Performance Issues đã báo cáo (**4 GitHub Issues**)
1. **#137** — `[HW05][Bug/Security]` Account Lockout khóa sớm sau 2 lần sai (`login_attempts + 2`) & lỗ hổng **TOCTOU Race Condition** tại `POST /api/login`: https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/137
2. **#138** — `[HW05][Performance]` SQLite Write Amplification (`UPDATE users` thừa khi login thành công) & thiếu WAL/Index gây nhảy vọt độ trễ pha Spike (`p95 = 187 ms`, `566.19 req/s`): https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/138
3. **#139** — `[HW05][Performance/Memory]` Nguy cơ rò rỉ bộ nhớ từ biến toàn cục `userCarts` & RAM `node.exe` tăng `21.7 MB → 143.5 MB` không tự giải phóng sau Stress Test: https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/139
4. **#140** — `[HW05][Security]` Lỗ hổng **SQL Injection** trong `GET /api/products?search=`: https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/140

### 2.5. Liên kết nhanh các tài liệu nộp bài
- **Báo cáo chính (Main Report):** [docs/Main_Report.md](docs/Main_Report.md)
- **Phân tích Task 2 (Sau Human Review):** [docs/Task2_Final_Analysis.md](docs/Task2_Final_Analysis.md) 
- **Đề xuất Task 3 (Continuous Performance Testing — G9.6):** [docs/Task3_Continuous_Perf_Proposal.md](docs/Task3_Continuous_Perf_Proposal.md)
- **AI Critique (200–300 từ):** [docs/AI_Critique_HW05.md](docs/AI_Critique_HW05.md)
- **AI Audit Report (Phụ lục bắt buộc):** [docs/AI_Audit_Report_HW05.md](docs/AI_Audit_Report_HW05.md)
- **Tài liệu SUT tham chiếu:** [api_specification.md](api_specification.md) • [setup_guide.md](setup_guide.md)
- **Video Demo (YouTube Unlisted):** https://youtu.be/hllFp1za7JQ
