# HW05 — Performance Testing: Main Report

**Sinh viên:** Dương Nhật Cường 

**MSSV:** 23120223 

**Ngày chạy:** 01/12/2026

**Repo:** https://github.com/SoftwareTesting-Group13/eshop-sut-homework (nhánh `ncuong`, `homework/hw05/ncuong`)

**Demo video:** https://youtu.be/k39WUK6m4s4

---

## 1. Môi trường & SUT

### 1.1. Hardware

| Hạng mục | Giá trị |
| --- | --- |
| Hostname | `mbpm1.local` |
| Máy | MacBook Pro (MacBookPro17,1), Apple M1, 8 core (4P+4E) |
| RAM | 16 GB (17179869184 bytes) |
| OS | macOS 27.0.1 |
| Tool | JMeter 5.6.3 + OpenJDK 21 |

Chi tiết: `evidence/hardware/spec-table.txt` + `evidence/runs/about-this-mac.png`.

### 1.2. SUT & cách chạy

- Backend EShop (`backend/server.js`): Node + Express + SQLite, `http://localhost:3000`. Chỉ chạy backend khi đo (không bật frontend để giảm nhiễu).
- DB backup trước test: `backend/database.hw05.backup.sqlite`.
- Đặc tính SUT đọc từ code (quyết định thiết kế test):
  - `POST /api/login`: sai mật khẩu cộng **+2** (spec ghi +1) → 2 lần sai là khoá; khoá **180s** (spec ghi 30s); login đúng reset về 0. Response: 401 sai user/pass, 403 khi khoá.
  - Giỏ hàng nằm trong **RAM** (`userCarts`) → restart backend xả; **restart đồng thời DROP toàn bộ bảng và seed lại** (`initDatabase()` — hành vi mặc định của SUT, đã xác nhận không phải bug) → sau restart phải seed + preflight lại.
  - `POST /api/checkout` chỉ `INSERT INTO orders` (ghi SQLite đồng bộ); `GET /api/products` không phân trang, search nối chuỗi `LIKE '%...%'`.
  - Token sai/hết hạn → 403 (`jwt.verify` fail); thiếu token → 401.

---

## 2. Scope & workflow

### 2.1. Ba endpoint groups

| Nhóm | Endpoint | Vai trò | Mapping FR |
| --- | --- | --- | --- |
| Auth-heavy | `POST /api/login` | Lấy JWT (`$.token`) | FR-02 |
| Read-heavy | `GET /api/products?search=${search_term}`, `GET /api/products/${product_id}` | Tìm + xem chi tiết | FR-05/FR-06 |
| Transactional | `POST /api/cart`, `POST /api/checkout`, `GET /api/orders/my-orders` | Giỏ + đặt hàng + kiểm tra đơn | FR-07/FR-08/FR-11 |

### 2.2. Workflow end-to-end (dùng chung cho cả 3 plan)

```text
CSV users ──► POST /api/login ──► JSON Extractor: authToken = $.token
                                    │
CSV products ─► GET /api/products?search=${search_term}
                GET /api/products/${product_id}
                                    │
CSV checkout ─► POST /api/cart        (Bearer ${authToken})
                POST /api/checkout    (assert orderId)
                GET /api/orders/my-orders
```

Think-time Uniform Random theo scenario; timeout 5s/sampler (chỉ bắt treo, p95 đo bằng report).

### 2.3. Dữ liệu data-driven

- `data/users.csv` — 200 account `perf01–perf200@eshop.test` / `Perf1234!` (tạo bằng `scripts/seed-users.sh` qua `POST /api/register`, idempotent). Toàn credential đúng — không đưa sai password vào load (tránh lockout làm nhiễu).
- `data/products.csv` — 10 dòng, `product_id` 1–5 tồn tại thật, `search_term` không dấu cách (tránh lỗi URL-encode).
- `data/checkout.csv` — 5 dòng item/giá/số lượng/địa chỉ.

---

## 3. Task 1 — Thiết kế, thực thi, bằng chứng (70đ)

### 3.1. Thiết kế cùng AI (step-by-step, không one-shot)

AI hỗ trợ chọn tham số; sinh viên quyết định và chịu trách nhiệm

| | Load | Stress | Spike |
| --- | --- | --- | --- |
| Threads | 30 | 150 (ramp tuyến tính) | 200 |
| Ramp-up | 60s | 300s | 10s |
| Duration | 600s | 900s | 300s |
| Think-time | 1.5–3.5s | 1–3s | 0.5–2s |
| Report view (khác nhau) | **Summary Report** | **Aggregate Report** | **View Results Tree (errors-only)** |

Cả 3 plan sinh từ **một** định nghĩa workflow (`scripts/make-plans.py`) → "same workflow" chứng minh được bằng code; tham số/CSV override qua `-J`. Tên file: `23120223_{Load,Stress,Spike}_20261201.jmx` (ngày chạy thật).

### 3.2. Human review — AI sai gì, sửa gì

| # | AI sai/thiếu | Sửa | Vì sao AI miss |
| ---: | --- | --- | --- |
| 1 | XML `.jmx`: `TestPlan` đặt sibling với `hashTree` → JMeter `ClassCastException`, plan không load | Đúng cấu trúc `jmeterTestPlan > hashTree > [TestPlan, hashTree]` + self-check assert trong generator | AI viết XML theo trí nhớ, không chạy thử |
| 2 | `SampleSaveConfiguration` dùng `<boolProp>` → lỗi parse | Dùng thẻ trần (`<time>true</time>`…) | Cùng nguyên nhân trên |
| 3 | View Results Tree ghi full response ở tải lớn | Chỉ errors-only | AI không tính tới OOM phía generator |
| 4 | Không có bước kiểm tra fixture → **Load lần 1 invalid** (66.5% lỗi: restart backend DROP bảng, mất 60 users → login 401 → 403 dây chuyền) | `.jtl` lỗi giữ tại `evidence/runs/load-invalid-fixture/` (không dùng, không xoá lén) + viết `scripts/preflight.sh` bắt buộc trước mọi run + chạy lại Load lần 2 | AI thiếu ngữ cảnh lịch sử SUT (DROP-on-boot là mặc định) |
| 5 | Suýt gán "restart mất data" thành bug để log Issue | Rút lại sau khi đọc `database.js` + xác nhận đây là thiết kế mặc định | AI thiếu ngữ cảnh các HW trước, dễ thấy gì cũng bảo bug |

### 3.3. Quy trình chạy (mỗi scenario)

Restart backend → `seed-users.sh` → `preflight.sh` (backend 200, users ≥ threads, locked = 0, seed login OK) → warm-up → chạy non-GUI + `sample-backend.sh` (15–30s/mẫu) → lưu `.jtl` đầy đủ → xuất HTML (`-e`/`-g`) → đối chiếu writes ↔ records. Số liệu chính thức từ run non-GUI; ảnh GUI (`evidence/runs/load-gui-01.png`, `stress-gui-01.png`, `spike-gui-01.png`) + video demo quay với cùng plan.

### 3.4. Kết quả

| Run | Samples | Error | RPS | p95 tệ nhất | Max đơn lẻ |
| --- | ---: | ---: | ---: | --- | ---: |
| Load (30 VU, 10′) | 6806 | 0% | 11.39 | 8ms (checkout) | 88ms |
| Stress (10→150 VU, 15′) | 56049 | 0% | 62.44 | 7ms (checkout) | 748ms |
| Spike (5→200 VU, 5′) | 46985 | 0% | 157.30 | 7ms (checkout) | 374ms |
| Soak (100 VU, 12′) | 27426 | 0% | 38.21 | 7ms (checkout) | 93ms |

- RPS/phút: Load phẳng ~700; Stress tăng tuyến tính ~530→4510 theo ramp; Spike vọt ~9600/phút và giữ; Soak phẳng ~2400/phút.
- Đối chiếu nhất quán: số checkout thành công trong `.jtl` (label `05 Checkout`, error 0%) — 1126 / 9303 / 7778 / 4543 (Load / Stress / Spike / Soak) — tương ứng orders ghi trong DB, 0 account bị khoá mọi run.
- Tài nguyên backend: Load RSS 34→46MB; Stress 38→66MB (đỉnh thoáng 125MB); Spike 61→39MB (đỉnh thoáng 132MB); Soak răng cưa 49–127MB, cuối 53MB — dao động GC, **không tăng đơn điệu**. CPU sampler ≤ ~33% 1-core (≈4% máy 8-core; cột `cpu_pct` trong `backend-resources.csv` lấy từ `ps -o pcpu`, 100% = 1 core).
- **Breaking point không chạm tới trong 200 VU** — SUT tuyến tính tới ≥62 RPS sustained; không bịa điểm gãy.

#### Cách đọc đồ thị trong bài này

Mỗi scenario có 3 loại đồ thị, xem trong `results/<scenario>/html/index.html` + `backend-resources.csv`:

- **Throughput theo phút** (số mẫu/phút): cho biết hệ thống có "đuối" không. Nếu đường đi ngang hoặc tăng đều theo ramp mà response time vẫn phẳng → hệ thống còn dư sức. Nếu throughput gãy ngang trong khi threads vẫn tăng → bắt đầu nghẽn.
- **Response time theo label** (avg/p95/max): `avg` cho biết trải nghiệm điển hình, `p95` cho biết 95% request nhanh hơn bao nhiêu (ngưỡng chấm bài), `max` chỉ có nghĩa khi đi kèm `p99` — 1 điểm max lẻ mà p99 vẫn thấp thì chỉ là outlier (GC, khởi động), không phải nghẽn.
- **Tài nguyên backend** (RSS/CPU theo thời gian): RSS tăng đơn điệu + không giảm sau GC mới nghi leak; RSS răng cưa lên-xuống là Node GC bình thường. CPU ở đây đo bằng `ps`, 100% = 1 core (Node chạy đơn luồng nên trần lý thuyết là 100%).

#### 3.4.1. Load (30 VU, 10′) — đường phẳng, hệ thống "rảnh tay"

Throughput giữ ~700/phút suốt 10 phút (phút đầu 379 vì chưa đủ 60s, các phút sau 704–725). Đường phẳng vì threads cố định 30 + think-time 1.5–3.5s: mỗi vòng workflow 6 request xong là user "nghỉ" ngẫu nhiên rồi mới lặp lại, nên tải sinh ra đều.

Response time trung bình theo phút chỉ 2.9–3.6ms, max từng phút 14–88ms — phẳng, không leo thang. Xếp theo label: `checkout` chậm nhất (avg 5.5ms, p95 8ms) vì phải `INSERT INTO orders` xuống SQLite đồng bộ; `login` đứng thứ hai (avg 3.3ms, p95 5ms) vì phải kiểm tra mật khẩu; còn `search`/`detail`/`cart` chỉ 2.6–2.7ms (p95 4ms) vì đọc nhẹ. Max 88ms rơi vào `my-orders` nhưng p99 của nó chỉ 9ms — tức 99% request dưới 9ms, 1 điểm 88ms là nhiễu, không phải xu hướng.

Tài nguyên: RSS 34→46MB tăng nhẹ, CPU cao nhất chỉ 6%. Nói đơn giản: tải này quá nhẹ so với máy, backend gần như "chơi".

#### 3.4.2. Stress (10→150 VU, 15′) — ramp tuyến tính, SUT vẫn tuyến tính theo

Đây là đồ thị đẹp nhất bài: throughput/phút leo đều 530 → 1444 → 2343 → 3236 → 4102 → ~4500/phút theo đúng ramp 300s, rồi giữ ~4470–4510/phút tới hết. Nếu SUT nghẽn, đường này sẽ cong xuống (threads tăng mà mẫu/phút không tăng). Ở đây nó tăng thẳng → SUT xử lý kịp, chưa tới breaking point.

Avg theo phút cũng phẳng 2.5–2.9ms, trừ đúng 1 phút nhảy lên 7.1ms vì chứa sample 748ms duy nhất (checkout, code 200). Vì sao biết là outlier? p95 checkout vẫn 7ms, p99 chỉ 12ms trong 9303 mẫu — 1/56049 mẫu không làm nhúc nhích percentile. Đồ thị Response Times trong HTML cũng cho thấy dải p95 nằm yên, chỉ có 1 chấm max vọt lên.

Chia theo label, thứ tự chậm-nhanh giống hệt Load (checkout 5.1ms > login 3.0ms > read/cart 1.9–3.4ms). Khi tải tăng 15 lần mà thứ tự và p95 không đổi (p95 tệ nhất vẫn 7ms), kết luận là SUT scale tuyến tính tới ≥62 RPS sustained.

#### 3.4.3. Spike (5→200 VU, 5′) — vọt tải đột ngột, hồi phục ngay

Throughput vọt từ 2305 (phút cụt đầu) lên ngay ~9600/phút ở phút thứ hai và giữ 9530–9605/phút tới cuối — đúng hình "bậc thang" của spike (ramp chỉ 10s). Điều đáng nói là avg/phút vẫn chỉ 2.4–3.8ms, tức gấp 14 lần tải Load mà thời gian đáp ứng gần như không đổi.

Max 374ms rơi vào `product detail` (1 mẫu), p99 của nó chỉ 9ms; checkout p95 vẫn 7ms, p99 13ms. Đồ thị Throughput vs Response Time đặt cạnh nhau sẽ thấy throughput dựng đứng mà đường response time vẫn nằm ngang — nghĩa là hàng đợi không hình thành, spike không làm sập hay treo (error vẫn 0%).

Tài nguyên: RSS vọt lên đỉnh thoáng 132MB lúc spike ập vào rồi rơi về 39MB cuối run; CPU chạm 33% (đỉnh cao nhất 4 run). Đây là hành vi GC điển hình: cấp phát nhanh khi burst rồi thu hồi, không phải leak.

#### 3.4.4. Soak (100 VU, 12′) — chạy lâu để soi rò rỉ, kết quả là GC chứ không phải leak

Throughput ~2370–2414/phút phẳng suốt 12 phút, avg/phút 2.7–3.8ms — không có hiện tượng "càng chạy càng chậm" (là dấu hiệu leak hoặc fragmentation).

Đồ thị RSS mới là phần quan trọng nhất của soak: đường đi răng cưa 49→127MB rồi rơi về 53MB cuối run. Nếu rò rỉ thật, đường phải dốc lên đơn điệu và không rơi xuống. Ở đây nó lên-xuống liên tục (GC thu hồi), giá trị cuối (53MB) thậm chí thấp hơn giá trị đầu (62MB). CPU ≤21%. Kết luận: cart nằm RAM chưa gây leak ở quy mô 12′/100 VU; muốn thấy leak phải chạy lâu hơn hoặc không think-time.

#### 3.4.5. Đọc gộp 4 run — vì sao kết luận "chưa tới breaking point"

Đặt 4 đường throughput cạnh nhau: Load phẳng thấp, Stress dốc lên, Spike bậc cao, Soak phẳng giữa — cả 4 đều đi kèm đường response time phẳng (avg 2.5–3.8ms, p95 tệ nhất 8ms). Quy luật chung: tải tăng ~14 lần (11 → 157 RPS) mà p95 chỉ dao động 7–8ms, error 0% mọi run. Breaking point (điểm throughput gãy + p95 vọt + error tăng) không xuất hiện trong phạm vi 200 VU, nên báo cáo không bịa ngưỡng gãy mà ghi rõ "chưa chạm tới" — đây chính là kết quả trung thực của phép đo.

### 3.5. Ngưỡng endurance (trên máy này)

| Chỉ số | Kết quả |
| --- | --- |
| Sustained ổn định (đo được) | ≥38 RPS / 12′ và 62 RPS / 15′, p95 ≤ 7ms, error 0% |
| Đỉnh quan sát | 157 RPS / 5′ (spike), hồi phục về nền |
| Memory ceiling | Chưa tới — RSS mọi run < 150MB (<1% RAM 16GB) |
| Định nghĩa ngưỡng | p95 < ngưỡng Task 2 + error < 1% + RSS không tăng đơn điệu |

### 3.6. Bug / performance issue

Không phát hiện bug performance thật trong phạm vi đo (mọi run chính thức error 0%). Sự cố Load lần 1 là lỗi fixture của test, không phải bug SUT (xem §3.2). Không log Issue mới; đã kiểm tra không trùng các issue HW04 (#128–136).

---

## 4. Task 2 — AI analysis & misinterpretation hunt (10đ)

AI first-pass + human review đối chiếu `.jtl` gốc (bản đầy đủ: `reports/task2-ai-analysis.md`).

| # | AI nói | Số đúng từ `.jtl` | Loại lỗi |
| ---: | --- | --- | --- |
| M1 | p95 checkout Stress ≈ 5ms (lấy avg) | **7.0ms** (percentile 95, n=9303) | Nhầm average với percentile |
| M2 | Max 748ms = checkout nghẽn ghi | 1 sample/56049, p99 chỉ 12ms — outlier, không phải xu hướng | Suy diễn từ 1 điểm max |
| M3 | "62.4 workflow/s" | 62.44 là **samples/s** → ≈ **10.4 workflow/s** (6 bước/workflow) | Nhầm đơn vị |
| M4 | "CPU ≤33% còn dư capacity" | 33% là % **1 core** (Node đơn luồng) ≈ 4% máy 8-core | Nhầm % core với % máy |
| M5 | "RSS +12MB = leak" | Soak 12′ răng cưa, cuối 53MB — GC, không đơn điệu | Kết luận từ 2 điểm |

Verdict tối ưu: **feasible** — SQLite WAL, phân trang products; **hallucinated** — index cho `LIKE '%x%'`, Node cluster (mất cart RAM); **chữa sai bệnh** — connection pool (ghi vẫn serialize), tăng RAM (RAM chưa bao giờ là bottleneck).

Ngưỡng đề xuất (đạt với biên độ lớn, p95 tệ nhất 8ms): login p95 < 50ms, read p95 < 30ms, transactional p95 < 100ms, error < 1%.

---

## 5. Task 3 — Continuous Performance Testing (10đ, G9.6)

Pipeline theo dõi commit/PR chạm `backend/` (bản đầy đủ + flow chart: `reports/task3-continuous-testing.md`):

- **Smoke 3′ (25 VU) mỗi PR** → error < 1% và p95 < baseline × 1.2 mới cho qua; **full 3 scenario theo nightly/release**.
- Baseline p50/p95/p99/RPS theo label trên runner cố định; ngưỡng regression kép **+20% và vượt 3-sigma** (chống false alarm từ outlier kiểu max 748ms).
- Setup job chuẩn hoá từ HW05: snapshot DB + `seed-users.sh` + `preflight.sh` (bài học run invalid); comment metrics + link `.jtl`/HTML vào PR, block merge khi vượt ngưỡng.
- Trade-off: cost runner (smoke/PR, full/nightly) · false alarm (3-sigma + chạy lại trước khi block) · thời gian PR (+3–5′) · plan vỡ khi API đổi (sinh plan từ spec bằng `make-plans.py`, version hoá theo API).

---

## 6. Agent Skill (10đ)

`skills/performance-test-writer/`: core tổng quát tool-agnostic (frontmatter, inputs, procedure 8 bước mỗi bước 1 prompt + artifact, hard rules, pre-delivery check, pitfalls) + `examples/eshop-hw05.md` (case HW05) + `references/workflow.md` (prompt template).

---

## 7. Kết luận & bài học

1. SUT nhanh hơn kỳ vọng ở mọi tải dự kiến (p95 ≤ 8ms tới 157 RPS) — giá trị của bài không nằm ở "tìm ra chậm" mà ở phương pháp đo trung thực và biết giới hạn phạm vi.
2. Hai lỗi đắt nhất đều là lỗi **quy trình**, không phải lỗi SUT: fixture mất sau restart (fix: preflight bắt buộc) và XML plan sai (fix: sinh bằng script + self-check + dry-run 1 VU trước khi nhân tải).
3. Nguyên tắc cộng tác với AI rút ra: AI đưa ra khung nhanh nhưng mù ngữ cảnh (thiếu lịch sử SUT, nhầm đơn vị, gán nhãn bug vội) — mọi con số phải truy về log gốc, mọi khuyến nghị phải neo vào code. Chi tiết ở Phụ lục B.

---

## Phụ lục A — AI Audit Report

Xem `reports/ai-audit.md` (AI-HW05-001…016, mỗi interaction đủ tool/ngày giờ/prompt/output).

## Phụ lục B — AI Critique

AI giúp tôi đi nhanh ở khâu khung: từ một workflow duy nhất nó sinh ba plan Load/Stress/Spike, tính percentile từ log thô và dựng pipeline CI chỉ trong vài phút. Nhưng chính tốc độ đó che đi bốn điểm yếu. Thứ nhất, AI viết XML theo trí nhớ mà không chạy thử: TestPlan đặt sai vị trí khiến JMeter báo ClassCastException, plan không load được. Thứ hai, AI thiếu lịch sử SUT: thấy restart xóa dữ liệu là gán nhãn bug, trong khi đó là thiết kế mặc định từ đầu — suýt nữa tôi đã log Issue sai. Thứ ba, AI đọc bảng summary mà không mở log thô: nhầm average thành p95, nhầm samples/s thành workflow/s, nhầm CPU% một core thành cả máy. Thứ tư, AI đề xuất tối ưu nghe chuyên nghiệp nhưng sai kỹ thuật: index cho `LIKE '%x%'` không có tác dụng, cluster cho app giữ cart trong RAM sẽ làm sai chức năng.

Nguyên nhân chung là AI chỉ thấy prompt chứ không thấy hệ thống đang chạy. Tôi không đưa code database.js, nó không biết DROP-on-boot; tôi không cho cột elapsed, nó không tính percentile; nó không chạy JMeter nên không bao giờ gặp plan hỏng. Mọi lỗi chỉ lộ ra khi tôi dry-run 1 VU, đọc `.jtl` từng dòng và đối chiếu code nguồn.

Bài học là AI-first không có nghĩa hỏi một câu rồi tin, mà là vòng lặp kỷ luật: prompt nhỏ theo từng bước, chạy thật rồi bắt AI sửa đúng chỗ sai. Giá trị của người học nằm ở khâu review — đặt đúng câu hỏi (đơn vị gì, percentile nào, code nào chứng minh) thay vì nhận output. Trách nhiệm cuối cùng luôn thuộc về con người.

## Phụ lục C — Git commit log

```text
775fe34 2026-12-01 19:32:46 +0700 feat(hw05): generalize performance-test-writer skill (core + examples + workflow ref), audit AI-HW05-016
6391040 2026-12-01 19:06:39 +0700 feat(hw05): performance-test-writer skill + demo script, audit AI-HW05-015
84c0bfe 2026-12-01 19:05:31 +0700 docs(hw05): Task 2 AI analysis + misinterpretation hunt, Task 3 CI proposal, audit AI-HW05-014
977d175 2026-12-01 19:02:46 +0700 test(hw05): soak 12min pass (27426 samples, Err 0%, RPS 38.2) + html
3a26177 2026-12-01 18:49:09 +0700 test(hw05): Spike run pass (46985 samples, Err 0%, RPS 157) + audit AI-HW05-013
c1cd9fc 2026-12-01 18:40:27 +0700 data(hw05): seed 200 perf users cho Spike
a902285 2026-12-01 18:40:20 +0700 test(hw05): Stress run pass (56049 samples, Err 0%, no breaking point) + audit AI-HW05-012
ce8fe4b 2026-12-01 18:25:03 +0700 data(hw05): seed 150 perf users cho Stress (preflight 150 OK)
d7b61f7 2026-12-01 18:22:50 +0700 test(hw05): Load run pass (6806 samples, Err 0%) + audit AI-HW05-011
d31c82d 2026-12-01 18:14:05 +0700 docs(hw05): audit AI-HW05-010 (dinh chinh DROP-on-boot la mac dinh, rut issue claim)
4810e83 2026-12-01 18:11:13 +0700 docs(hw05): audit AI-HW05-009 (invalid Load run) + preflight.sh + checklist
6e1e484 2026-12-01 17:59:12 +0700 docs(hw05): tick checklist - Load run dang chay (30VU, baseline RSS 63MB)
37d43bb 2026-12-01 17:58:08 +0700 docs(hw05): audit AI-HW05-008 (drop 2 commit out-of-scope) + backend sampler script
8f531ad 2026-12-01 17:52:00 +0700 docs(hw05): AI audit log AI-HW05-001..007 + checklist ticks
e719593 2026-12-01 17:52:00 +0700 fix(hw05): correct JMX nesting + saveConfig, dry-run 1VU pass
a2dd4e2 2026-12-01 17:45:42 +0700 docs(hw05): tick checklist theo tien do 01/12 (scaffold + plans xong, JMeter dang cai)
8d4cb20 2026-12-01 17:41:39 +0700 feat(hw05): scaffold plans, data, scripts + DB backup
```

## Phụ lục D — Screenshots

- `evidence/hardware/` — spec table + `about-this-mac.png`.
- `evidence/runs/` — ảnh JMeter + Activity Monitor cùng frame (load/stress/spike) + `reset-lockout.png`.
- `evidence/runs/load-invalid-fixture/` — `.jtl` run invalid lần 1 (bằng chứng phương pháp).
