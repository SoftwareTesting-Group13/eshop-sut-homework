# HW05 — AI Audit Report

> Khai báo: **I use AI tools for the following tasks** (chi tiết từng interaction bên dưới).
> Tool duy nhất dùng trong HW05 tính tới thời điểm này: **Muse Spark 1.3 Contributor** (provider `opencode-go`) chạy trong **OpenCode** — cùng tool đã dùng ở HW04 (AI-001…AI-009, xem `homework/hw04/ncuong/reports/ai-audit.md`).
> Múi giờ: ICT (UTC+7). Mỗi interaction ghi đủ 4 mục theo đề: tên tool, ngày giờ, prompt, output.

---

## Interaction AI-HW05-001 — Chuyển PDF đề bài thành Markdown + tóm tắt việc triển khai

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-11-26 ~13:45 ICT
- **Commit liên quan:** (file docs, commit cùng đợt scaffold `8d4cb20` ngày 01/12)

### Your prompt

```text
đọc @homework/hw05/docs/2026.HW05.Performance Testing_En.pdf, chuyển file thành file markdown và tóm tắt những việc t cần triển khai cho homework này chi tiết nhé, nhớ là bám sát nội dung trong đề bài
```

### The AI output

- Trích xuất toàn bộ 9 trang PDF bằng PyMuPDF (môi trường không có `pdftotext`/`mutool` nên cài tạm `pypdf` + `pymupdf` trong venv `/tmp`, không cài vào máy).
- `homework/hw05/docs/2026.HW05.Performance Testing_En.md` — bản Markdown đủ 17 mục (đối chiếu từng trang).
- `homework/hw05/docs/HW05_TASK_CHECKLIST.md` — checklist triển khai chi tiết, map theo rubric: tham số khởi điểm 3 plan, schema CSV, lệnh chạy, mẫu bảng misinterpretation hunt, flow chart CI (Mermaid), timeline 10 giờ.
- Đối chiếu SUT thật (`api_specification.md`, `backend/server.js`): phát hiện lockout cộng **+2** (spec +1), khoá **180s** (spec 30s), cart lưu RAM, checkout `INSERT` trực tiếp — ghi vào checklist §1.3.
- Ghi nhận môi trường lúc đó: **chưa có Java/JMeter/k6**; hostname `mbpm1.local`, M1 8-core, 16GB.

---

## Interaction AI-HW05-002 — Giải thích "sẽ phải làm gì" bằng ngôn ngữ thực dụng

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-11-26 ~14:00 ICT
- **Commit liên quan:** `homework/hw05/docs/HW05_HIEU_DE.md` (commit `8d4cb20` ngày 01/12)

### Your prompt

```text
Ý là t đọc xong t vẫn chưa hiểu là t sẽ làm gì với bài homework testing hw05 này ấy, giải thích chi tiết cho t với
```

### The AI output

- Giải thích trong conversation (không ghi file ở bước này): phân biệt Load/Stress/Spike/Soak bằng ví dụ quán ăn; 8 bước thực hiện; bảng Task↔điểm; bảng file sản phẩm; thứ tự 2 giờ đầu (dry-run 1 thread trước khi nhân tải).
- Người review: sinh viên xác nhận đã hiểu và yêu cầu ghi thành file ở interaction tiếp theo.

---

## Interaction AI-HW05-003 — Ghi phần giải thích ra file Markdown

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-11-26 ~14:05 ICT
- **Commit liên quan:** `8d4cb20`

### Your prompt

```text
viết lại phần này vào file markdown để t đọc lại nhe
```

### The AI output

- `homework/hw05/docs/HW05_HIEU_DE.md` — nguyên văn phần giải thích, thêm định dạng code block; không thêm nội dung mới.

---

## Interaction AI-HW05-004 — Triển khai: scaffold, cài tool, seed data, sinh 3 plan

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 17:36–17:48 ICT
- **Commit liên quan:** `8d4cb20` (`feat(hw05): scaffold plans, data, scripts + DB backup`)

### Your prompt

```text
OK giờ m triển cho t trước đi, tới bước nào cần t làm thì hướng dẫn t tiếp nhé. Cài đặt gì thì nhớ gọn gàng + để lại lệnh uninstall sau khi xong cái hw này nhé.
```

### The AI output

- Nạp skill `performance-testing` (Postman plugin). Ghi nhận: skill này định hướng `postman performance run`, nhưng rubric HW05 bắt `.jtl` + thư mục HTML + tên file `{SID}_{Scenario}_{YYYYMMDD}` nên **chọn JMeter** và ghi rõ lý do (human decision, không theo AI mù quáng).
- Dựng `homework/hw05/ncuong/{plans,data,scripts,results,evidence,skills,reports,issues}`; backup `backend/database.hw05.backup.sqlite`; start backend (`localhost:3000` 200 OK).
- Cài tool gọn bằng brew (chạy nền): `brew install --cask temurin` **thất bại** (cần sudo, không có terminal) nhưng brew tự purge → máy sạch; `brew install jmeter` **thành công 5.6.3**, kéo theo `openjdk@21` (không cần sudo). Kết luận: chỉ giữ `jmeter` + `openjdk@21`; cập nhật `scripts/teardown.sh --uninstall-tools` tương ứng (`brew uninstall jmeter`, `brew uninstall openjdk@21`).
- `scripts/seed-users.sh` → seed **60 account** `perf01–perf60@eshop.test` (created=60, skipped=0) → `data/users.csv`; `data/products.csv` (10 dòng, search term không dấu cách để tránh lỗi URL-encode); `data/checkout.csv` (5 dòng).
- `scripts/make-plans.py` — sinh 3 `.jmx` từ **một** định nghĩa workflow chung (6 sampler: login → search → detail → cart → checkout → my-orders; JSON Extractor `authToken`; Response Assertion 200 + `token`/`orderId`; Duration Assertion 5s; Uniform Random Timer; CSV Data Set 3 file; Header `Bearer ${authToken}`): Load (30 VU/60s ramp/600s + Summary Report), Stress (150 VU/300s/900s + Aggregate Report), Spike (200 VU/10s/300s + View Results Tree errors-only). Tham số override được qua `-Jthreads/-JrampUp/-Jduration/-JusersCsv/...`.
- `scripts/reset-db.sh` (reset lockout / full-restore), `scripts/jtl-stats.sh` (tính avg/p50/p90/p95/p99/error%/RPS từ `.jtl`), `scripts/teardown.sh`.
- `evidence/hardware/spec-table.txt` (`mbpm1.local`, M1, 8 core, 16GB); `README.md` khung (bảng TBD để điền sau).
- Sinh viên tự kiểm chứng được: mở `.jmx` bằng JMeter GUI, chạy lại `seed-users.sh` (idempotent), chạy `teardown.sh --uninstall-tools` sau nộp bài.

---

## Interaction AI-HW05-005 — Tick checklist theo tiến độ

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 ~17:45 ICT
- **Commit liên quan:** `a2dd4e2` (`docs(hw05): tick checklist theo tien do 01/12...`)

### Your prompt

```text
tick vô task checklist để biết hiện tại đã xong phần nào đi
```

### The AI output

- Thêm bảng **Tiến độ** đầu `HW05_TASK_CHECKLIST.md` (✅/🔄/⏳/⬜); tick `[x]` các mục 3.1 đã xong (backup DB, seed users), ghi chú trạng thái từng mục (JMeter đang cài, dry-run chờ, hardware còn thiếu ảnh chụp).

---

## Interaction AI-HW05-006 — Sửa lỗi cấu trúc `.jmx` + dry-run 1 VU pass

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 17:46–17:50 ICT
- **Commit liên quan:** (commit `fix(hw05)` sau interaction này)

### Your prompt

_(Không có prompt mới từ sinh viên — AI tự phát hiện từ kết quả dry-run nền: JMeter báo `TestPlan cannot be cast to HashTree`, plan không load được.)_

### The AI output

- **Lỗi 1 (AI sai):** generator đặt `TestPlan` và `hashTree` làm sibling dưới `jmeterTestPlan` — sai, JMeter yêu cầu `jmeterTestPlan > hashTree > [TestPlan, hashTree]`. Sửa `build_plan()` + thêm self-check assert cấu trúc trong generator (human-review bài học: output AI phải chạy thử mới biết đúng).
- **Lỗi 2 (AI sai):** `SampleSaveConfiguration` dùng `<boolProp name="...">` — sai, JMeter yêu cầu thẻ trần (`<time>true</time>`…). Sửa `SAVE_CONFIG`.
- Dry-run lại: `jmeter -n -t plans/23120223_Load_20261201.jmx -Jthreads=1 -JrampUp=5 -Jduration=90` → **32 samples, Err 0.00%**, avg 6ms; `jtl-stats.sh` cho p95/login 23.5ms (1 VU baseline). `.jtl` dry-run ở `/tmp` (không commit — số liệu chính thức lấy từ các run Load/Stress/Spike/Soak sau).

---

## Interaction AI-HW05-007 — Viết AI Audit Report này (bao gồm rà soát commit cũ)

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 ~17:55 ICT
- **Commit liên quan:** (commit `docs(hw05)` sau interaction này)

### Your prompt

```text
AI Audit log lại các commit + prompt cũ giùm t nhé. T quên nhắc
```

### The AI output

- File này (`homework/hw05/ncuong/reports/ai-audit.md`).
- Rà soát: HW04 audit đã log tới AI-009 (bao gồm skill HW04, commit `98873a0`); **2 commit sau đó chưa có audit**: `4bc8829` (skill English-only + repo-agnostic, 18/11 08:31) và `f8bfcc8` (tách demo-video guide, 18/11 08:35) — AI không có prompt của 2 commit này (khác phiên làm việc) nên **không bịa**, để mẫu cho sinh viên tự điền ở Phụ lục A.
- Từ nay mỗi đợt việc HW05 sẽ ghi audit ngay (không dồn cuối).


---

## Interaction AI-HW05-008 — Bỏ 2 commit ngoài phạm vi + lệnh chạy tiếp

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 ~18:00 ICT

### Your prompt

```text
Rà soát git log thấy 2 commit ngày 18/11 chưa có trong bất kỳ audit nào:

4bc8829 — skill English-only + repo-agnostic (08:31)
f8bfcc8 — tách demo-video guide (08:35)

Bỏ 2 commit này nhé, 2 commit này của homework tuần khác, ko cần quan tâm.

Triển tiếp những gì cần làm đi, khi nào cần t thao tác thì nhắn lại. Nhớ tick checklist để biết tiến độ + AI Audit nhé.
```
---

## Interaction AI-HW05-009 — Load lần 1 invalid (fixture bị xoá) + preflight script

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 18:00–18:10 ICT
- **Commit liên quan:** (commit `fix(hw05)` + `docs(hw05)` sau interaction này)

### Your prompt

_(Không có prompt mới — AI tự phân tích kết quả Load run nền vừa xong.)_

### The AI output

- Load lần 1 (30 VU, 10′): 6829 samples, Err **66.53%** — login 401 ×1148, cart/checkout/my-orders 403, chỉ read-heavy 200. Backend log không có lỗi; RSS phẳng ~58MB.
- Chẩn đoán từ `.jtl` + DB: `initDatabase()` trong `backend/database.js` chạy `DROP TABLE IF EXISTS` **toàn bộ bảng mỗi lần boot** → lần restart backend 17:55 đã xoá 60 perf users (DB chỉ còn admin/test) → login 401 "user not found" → token NO_TOKEN → `jwt.verify` fail → 403 hàng loạt. Chuỗi nhân-quả khớp 100% số liệu `.jtl` (đã verify: early sample đã 401; `COUNT perf users = 0`).
- Đây là **lỗi执行 của test (fixture sai), không phải bug performance của SUT** → `.jtl` lần 1 invalid, chuyển vào `evidence/runs/load-invalid-fixture/` (giữ làm bằng chứng phương pháp, không dùng làm kết quả), không âm thầm xoá.
- Phát hiện phụ (ứng viên GitHub Issue, cần check trùng #128–136): **restart backend xoá toàn bộ dữ liệu** (users/orders/products tự tạo) — demo app nhưng là hành vi mất dữ liệu; `cart` RAM cũng mất theo.
- Fix quy trình: `scripts/preflight.sh` (fail-fast: backend 200, users ≥ threads, locked = 0, seed login OK) — **bắt buộc chạy trước mọi scenario**; re-seed 60 users; verify login perf01 OK (RSS 55MB); chạy lại Load lần 2 (preflight OK, đang chạy nền ~18:00–18:10).

---

## Interaction AI-HW05-010 — Đính chính: DROP-on-boot là hành vi mặc định, không phải bug

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 ~18:15 ICT

### Your prompt

```text
Uh restart backend là reset lại database mà, check cái @backend/database.js ấy, cái này mặc định từ đầu cho tất cả các homework rồi ấy
```

### The AI output

- Sinh viên đúng: `initDatabase()` DROP toàn bộ bảng + seed lại mặc định là **thiết kế của SUT từ đầu** (dùng chung mọi homework) — AI đã suy diễn sai thành "ứng viên GitHub Issue". **Rút lại** đề xuất log issue trong AI-HW05-009 (giữ nguyên dòng đó trong audit để lưu vết sai, không sửa lịch sử).
- Kết luận điều chỉnh: đây thuần túy là **lỗi quy trình test** (restart mất fixture mà không seed lại). Fix vẫn giữ nguyên và vẫn đúng: `preflight.sh` bắt buộc trước mọi scenario (restart → seed → preflight → chạy).
- Bài học human-review: phân biệt "hành vi SUT theo thiết kế" (đọc code gốc trước khi kết luận) với "bug thật" — AI thiếu ngữ cảnh lịch sử các HW trước nên dễ gán nhãn bug sai.

---

## Interaction AI-HW05-011 — Load lần 2 pass + chuẩn bị Stress

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 18:10–18:25 ICT
- **Commit liên quan:** (commit `test(hw05)` + `docs(hw05)` sau interaction này)

### Your prompt

_(Không có prompt mới — AI xử lý kết quả Load run nền theo lệnh "triển tiếp" ở AI-HW05-008.)_

### The AI output

- Load lần 2 (30 VU, ramp 60s, 10′): **6806 samples, Err 0.00%**, RPS 11.39 (≈ 30 VU / ~15s think+latency/iteration — khớp lý thuyết), p95 cao nhất ở Checkout 8.0ms, các endpoint còn lại p95 ≤ 5ms.
- Đối chiếu nhất quán: 1126 checkout ↔ 1126 orders trong DB, 60/60 users có order — workflow chạy đúng end-to-end.
- Tài nguyên backend: RSS 34→46MB (+12MB/10′, tích giỏ RAM), CPU ≤ 6% — tải Load chưa gây áp lực.
- HTML dashboard xuất thành công (`results/load/html/index.html`).
- Chuẩn bị Stress (150 VU > 60 users hiện có): seed thêm lên **150 users** (`seed-users.sh 150 perf`, idempotent), restart backend xả RAM → seed lại → `preflight.sh 150` → chạy Stress nền (~20′).

---

## Interaction AI-HW05-012 — Stress pass (không gãy) + chạy Spike

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 18:24–18:45 ICT
- **Commit liên quan:** (commit `test(hw05)` sau interaction này)

### Your prompt

_(Không có prompt mới — AI xử lý kết quả Stress run nền theo lệnh "triển tiếp" ở AI-HW05-008.)_

### The AI output

- Stress (ramp 10→150 VU/300s, giữ 900s): **56049 samples, Err 0.00%**, RPS 62.44, p95 max 7ms (checkout), max đơn lẻ 748ms. Đối chiếu: 9303 checkout ↔ 9303 orders; locked users = 0.
- Kết luận trung thực: **không tìm thấy breaking point trong phạm vi 150 VU** — SUT tuyến tính tới ≥62 RPS trên M1 local. Không cố "bịa" điểm gãy; ghi nhận giới hạn phạm vi test (không đẩy 300+ VU vì ngân sách 10 giờ và còn Spike/soak/Task 2+3/skill/report/video).
- Tài nguyên: RSS 38→66MB (đỉnh thoáng 125MB giữa run — GC Node), CPU sampler ≤ ~15%.
- Chuẩn bị Spike (200 VU, ramp 10s): seed lên **200 users**, restart backend xả RAM → seed lại → `preflight.sh 200` → chạy nền (~5.5′).

---

## Interaction AI-HW05-013 — Spike pass + chạy soak

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 18:41–18:55 ICT
- **Commit liên quan:** (commit `test(hw05)` sau interaction này)

### Your prompt

_(Không có prompt mới — AI xử lý kết quả Spike run nền theo lệnh "triển tiếp" ở AI-HW05-008.)_

### The AI output

- Spike (5→200 VU trong 10s, giữ 300s): **46985 samples, Err 0.00%**, RPS 157.3, p95 max 7ms (checkout), max đơn lẻ 374ms. Đối chiếu: 7778 checkout ↔ 7778 orders; locked = 0; hệ hồi phục về nền sau spike (RSS cuối 39MB).
- Tài nguyên: RSS 61→39MB (răng cưa GC, đỉnh thoáng 132MB) — không rò rỉ đơn điệu ở tải spike 5 phút.
- Soak (reuse Load plan, override `-Jthreads=100 -JrampUp=60 -Jduration=720` = 12′): tải ~40 RPS kỳ vọng, mục tiêu đo xu hướng RSS/CPU dài + chốt ngưỡng endurance. Restart → seed 200 → preflight 200 → chạy nền.

---

## Interaction AI-HW05-014 — Soak pass + Task 2 + Task 3

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 19:03–19:20 ICT
- **Commit liên quan:** (commit `test(hw05)` + `docs(hw05)` sau interaction này)

### Your prompt

_(Không có prompt mới — AI xử lý kết quả soak + viết Task 2/3 theo lệnh "triển tiếp" ở AI-HW05-008.)_

### The AI output

- Soak (100 VU, 12′): **27426 samples, Err 0%**, RPS 38.21 phẳng (~2400/phút), p95 max 7ms; RSS răng cưa 49–127MB, cuối 53MB — không rò rỉ đơn điệu. HTML xuất bằng `jmeter -g`.
- **Ngưỡng endurance chốt:** sustained ổn định ≥38 RPS/12′ (và 62 RPS/15′ ở Stress), p95 ≤ 7ms; đỉnh quan sát 157 RPS (spike 5′); breaking point **không chạm tới** trong 200 VU; RAM < 150MB (<1% máy 16GB) — memory ceiling chưa tới.
- `reports/task2-ai-analysis.md`: AI first-pass (bảng 4 run, ngưỡng đề xuất, 6 tối ưu) + human review 5 misinterpretations (M1 avg-vs-p95 checkout 7.0ms; M2 max 748ms outlier/56049; M3 62.4 samples/s ≈ 10.4 workflow/s; M4 CPU% 1-core vs máy; M5 RSS Load +12MB không kết luận leak) + verdict 2 feasible (WAL, phân trang) / 2 hallucinated (index LIKE-wildcard-đầu, cluster mất cart-RAM) / 2 chữa sai bệnh.
- `reports/task3-continuous-testing.md`: pipeline CI (smoke 3′/PR + full nightly), flow chart Mermaid, ngưỡng kép 20% + 3-sigma, bảng trade-off cost/false-alarm.

---

## Interaction AI-HW05-015 — Agent Skill + tick checklist

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 19:20–19:30 ICT
- **Commit liên quan:** (commit `feat(hw05)` sau interaction này)

### Your prompt

_(Không có prompt mới — tiếp tục lệnh "triển tiếp" ở AI-HW05-008.)_

### The AI output

- `skills/performance-test-writer/SKILL.md`: trigger/input-output, ladder 6 bước, hard rules từ sự cố HW05 thật (restart mất fixture, 403 NO_TOKEN, OOM View Results Tree, đơn vị sample/workflow), output contract.
- `skills/performance-test-writer/demo-script.md`: kịch bản quay video demo skill 4–5 phút (do sinh viên tự quay — cần giọng thật).
- Tick checklist: soak/Task 2/Task 3/skill ✅; còn lại main report + README + critique + PDF + ảnh evidence + video + zip.

---

## Interaction AI-HW05-016 — Tổng quát hoá SKILL.md

- **AI tool:** OpenCode agent — Muse Spark 1.3 Contributor (`opencode-go`)
- **Date and time:** 2026-12-01 ~19:35 ICT
- **Commit liên quan:** (commit `feat(hw05)` sau interaction này)

### Your prompt

```text
Tối ưu lại SKILL.md đi, cho nó tổng quát hóa lên để có thể ứng dụng lại ở mọi case performance test về sau nhé.
```

### The AI output

- Viết lại `SKILL.md` theo style skill HW04: frontmatter (name + description), core tổng quát tool-agnostic (JMeter default, k6/postman ghi chú), inputs/procedure 8 bước (mỗi bước 1 prompt + artifact kiểm chứng), hard rules, output contract, pre-delivery check, common pitfalls — không còn hard-code EShop.
- Tách phần EShop thành `examples/eshop-hw05.md` (inputs, 4 run + số liệu, 3 incidents) và `references/workflow.md` (prompt template từng bước).
