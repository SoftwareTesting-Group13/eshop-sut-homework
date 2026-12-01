# Task 2 — AI analysis & misinterpretation hunt (10 điểm)

> Phần "AI analysis" là output của AI (Muse Spark 1.3 qua OpenCode, xem AI Audit AI-HW05-014).
> Phần "human review" là của sinh viên, đối chiếu từng con số với `.jtl` gốc.

---

## 1. AI analysis output (first pass — chưa review)

### 1.1. Bảng tổng hợp từ 4 run chính thức

| Run | Samples | Errors | RPS | Avg (ms) | p95 tệ nhất | Max (ms) |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| Load (30 VU, 10′) | 6806 | 0 | 11.39 | 2–5 | 8 (checkout) | 88 (my-orders) |
| Stress (10→150 VU, 15′) | 56049 | 0 | 62.44 | 2–5 | 7 (checkout) | **748 (checkout)** |
| Spike (200 VU, 5′) | 46985 | 0 | 157.30 | 2–5 | 7 (checkout) | 374 (product detail) |
| Soak (100 VU, 12′) | 27426 | 0 | 38.21 | 2–5 | 7 (checkout) | 93 (checkout) |

Xu hướng RPS/phút: Load phẳng ~700/phút; Stress tăng tuyến tính 472→4491/phút theo ramp; Spike vọt ngay ~9500/phút và giữ; Soak phẳng ~2400/phút.

### 1.2. Ngưỡng đề xuất (AI)

| Endpoint group | Ngưỡng pass/fail đề xuất |
| --- | --- |
| Auth-heavy (`POST /api/login`) | p95 < 50ms, error < 1% |
| Read-heavy (`GET /api/products*`) | p95 < 30ms, error < 1% |
| Transactional (`POST /api/cart`, `/checkout`) | p95 < 100ms, error < 1% |
| Hệ thống | RPS sustained ≥ 30 mà không tăng p95 quá 20% so với baseline Load |

### 1.3. Tối ưu đề xuất (AI)

1. Thêm database index cho cột `products(name)` để tăng tốc search.
2. Bật SQLite WAL mode để giảm tranh chấp đọc/ghi.
3. Thêm connection pool cho database.
4. Chạy Node dưới `cluster` (multi-process) để dùng hết 8 core.
5. Thêm phân trang cho `GET /api/products`.
6. Tăng RAM backend / máy test để chịu tải cao hơn.

---

## 2. Human review — misinterpretation hunt

Mỗi dòng: AI nói gì → số đúng trong `.jtl` → loại lỗi → vì sao AI sai.

| # | AI nói (first pass) | Số đúng từ `.jtl` | Loại lỗi | Vì sao AI sai |
| ---: | --- | --- | --- | --- |
| M1 | "p95 checkout Stress ≈ 5ms (lấy cột avg)" | p95 checkout Stress = **7.0ms** (percentile 95 của `elapsed`, `results/stress/23120223_Stress_20261201.jtl`, n=9303) | Nhầm average với percentile | Đọc bảng summary mà không tự tính percentile từ log thô |
| M2 | "Max 748ms ở Stress là dấu hiệu checkout nghẽn ghi" | 748ms là **1 sample duy nhất** trong 56049 (label checkout, code 200, p99 chỉ 12ms) — outlier khởi động/GC, không phải xu hướng | Suy diễn từ 1 điểm max | Không so max với p99; không kiểm tra tần suất |
| M3 | "Throughput Stress 62.4 req/s" (hiểu là 62 workflow/s) | 62.44 là **samples/s**; mỗi workflow = 6 request → ≈ **10.4 workflow/s** | Nhầm đơn vị sample với transaction | Không hiểu workflow 6 bước trong plan |
| M4 | "CPU backend ≤32% nên còn dư 2/3 capacity" | 32% là **% 1 core** (Node đơn luồng; sampler `ps pcpu`). Máy 8 core → backend dùng tối đa ~1 core, tương đương **~4% toàn máy** | Nhầm % core với % máy | Thiếu ngữ cảnh Node single-thread + số core M1 |
| M5 | "RSS Load 34→46MB = rò rỉ bộ nhớ (cart in-RAM)" | Soak 12′ cho RSS **răng cưa 49–127MB, cuối 53MB** — dao động GC, không tăng đơn điệu; +12MB/10′ ở quy mô này không kết luận được leak | Kết luận vội từ 2 điểm đầu-cuối | Không xem chuỗi thời gian đầy đủ trong `backend-resources.csv` |

## 3. Đánh giá khuyến nghị tối ưu: feasible / hallucinated

| # | Khuyến nghị | Kết luận | Lý do (gắn với code SUT) |
| ---: | --- | --- | --- |
| 1 | Index `products(name)` cho search | **Hallucinated** | Search là `LIKE '%...%'` (wildcard đầu) — index B-tree không dùng được. Muốn nhanh phải FTS5 hoặc tiền tố `LIKE 'abc%'`. Index vẫn tốn ghi mà không tăng tốc đọc. |
| 2 | Bật SQLite WAL | **Feasible** | Giảm khóa đọc/ghi (`SQLITE_BUSY` khi checkout đồng thời), 1 dòng config, rủi ro thấp. Không sửa được nghẽn ghi tuyệt đối nhưng tăng ổn định. |
| 3 | Connection pool | **Feasible một phần** | Pool giúp xếp hàng gọn nhưng `sqlite3` vẫn serialize ghi trên 1 file — không tăng throughput ghi, chỉ chống sập client. |
| 4 | Node `cluster` đa process | **Hallucinated** (với SUT hiện tại) | `userCarts` nằm RAM từng process → request cùng user rơi sang worker khác nhau sẽ mất/không thấy giỏ — **sai chức năng**. Muốn cluster phải externalize cart (Redis/DB) trước. |
| 5 | Phân trang `GET /api/products` | **Feasible** | Response hiện trả toàn bộ bảng; phân trang giảm payload read-heavy, cải thiện p95/p99 khi data lớn. |
| 6 | Tăng RAM | **Không giải quyết gốc** | RSS cả run < 150MB (<1% RAM 16GB) — RAM không phải bottleneck; cart RAM tăng vô hạn thì thêm RAM chỉ kéo dài thời gian tới OOM. |

**Kết luận Task 2:** SUT đạt mọi ngưỡng AI đề xuất với biên độ lớn (p95 tệ nhất 8ms so với ngưỡng 30–100ms). 2/6 khuyến nghị khả thi ngay (WAL, phân trang), còn lại hoặc sai kỹ thuật hoặc chữa sai bệnh.
