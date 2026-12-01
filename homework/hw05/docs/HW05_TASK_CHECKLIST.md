# HW05 — Performance Testing: Kế hoạch triển khai chi tiết

> Nguồn: [`2026.HW05.Performance Testing_En.md`](./2026.HW05.Performance%20Testing_En.md) (chuyển từ PDF đề bài).
> Bài **cá nhân**, 10 giờ, nộp Moodle. Tổng **100 điểm**.
> Sinh viên: **Dương Nhật Cường — 23120223**, thư mục làm bài `homework/hw05/ncuong/`, nhánh `ncuong`.
> Mọi con số/parameter dưới đây là **gợi ý khởi điểm**, phải hiệu chỉnh theo kết quả chạy thật và ghi lại lý do.

---

## Tiến độ (cập nhật 01/12/2026 17:45 — commit `8d4cb20`)

| Phase | Trạng thái | Ghi chú |
| --- | :---: | --- |
| Scaffold `homework/hw05/ncuong/` + backup DB + chạy backend | ✅ | `backend/database.hw05.backup.sqlite`; backend `localhost:3000` OK |
| Seed data: 60 users + `products.csv` + `checkout.csv` | ✅ | `seed-users.sh` → created=60, skipped=0 |
| Sinh 3 plan JMeter từ 1 workflow chung | ✅ | `23120223_{Load,Stress,Spike}_20261201.jmx`, XML hợp lệ, listener 3 loại khác nhau |
| Script tiện ích (`jtl-stats`, `reset-db`, `teardown` + lệnh uninstall) | ✅ | `scripts/` |
| Hardware spec table | ✅ | `evidence/hardware/spec-table.txt` (`mbpm1.local`, M1, 16GB) — còn thiếu ảnh chụp màn hình |
| Cài JDK (Temurin) + JMeter | ✅ | Temurin cần sudo → bỏ; `jmeter 5.6.3` + `openjdk@21` qua brew OK |
| Dry-run 1 VU kiểm tra token/cart/checkout | ✅ | 32 samples, Err 0% (17:50) — plan chạy được, phát hiện & sửa 2 lỗi XML do AI sinh |
| Sửa lỗi `.jmx` (TestPlan/hashTree nesting, saveConfig) | ✅ | generator có self-check cấu trúc từ nay |
| Chạy Load lần 1 (30 VU, 10′) | ⚠️ INVALID | fixture bị xoá do restart backend (DROP TABLE on boot) → login 401 hàng loạt; `.jtl` giữ tại `evidence/runs/load-invalid-fixture/`, không dùng làm kết quả |
| Chạy Load lần 2 (30 VU, 10′) + thu `.jtl` + HTML + sampler | ✅ | pass 01/12 18:20: 6806 samples, Err 0%, RPS 11.39, p95 max 8ms (checkout); RSS 34→46MB, CPU ≤6% |
| Chạy Stress (10→150 VU, ramp 300s, 15′) + reset lockout + evidence | ✅ | pass 01/12 18:39: 56049 samples, Err 0%, RPS 62.4, p95 max 7ms; 9303 orders, locked=0; RSS 38→66MB (đỉnh thoáng 125MB). **Không gãy trong phạm vi 150 VU** |
| Chạy Spike (5→200 VU, ramp 10s, 5′) + evidence | ✅ | pass 01/12 18:47: 46985 samples, Err 0%, RPS 157.3, p95 max 7ms; 7778 orders, locked=0; RSS 61→39MB (đỉnh thoáng 132MB) — hồi phục tốt |
| Chạy soak 12′ (100 VU, reuse Load plan) + chốt ngưỡng endurance | ✅ | pass 01/12 19:02: 27426 samples, Err 0%, RPS 38.2 phẳng; RSS răng cưa 49–127MB cuối 53MB — không leak. Ngưỡng: sustained ≥38 RPS, đỉnh 157 RPS, breaking point không chạm tới trong 200 VU |
| Task 2 (AI analysis + misinterpretation hunt) | ✅ | `reports/task2-ai-analysis.md`: 5 misinterpretations kèm số `.jtl`, verdict 2 feasible/2 hallucinated/2 sai bệnh |
| Task 3 (CI proposal) + Agent Skill | ✅ | `reports/task3-continuous-testing.md` (flow Mermaid + trade-off) + `skills/performance-test-writer/` (SKILL + demo-script; video do bạn quay) |
| Report + audit + critique + video + zip nộp | 🔄 | main report + README + critique + PDF + evidence ảnh + video (cần bạn) + zip |
| Task 2 (AI analysis + misinterpretation hunt) | ⬜ | chưa tới |
| Task 3 (CI proposal) + Agent Skill | ⬜ | chưa tới |
| Report + audit + critique + video + zip nộp | ⬜ | video cần bạn quay |

> Chú thích: ✅ xong · 🔄 đang chạy · ⏳ chờ bước trước · ⬜ chưa tới

---

## 0. TL;DR — điều kiện đạt & điểm

| # | Hạng mục | Yêu cầu tối thiểu | Bằng chứng bắt buộc | Điểm |
| ---: | --- | --- | --- | ---: |
| 1 | Load testing | 1 plan Load, cùng workflow end-to-end, data-driven, 1 report view riêng | `.jmx` + `.jtl` + HTML report + screenshot tool & resource + video | 30 |
| 2 | Stress testing | 1 plan Stress, cùng workflow, report view khác | như trên + bước reset lockout | 20 |
| 3 | Spike testing | 1 plan Spike, cùng workflow, report view khác | như trên | 20 |
| 4 | AI analysis + misinterpretation hunt | AI phân tích `.jtl`, chỉ ra chỗ AI đọc sai kèm **trích số đúng từ log** | mục trong report + prompt/output trong AI audit | 10 |
| 5 | Continuous Performance Testing proposal (G9.6) | mô hình CI theo dõi commit, quyết định chạy perf test, cảnh báo p95 regression + flow chart + trade-off | mục kết luận + hình | 10 |
| 6 | Agent Skill | skill tái sử dụng cho workflow perf-test + log-analysis, kèm video demo riêng | `skills/` + link YouTube | 10 |
| — | AI Audit Report | từng interaction: tool / ngày giờ / prompt / output | `reports/ai-audit.md` + PDF | bắt buộc |
| — | AI Critique | 200–300 từ, đúng 3 câu hỏi | `reports/ai-critique.md` + PDF | bắt buộc |
| — | Main report | Markdown + PDF | `reports/main-report.md` + PDF | bắt buộc |
| — | Git commit log | mỗi bước ≥1 commit, log dạng text | `git-commit-log.txt` | bắt buộc |
| — | README | bảng tự đánh giá + test summary + link video | `README.md` | bắt buộc |
| — | Bug report | bug/perf issue thật → GitHub Issue + screenshot | Issues + link trong report | khuyến khích |

**Rủi ro 0 điểm:** nộp trễ; thiếu bất kỳ tài liệu bắt buộc; copy bài kể cả prompt.
**Bằng chứng giả → 0:** tên file plan sai convention; `.jtl` chỉ nộp summary; video không có giọng bạn; hardware report có hostname khác các HW trước.

---

## 1. Bối cảnh SUT — những gì cần biết trước khi test

### 1.1. Chạy SUT

| Thành phần | Cách chạy | Cổng | Ghi chú cho perf test |
| --- | --- | --- | --- |
| Backend API | `cd backend && node server.js` | **3000** | Chỉ cần backend cho HW05; **không bật frontend** để giảm nhiễu tài nguyên |
| Frontend web/admin | không cần | 5173 / 5174 | Không dùng trong perf test |
| Database | SQLite `backend/database.sqlite` | — | Ghi đồng bộ, dễ bị `SQLITE_BUSY` khi ghi đồng thời |

> **Bắt buộc backup DB** trước khi test:
> `cp backend/database.sqlite backend/database.hw05.backup.sqlite`
> Khi cần chạy lại từ trạng thái sạch: `cp backend/database.hw05.backup.sqlite backend/database.sqlite`
> ⚠️ **Backend DROP toàn bộ bảng mỗi lần boot** (`initDatabase()` trong `backend/database.js`) — restart backend **xoá sạch** users/orders/products đã seed (đã dính 01/12: Load lần 1 invalid). Quy trình đúng: restart → `seed-users.sh` → `preflight.sh` → mới chạy. Backup `.hw05.backup.sqlite` cũng **chưa có** perf users (backup trước khi seed) nên restore xong phải seed lại.
> **Restart backend giữa các scenario**: giỏ hàng nằm trong biến RAM `userCarts`, không reset theo DB → nếu không restart, RSS tăng dần và làm sai "memory ceiling".

### 1.2. Endpoint groups & endpoint cụ thể

| Nhóm | Endpoint chọn | Vai trò trong workflow | Đặc điểm cần lưu ý |
| --- | --- | --- | --- |
| **Auth-heavy** | `POST /api/login` | Bước 1: lấy JWT | Có lockout: sai mật khẩu 2 lần là khoá (xem 1.3); chỉ dùng credential đúng trong load |
| **Read-heavy** | `GET /api/products?search=...`<br>`GET /api/products/:id` | Bước 2–3: search + xem chi tiết | Search dùng `LIKE '%...%'`; không phân trang → response phình theo số sản phẩm |
| **Transactional** | `POST /api/cart`<br>`POST /api/checkout` | Bước 4–5: thêm giỏ + đặt hàng | Cart là RAM; checkout ghi SQLite → điểm nghẽn ghi |

Workflow end-to-end dùng **chung cho cả 3 plan** (đúng yêu cầu "same end-to-end workflow"):

```text
CSV users ──► POST /api/login ──► (JSON Extractor: token)
                                     │
CSV products ─► GET /api/products?search=${search_term}
                GET /api/products/${product_id}
                                     │
CSV checkout ─► POST /api/cart (Bearer token)
                POST /api/checkout (Bearer token)
                GET /api/orders/my-orders (assert đơn vừa tạo)
```

Mapping FR: FR-02 (login/lockout) → FR-05/FR-06 (list/search/detail) → FR-07/FR-08/FR-11 (cart/checkout/history). Ghi rõ mapping này trong report để chứng minh "cover all three endpoint groups".

### 1.3. Điểm đặc biệt của SUT ảnh hưởng trực tiếp đến test design

| # | Thực tế trong code | Hệ quả với test | Cách xử lý |
| --- | --- | --- | --- |
| 1 | `login_attempts = user.login_attempts + 2` (spec: +1) | Chỉ **2 lần sai** là khoá, không phải 3 | Không đưa sai mật khẩu vào load; nếu test lockout thì tách riêng 1 thread |
| 2 | Khoá **180 giây** (`+180000 ms`), spec ghi 30 giây | Stress/Spike dễ "dính" khoá lâu | Reset DB + chờ/restart giữa run; ghi thành bug report |
| 3 | Login đúng reset `login_attempts = 0` | Có thể dùng lại account sau khi login đúng | CSV dùng credential đúng |
| 4 | Response khoá là **HTTP 403**, sai mật khẩu là **401** | Assertion phải phân biệt; AI hay coi 403 là lỗi server | Assert 200 + có `token`; log riêng 403 |
| 5 | Cart lưu trong RAM (`userCarts[userId].push`) | RSS tăng vô hạn khi soak | Restart backend trước mỗi run; đo RSS |
| 6 | Checkout chỉ `INSERT INTO orders` | Ghi đồng thời nhiều VU → dễ 500 `SQLITE_BUSY` | Đây là phát hiện perf/bug có giá trị |
| 7 | `GET /api/products` không phân trang; search nối chuỗi SQL | Response lớn; search `'` gây 500 | Có thể log bug robustness/perf |
| 8 | Không rate-limit login | Stress auth dễ đẩy CPU | Nêu trong nhận xét |

> Kiểm tra Issues hiện có (#128–#136 từ HW04) trước khi log bug mới để **không trùng**.

### 1.4. Tài khoản & dữ liệu

| Loại | Giá trị | Dùng cho |
| --- | --- | --- |
| Admin | `admin@eshop.com` / `Admin123!` | Không cần cho workflow |
| User | `test@eshop.com` / `Test1234!` | Dry run 1 VU |
| User pool | tự đăng ký qua `POST /api/register` | Load/Stress/Spike nhiều VU |

**Khuyến nghị:** tạo trước **50–100 account** bằng script (`scripts/seed-users.sh` hoặc Node script), email dạng `perf01@eshop.test` … `perf100@eshop.test`, mật khẩu mạnh `Perf1234!`. Lý do: tránh mọi VU dùng chung 1 account (dễ nhiễu lockout, dễ tranh chấp), và đủ account cho stress/spike.

---

## 2. Cấu trúc thư mục & quy ước tên file

```text
homework/hw05/ncuong/
├── README.md                          # bảng tự đánh giá + test summary + link video
├── plans/
│   ├── 23120223_Load_20261128.jmx
│   ├── 23120223_Stress_20261128.jmx
│   └── 23120223_Spike_20261128.jmx
├── data/
│   ├── users.csv
│   ├── products.csv
│   └── checkout.csv
├── scripts/
│   ├── seed-users.sh                  # tạo account + CSV users
│   ├── reset-db.sh                    # restore DB + reset lockout
│   └── jtl-stats.sh                   # tính p50/p90/p95/p99, RPS, error% từ .jtl
├── results/
│   ├── load/23120223_Load_20261128.jtl
│   ├── load/html/                     # HTML dashboard
│   ├── stress/23120223_Stress_20261128.jtl
│   ├── stress/html/
│   ├── spike/23120223_Spike_20261128.jtl
│   ├── spike/html/
│   └── soak/23120223_Soak_20261128.jtl
├── evidence/
│   ├── hardware/                      # screenshot screenfetch/dxdiag + spec table
│   ├── resources/                     # screenshot JMeter + Activity Monitor cùng frame
│   ├── reset-lockout.md               # các bước reset + screenshot
│   └── runs/                          # ảnh chụp từng lần chạy
├── skills/
│   └── performance-test-writer/
│       ├── SKILL.md
│       ├── scripts/
│       └── templates/
├── reports/
│   ├── main-report.md / .pdf
│   ├── ai-audit.md / .pdf
│   └── ai-critique.md / .pdf
├── issues/                            # nội dung bug + screenshot + script publish
└── git-commit-log.txt
```

Quy ước **bắt buộc**: `{StudentID}_{ScenarioType}_{YYYYMMDD}` — `ScenarioType` ∈ `Load|Stress|Spike` (soak có thể `Soak`), `YYYYMMDD` là **ngày chạy thật**. Tên `.jtl` và thư mục HTML nên trùng tên plan để TA đối chiếu.

Ngày gợi ý trong tài liệu: `20261128` — **đổi theo ngày bạn chạy**.

---

## 3. Task 1 — Thiết kế, chạy và thu bằng chứng (70 điểm)

### 3.1. Chuẩn bị môi trường (≈30 phút)

- [x] Cài JMeter: `brew install --cask temurin` (JDK) rồi `brew install jmeter`; kiểm tra `jmeter -v`. — ✅ xong 01/12: Temurin cần sudo nên bỏ (brew tự purge, máy sạch); giữ `jmeter 5.6.3` + `openjdk@21` (brew formula, không cần sudo). Lệnh gỡ xem `scripts/teardown.sh --uninstall-tools`.
      *(Máy hiện **chưa có Java/JMeter/k6**. k6 là bonus nhưng rubric ghi rõ `.jtl`/HTML → **JMeter an toàn hơn**; nếu chọn k6 phải map đủ 3 output tương đương và ghi rõ trong report.)*
- [x] Backup DB, chạy backend, xác nhận `curl http://localhost:3000/api/products`. — ✅ xong 01/12 (`database.hw05.backup.sqlite`, backend 200 OK)
- [x] Seed account + sinh `users.csv`. — ✅ xong 01/12 (`seed-users.sh`: created=60)
- [x] Chạy dry run 1 VU, 1 iteration: kiểm tra token extract, cart, checkout trả 200. — ✅ xong 01/12 17:50: `-Jthreads=1 -Jduration=90` → 32 samples, Err 0%, avg 6ms. Lộ 2 lỗi XML do AI sinh (nesting TestPlan/hashTree, saveConfig dùng boolProp) — đã sửa + thêm self-check vào generator.
- [ ] `brew install screenfetch` (hoặc dùng `system_profiler`) để chụp hardware report. — ✅ một nửa: `spec-table.txt` xong 01/12 bằng `system_profiler` (khỏi cài thêm); còn thiếu ảnh chụp màn hình. Máy hiện tại: **MacBook Pro, Apple M1, 8 core (4P+4E), 16 GB RAM, hostname `mbpm1.local`** — hostname này phải khớp HW trước.

### 3.2. Thiết kế workflow data-driven

**`data/users.csv`**

```csv
email,password
perf01@eshop.test,Perf1234!
perf02@eshop.test,Perf1234!
...
```

**`data/products.csv`** — `product_id` phải tồn tại thật trong DB (lấy từ `GET /api/products` sau seed):

```csv
product_id,search_term
1,iphone
2,laptop
3,tai nghe
```

**`data/checkout.csv`**

```csv
item_id,item_name,item_price,quantity,total_amount,shipping_address
1,Product 1,100000,1,100000,"123 Le Loi, TP.HCM"
```

- Dùng **CSV Data Set Config** cho từng file, `Sharing mode = All threads`, `Recycle on EOF = True`, `Stop thread on EOF = False`.
- Parameterize: credential (auth), `product_id`/`search_term` (read), item + địa chỉ + tổng tiền (transactional).
- Tham chiếu bằng `${email}`, `${product_id}`, `${total_amount}`… trong HTTP Request.

### 3.3. Ba test plan — tham số khởi điểm

Tất cả dùng **cùng workflow 5–6 sampler**, khác nhau ở tải và report view.

| | **Load** | **Stress** | **Spike** |
| --- | --- | --- | --- |
| Mục tiêu | Xác nhận hệ chạy ổn ở tải kỳ vọng | Tìm điểm gãy (breaking point) | Kiểm tra phục hồi khi tăng tải đột ngột |
| Threads | 30 | ramp 10 → 150 (tuyến tính 5 phút), giữ 10 phút | baseline 5 → **200 trong 10 s**, giữ 60 s → về 5 |
| Ramp-up | 60 s | 300 s | 10 s (spike), 30 s (hạ) |
| Duration | 10 phút | 15 phút | 5 phút |
| Think-time | Uniform Random 1.5–3.5 s | 1–3 s | 1–2 s (rồi 0.5 s lúc spike) |
| Report view riêng | **Summary Report** | **Aggregate Report** | **View Results Tree** (chỉ ghi lỗi) |
| Kỳ vọng | p95 < 800 ms, error < 1 % | thấy RPS chững + p95 tăng vọt + CPU/RAM tới hạn | sau spike trở về mức nền, không crash |

**Lưu ý thiết kế:**

- JMeter chuẩn không có "step" sẵn; hoặc dùng ramp tuyến tính (chấp nhận được, giải thích trong report), hoặc cài `jpgc-casutg` (Concurrency Thread Group) — nếu cài plugin phải ghi vào AI audit/report và cân nhắc rủi ro.
- View Results Tree **phải tick "Errors only"** và giới hạn `Save Response` để tránh OOM; đây là điểm human-review điển hình (AI thường bật full response → JMeter hết RAM).
- Mỗi plan có **1 listener riêng** đúng yêu cầu "three distinct report types"; HTML dashboard (`-e -o`) vẫn bật cho cả 3.
- Tắt/không thêm listener khác khi chạy chính thức để giảm overhead.

**Cấu trúc mỗi `.jmx`:**

```text
Test Plan
├── User Defined Variables (BASE_URL=http://localhost:3000, ...)
├── HTTP Cookie Manager
├── HTTP Header Manager (Content-Type: application/json)
├── Thread Group
│   ├── CSV Data Set Config ×3
│   ├── Uniform Random Timer
│   ├── HTTP Sampler: POST /api/login
│   │   └── JSON Extractor: token = $.token
│   ├── Response Assertion: 200
│   ├── JSON Assertion: $.token exists
│   ├── HTTP Sampler: GET /api/products?search=${search_term}
│   ├── HTTP Sampler: GET /api/products/${product_id}
│   ├── HTTP Sampler: POST /api/cart  (Header Authorization: Bearer ${token})
│   ├── HTTP Sampler: POST /api/checkout
│   ├── HTTP Sampler: GET /api/orders/my-orders
│   └── [1 listener duy nhất theo scenario]
```

Assertion nên đặt: HTTP 200; `$.token` not empty; checkout có `orderId`; duration assertion **rộng** (vd 5 s) chỉ để bắt treo, còn p95 đo bằng report — đừng đặt 200 ms kẻo false fail.

### 3.4. Quy trình chạy & thu bằng chứng (mỗi scenario)

- [ ] Restore DB sạch + restart backend (đo RSS baseline).
- [ ] Reset lockout (xem 3.5), xác nhận `login_attempts = 0`, `locked_until = NULL`.
- [ ] Warm-up 1–2 phút (không tính vào kết quả).
- [ ] Chạy plan. **Cùng frame**: JMeter + Activity Monitor (tab Memory + CPU) + terminal `top -pid <backend_pid>`.
- [ ] Chụp screenshot **khi tải đang cao** (không phải lúc kết thúc), lưu `evidence/runs/<scenario>-01.png`.
- [ ] Lưu `.jtl` **đầy đủ** (không cắt) vào `results/<scenario>/`.
- [ ] Xuất HTML: `jmeter -g results/load/xxx.jtl -o results/load/html`.
- [ ] Ghi lại: thời điểm, thời lượng, threads, tổng sample, RPS, avg/p95/p99, error %, CPU %, RSS đỉnh.
- [ ] Restart backend trước scenario kế tiếp.

**Lệnh chạy chính thức (non-GUI để số liệu sạch):**

```bash
jmeter -n -t plans/23120223_Load_20261128.jmx \
       -l results/load/23120223_Load_20261128.jtl \
       -e -o results/load/html
```

> Video/demo có thể quay GUI để thấy tool + monitor cùng frame; nếu số liệu trong report lấy từ non-GUI, phải nói rõ và **không trộn** số của hai lần chạy.

### 3.5. Xử lý account lockout (bắt buộc tài liệu hoá)

Nguyên nhân: `login_attempts += 2`, khoá 180 s. Stress/Spike có thể làm hỏng account nếu có bất kỳ request sai.

**Cách reset (ghi vào `evidence/reset-lockout.md` + screenshot):**

```bash
# 1. Dừng backend
# 2. Reset toàn bộ cờ khoá
sqlite3 backend/database.sqlite \
  "UPDATE users SET login_attempts = 0, locked_until = NULL;"

# 3. Kiểm chứng
sqlite3 backend/database.sqlite \
  "SELECT email, login_attempts, locked_until FROM users WHERE email LIKE 'perf%';"

# 4. Khởi động lại backend
```

Trong report nêu rõ: **khi nào** phát hiện khoá (log 403), **đã reset lúc nào**, **bao nhiêu account bị ảnh hưởng**. Nếu muốn chứng minh hành vi lockout: tách 1 Thread Group riêng, 1 thread, gửi 3 request sai, assert 403, rồi reset — **không** trộn vào luồng load chính.

### 3.6. Endurance / soak test (10–15 phút)

- Chọn mức tải = **60–70 % breaking point** tìm được ở Stress (hoặc 20–25 VU nếu Stress chưa rõ).
- Chạy 10–15 phút, lấy mẫu RSS/CPU mỗi 30–60 s (Activity Monitor screenshot theo mốc, hoặc script `ps -o rss=`).
- **Kết luận phải có số cụ thể**, ví dụ:

| Chỉ số | Kết quả |
| --- | --- |
| Tải sustained | 25 VU, think-time 1.5–3.5 s |
| RPS ổn định | 18.4 req/s |
| p95 | 640 ms (mốc 5 phút) → 910 ms (mốc 15 phút) |
| Error rate | 0.3 % |
| RSS backend | 120 MB → 480 MB (tăng tuyến tính do cart in-RAM) |
| Ngưỡng kết luận | **≈18 req/s sustained**, RAM chạm 500 MB sau 15 phút → không ổn định quá 20 phút nếu không restart |

Nêu rõ **cách định nghĩa ngưỡng** (p95 < X ms, error < 1 %, RSS không tăng đơn điệu) — đây là phần "determine the endurance threshold on your own hardware".

### 3.7. Demo video (≥ 6 phút)

- [ ] YouTube **unlisted**, tổng ≥ 6 phút (có thể 1 clip/scenario).
- [ ] Cùng frame: JMeter + Activity Monitor; thấy rõ tên plan, threads, bảng kết quả.
- [ ] **Giọng bạn kể tiếng Việt** (không TTS), giải thích: workflow, tham số, kết quả, reset lockout, ngưỡng endurance.
- [ ] Mở đầu quay `whoami` + `hostname` (khớp hardware report).
- [ ] Dán link vào `README.md`, main report, và file nộp.

### 3.8. Bug / performance issue report

Chỉ log khi có bằng chứng thật từ lần chạy. Ứng viên nên kiểm chứng:

| Ứng viên | Cách tái hiện | Loại |
| --- | --- | --- |
| Lockout sai spec (+2, 180 s) | 2 lần sai mật khẩu → 403 | Functional (kiểm tra trùng issue cũ) |
| `SQLITE_BUSY`/500 khi checkout đồng thời | ≥ 50 VU checkout cùng lúc | Performance |
| RSS tăng không giới hạn do cart in-RAM | soak + add-to-cart liên tục | Performance |
| Search `'` gây 500 (SQL nối chuỗi) | `GET /api/products?search='` | Robustness |
| Không phân trang product list | đo response size khi dataset lớn | Performance |

Mỗi issue: tiêu đề, môi trường, bước tái hiện, expected/actual, screenshot, link tới `.jtl`/report. Log tại GitHub Issues của repo bài làm, dán link vào report.

---

## 4. Task 2 — AI analysis + "misinterpretation hunt" (10 điểm)

### 4.1. Chuẩn bị dữ liệu cho AI

- Đưa AI **file `.jtl` thật** (hoặc trích 200–500 dòng + phần summary), **không** chỉ đưa ảnh HTML.
- Prompt theo bước, ví dụ:
  1. "Đây là schema `.jtl` của JMeter. Hãy liệt kê các cột và cách tính p95 từ log."
  2. "Tính các chỉ số: samples, throughput, avg, p50/p90/p95/p99, error %, phân theo label và theo phút."
  3. "Đề xuất ngưỡng pass/fail cho từng endpoint và giải thích."
  4. "Đề xuất tối ưu cho các điểm nghẽn bạn thấy."

### 4.2. Bảng "misinterpretation hunt" (bắt buộc có số đúng từ log)

| # | AI nói gì | Thực tế trong `.jtl` | Loại lỗi | Vì sao AI sai |
| ---: | --- | --- | --- | --- |
| 1 | "p95 = 320 ms" (thực ra là Average) | p95 = 1 240 ms (cột `elapsed` percentile 95) | Nhầm average với percentile | Model không tự tính percentile từ log |
| 2 | "403 là lỗi server, error rate 12 %" | 403 = lockout theo thiết kế, chỉ 3 account bị khoá | Nhầm business response với lỗi | Thiếu ngữ cảnh lockout trong prompt |
| 3 | "Throughput 48 req/s" | 48 **samples/s của tất cả label**, workflow 5 request → ~9.6 workflow/s | Nhầm sample với transaction | Không hiểu đơn vị của `Throughput` |
| 4 | "CPU 100 % → CPU là bottleneck" | Activity Monitor 100 % = **1 core**; process chỉ ~12 % tổng 8 core | Nhầm % core với % máy | Không có thông tin số core |
| 5 | "Error 0 %" | Error HTTP = 0 % nhưng assertion fail 4 % (`success=false`) | Chỉ đọc HTTP code | Bỏ qua cột `success` |

> Đây chỉ là **mẫu**; bảng thật phải lấy từ output AI của bạn + số liệu thật. Mỗi dòng phải chỉ ra **file/dòng/cột** trong `.jtl` (hoặc lệnh `awk` đã dùng) để chứng minh.

### 4.3. Đánh giá khuyến nghị tối ưu của AI

Phân loại **feasible / hallucinated**, kèm lý do gắn với SUT:

| Khuyến nghị | Phân loại | Lý do |
| --- | --- | --- |
| Thêm index cho `products(name)` để tăng tốc search | **Hallucinated** (cho `LIKE '%x%'`) | Index B-tree không dùng được khi wildcard đứng đầu; muốn nhanh phải FTS5 |
| Bật SQLite **WAL** | Feasible | Giảm tranh chấp đọc/ghi, dễ bật, rủi ro thấp |
| Thêm connection pool | Feasible một phần | `sqlite3` vẫn serialize ghi; pool giúp hàng đợi nhưng không tăng throughput ghi |
| Dùng `cluster`/nhiều CPU core cho Node | **Hallucinated** nếu giữ cart in-RAM | Nhiều process sẽ mất/không chia sẻ `userCarts`, sai chức năng |
| Nén response / pagination | Feasible | Giảm payload product list, cải thiện p95 read-heavy |
| Tăng RAM cho backend | Không giải quyết gốc | Cart in-RAM tăng vô hạn, chỉ kéo dài thời gian |

Mỗi kết luận nên kèm số liệu chứng minh (RPS trước/sau nếu thử được, hoặc lý do kỹ thuật).

---

## 5. Task 3 — Continuous Performance Testing proposal (10 điểm, G9.6)

Trong phần kết luận, đề xuất mô hình CI:

1. **Trigger:** GitHub Actions/Webhook theo dõi commit/PR vào `backend/`, `api/`, `database`.
2. **Quyết định chạy:** thay đổi API/perf-sensitive → chạy; docs/frontend-only → skip. Có thể dùng nhãn PR `perf:run` để chạy full.
3. **Baseline & so sánh:** lưu p95/p99/RPS/error của nhánh `main`; so p95 của PR với baseline, ngưỡng regression (vd +20 % và vượt noise band 3 lần độ lệch chuẩn).
4. **Cảnh báo:** comment vào PR + Slack/Email; block merge nếu p95 vượt ngưỡng hoặc error > 1 %.
5. **Môi trường:** runner self-hosted hoặc máy cố định (tránh shared runner nhiễu); seed DB, reset lockout, chạy non-GUI.

**Flow chart (Mermaid, dán vào report):**

```mermaid
flowchart TD
    A[Commit / Pull Request] --> B{Thay đổi backend/API<br/>hoặc nhãn perf:run?}
    B -- Không --> C[Skip perf test<br/>ghi lý do]
    B -- Có --> D[Provision môi trường sạch<br/>seed DB + reset lockout]
    D --> E[Chạy smoke load 2-3 phút]
    E --> F{Error < 1%<br/>và p95 < baseline x 1.2?}
    F -- Không --> G[Fail + comment PR<br/>kèm .jtl + HTML]
    F -- Có --> H[Chạy full Load/Stress/Spike]
    H --> I{Regression p95?}
    I -- Có --> G
    I -- Không --> J[Pass + lưu baseline mới]
```

**Trade-off cần thảo luận:**

| Vấn đề | Đánh đổi | Giảm thiểu |
| --- | --- | --- |
| Chi phí | Chạy full 3 scenario mỗi commit rất tốn runner/thời gian | Chỉ smoke mỗi PR, full theo nightly/release |
| False alarm | Nhiễu mạng/runner dùng chung → p95 dao động | Chạy trên máy cố định, warm-up, so với dải tin cậy, chạy lại 1 lần trước khi block |
| Thời gian phản hồi | Test 15 phút làm chậm PR | Parallel hoá scenario, chọn subset endpoint |
| Dữ liệu | DB bẩn giữa các lần chạy làm sai kết quả | Snapshot DB + reset trước mỗi run |
| Bảo trì | Endpoint thay đổi → plan vỡ | Sinh plan từ OpenAPI/spec, version hoá plan |

---

## 6. Agent Skill (10 điểm)

Tạo `skills/performance-test-writer/` tái sử dụng cho endpoint group khác:

- `SKILL.md`: khi nào dùng; input (endpoint spec, auth, CSV schema); các bước (sinh `.jmx`, review checklist, chạy, parse `.jtl`, sinh bảng metrics, đề xuất ngưỡng); output.
- `scripts/`: sinh plan, parse `.jtl` (p50/p95/p99, RPS, error %), render report.
- `templates/`: plan mẫu, report mẫu, checklist human-review.
- **Video demo riêng** trên YouTube (unlisted): chạy skill end-to-end trên **một endpoint group hoàn chỉnh**, thấy rõ input → plan → run → report.
- Trong report: nêu skill giảm bước nào, còn bước nào **bắt buộc con người review** (đúng tinh thần AI-first + human review).

---

## 7. AI Audit Report & AI Critique (bắt buộc)

### 7.1. AI Audit Report

Mỗi interaction ghi:

| Trường | Ví dụ |
| --- | --- |
| Tool | ChatGPT / Claude / Gemini |
| Date & time | 2026-11-28 14:32 ICT |
| Prompt | nguyên văn |
| Output | nguyên văn hoặc link file |

- Ghi **cả các prompt sửa lỗi** (sau khi AI làm sai) — đây là bằng chứng human review.
- Nên tạo rule/skill tự trích log phiên AI; nếu không, copy thủ công vào `reports/ai-audit.md`.
- Kết luận: "I use AI tools for the following tasks: …" (không dùng thì ghi đúng câu trong đề).

### 7.2. AI Critique (200–300 từ)

Trả lời đủ 3 câu:
1. AI sai/thiên lệch/thiếu ở đâu? (dẫn chứng cụ thể từ HW)
2. Vì sao AI không phát hiện? (thiếu ngữ cảnh, đọc sai đơn vị, thiên lệch về "optimization" chung chung)
3. Bài học khi cộng tác với AI (kiểm chứng bằng log gốc, không tin summary, prompt theo bước).

Xuất Markdown + PDF.

---

## 8. Chống gian lận — kiểm tra trước khi nộp

- [ ] Tên 3 plan đúng `23120223_{Load|Stress|Spike}_{YYYYMMDD}` (cả `.jmx` và `.jtl`). — ✅ một nửa: 3 `.jmx` đúng tên xong 01/12; `.jtl` chờ chạy.
- [ ] `.jtl` nộp **đầy đủ**, không phải file summary; mở được bằng JMeter.
- [ ] Video ≥ 6 phút, unlisted, giọng bạn, tool + resource monitor cùng frame, có `hostname`.
- [ ] Hardware report hostname khớp HW trước (`mbpm1.local` — chụp lại `hostname` trong lúc làm).
- [ ] Không dùng số liệu bịa; mọi bảng trong report truy vết được về `.jtl`/screenshot.
- [ ] Không copy prompt của người khác.

---

## 9. Git commit log — gợi ý các mốc

| # | Commit | Nội dung |
| ---: | --- | --- |
| 1 | `chore(hw05): init structure + backup DB + seed users` | scaffold, CSV, script |
| 2 | `feat(hw05): AI-assisted Load test plan` | `.jmx` Load + prompt/output |
| 3 | `fix(hw05): review Load plan (ramp-up, assertions, lockout)` | bản sửa sau review |
| 4 | `feat(hw05): Stress plan + run evidence` | `.jmx`, `.jtl`, ảnh |
| 5 | `feat(hw05): Spike plan + run evidence` | `.jmx`, `.jtl`, ảnh |
| 6 | `feat(hw05): soak test + endurance threshold` | `.jtl`, bảng số |
| 7 | `docs(hw05): AI analysis + misinterpretation hunt` | mục Task 2 |
| 8 | `docs(hw05): continuous performance testing proposal` | Task 3 + flow chart |
| 9 | `feat(hw05): performance-test-writer skill` | skill + demo link |
| 10 | `docs(hw05): main report + AI audit + critique` | report, PDF, README |

Xuất log: `git log --pretty=format:'%h %ad %s' --date=iso > homework/hw05/ncuong/git-commit-log.txt`.

---

## 10. Cấu trúc main report (map thẳng theo rubric)

```text
1. Thông tin sinh viên & môi trường
   1.1 Hardware spec (bảng) + hostname + screenshot
   1.2 SUT, phiên bản, cách chạy, DB backup
2. Scope & workflow
   2.1 Ba endpoint groups + endpoint cụ thể + mapping FR
   2.2 Workflow end-to-end (hình) + lý do cover đủ 3 nhóm
   2.3 CSV data (schema + lý do chọn)
3. Task 1 — Thiết kế & thực thi
   3.1 Quy trình prompt AI theo bước (tóm tắt; chi tiết ở AI audit)
   3.2 Ba plan: tham số, report view, lý do
   3.3 Human review: AI sai gì, sửa gì, vì sao AI miss
   3.4 Kết quả Load (bảng + ảnh + link HTML)
   3.5 Kết quả Stress (bảng + ảnh + reset lockout)
   3.6 Kết quả Spike
   3.7 Soak + ngưỡng endurance (số cụ thể)
   3.8 Bug/perf issues (link GitHub Issues)
   3.9 Demo video
4. Task 2 — AI analysis & misinterpretation hunt
   4.1 Prompt + output tóm tắt
   4.2 Bảng misinterpretation (số đúng từ .jtl)
   4.3 Khuyến nghị feasible / hallucinated
5. Task 3 — Continuous Performance Testing
   5.1 Mô hình + flow chart
   5.2 Trade-off (cost, false alarm)
6. Agent Skill + video demo
7. Kết luận & bài học
Appendix A: AI Audit Report
Appendix B: AI Critique (200–300 từ)
Appendix C: Git commit log
Appendix D: Hardware & resource screenshots
```

Xuất PDF: `pandoc reports/main-report.md -o reports/main-report.pdf` (hoặc VS Code Markdown PDF). Kiểm tra PDF có hình và bảng.

---

## 11. Checklist nộp bài

- [ ] `23120223_HW05_AI_Performance_{grade}.zip`
- [ ] `README.md`: bảng tự đánh giá + test summary (scenario, endpoint group, ngưỡng endurance kèm số, số bug, link video)
- [ ] `reports/main-report.md` + `.pdf`
- [ ] `reports/ai-audit.md` + `.pdf`
- [ ] `reports/ai-critique.md` + `.pdf` (200–300 từ)
- [ ] 3 `.jmx` đúng tên
- [ ] 3 `.jtl` đầy đủ + 3 thư mục HTML
- [ ] Ảnh tool + resource monitor (mỗi scenario) + ảnh hardware + bảng spec
- [ ] `reset-lockout.md` + screenshot
- [ ] Link YouTube demo ≥ 6 phút (và link video skill)
- [ ] Link GitHub repo public (plans + data)
- [ ] `git-commit-log.txt`
- [ ] Bug report + screenshot (nếu có)
- [ ] Skill trong `skills/`
- [ ] Tự đánh giá theo bảng mục 15 của đề (thang 100)

---

## 12. Phân bổ 10 giờ

| Thời lượng | Việc |
| --- | --- |
| 0:00–0:40 | Cài JDK/JMeter, backup DB, chạy backend, seed users, dry run |
| 0:40–2:10 | Prompt AI thiết kế workflow + 3 plan; viết CSV |
| 2:10–3:10 | Human review + sửa plan; chạy thử 1 VU |
| 3:10–4:20 | Load run + soak (10–15 phút) + thu evidence |
| 4:20–5:40 | Stress run + reset lockout + evidence |
| 5:40–6:25 | Spike run + evidence; xuất 3 HTML report |
| 6:25–7:10 | Task 2: AI phân tích `.jtl` + viết misinterpretation hunt |
| 7:10–7:50 | Task 3: flow chart + trade-off |
| 7:50–8:30 | Agent skill + quay demo skill |
| 8:30–9:20 | Quay demo 6 phút + upload unlisted |
| 9:20–10:00 | Report + AI audit/critique + PDF + zip + commit log |

> Nếu thiếu thời gian: ưu tiên **đủ bằng chứng bắt buộc** (3 plan + `.jtl` + HTML + screenshot + video + audit/critique) trước, rồi mới tối ưu chất lượng report.
