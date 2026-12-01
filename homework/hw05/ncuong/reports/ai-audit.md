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

### The AI output

- Phụ lục A (mẫu điền prompt cho `4bc8829`/`f8bfcc8`) **đã bỏ**: sinh viên xác nhận 2 commit thuộc homework tuần khác, out-of-scope HW05.
- Tiếp tục Task 1: reset backend + chạy Load thật (30 VU, 10 phút); checklist + audit tick theo từng đợt.
- Nguyên tắc từ nay: mỗi đợt việc = 1 commit + 1 audit entry + tick checklist.

---

## Phụ lục A — (ĐÃ BỎ — out-of-scope)

Sinh viên xác nhận (01/12): `4bc8829` và `f8bfcc8` thuộc homework tuần khác, **không cần audit trong HW05**. Không bịa prompt/output cho 2 commit này.
