# Task 3 — Đề Xuất Mô Hình Kiểm Thử Hiệu Năng Liên Tục (Continuous Performance Testing Proposal — Bloom-AI G9.6)

> **Hệ thống áp dụng (SUT):** EShop Backend (`Node.js + Express + SQLite`)  
> **Cơ sở thực nghiệm:** Kết quả kiểm chứng và các lỗi thực tế đã ghi nhận trong `docs/Task2_Final_Analysis.md` và GitHub Issues `#137`–`#140` (Load baseline `p95 = 12.00 ms`, Spike Active `p95 = 187 ms` ở `566.19 req/s`, Spike Recovery `p95 = 17 ms`, RAM nền `node.exe = 21.7 MB`, RAM sau Stress = `143.5 MB`).

---

## 1. Kiến Trúc Tổng Thể & Cơ Chế Theo Dõi Commit (Commit-Aware Triggering)

### 1.1. Kiến trúc tổng thể Pipeline
Thay vì chạy kiểm thử hiệu năng thủ công rời rạc vào cuối kỳ (dễ bỏ lọt suy giảm hiệu năng cho tới khi lên production), mô hình đề xuất tích hợp **GitHub Actions** với **Apache JMeter CLI (Non-GUI)** *(hoặc k6)* thành một quy trình tự động khép kín gắn trực tiếp vào vòng đời Git (`pull_request`, `push` vào `main`, và `schedule` hàng đêm):

1. **Trigger & Diff Analyzer:** Khi có `pull_request` nhắm vào nhánh `main` hoặc `push` lên `main`, workflow phân tích danh sách tệp thay đổi (`git diff --name-only` / `dorny/paths-filter`) để phân loại mức độ rủi ro hiệu năng.
2. **Ephemeral SUT & Clean DB Provisioning:** Khởi tạo môi trường backend Node.js cô lập, reset file `backend/database.sqlite` về trạng thái sạch và chạy script seed (`performance/seed_users.js`) nhằm loại bỏ hoàn toàn trạng thái tồn dư (như tài khoản đang bị khóa 180s từ lượt chạy trước).
3. **Headless Load Generator + Resource Telemetry:** Chạy JMeter ở chế độ Non-GUI (`jmeter -n -t ... -l ... -e -o ...`) song song với script thu thập tài nguyên tiến trình `node.exe` (`rss`, `heapUsed`, `%CPU` theo chu kỳ 1 giây) để tránh "mù tài nguyên" (*Resource Blindness*).
4. **Regression Gate & Rolling Baseline Store:** Script phân tích đọc raw `.jtl` / `statistics.json` + log RAM, đối chiếu với **Rolling Baseline** (lưu dưới dạng JSON artifact / branch `perf-baselines` của 5 lần chạy hợp lệ gần nhất trên `main`) để quyết định **Pass / Soft Warning / Block PR**.

### 1.2. Bộ quy tắc phân tầng quyết định (Change-Based Decision Gate)

Để không lãng phí tài nguyên CI cho những thay đổi vô hại nhưng vẫn bảo vệ chặt các thành phần nhạy cảm của EShop, pipeline áp dụng ma trận quyết định 4 tầng:

| Tầng (Tier) | Điều kiện kích hoạt (Đường dẫn / Sự kiện Git) | Bộ kiểm thử thực thi | Thời gian dự kiến | Hành động Gate |
| --- | --- | --- | :---: | --- |
| **Tier 0 — Skip** | Chỉ thay đổi `docs/**`, `**/*.md`, `.gitignore`, ảnh/tài liệu, hoặc thay đổi chỉ gồm comment | **Bỏ qua** toàn bộ kiểm thử hiệu năng | ~10 giây | Pass ngay lập tức |
| **Tier 1 — Smoke / Fast Load** | Thay đổi `frontend-web/**`, `frontend-admin/**`, `frontend-mobile/**`, hoặc các route phụ ít rủi ro DB | Chạy **Smoke Load nhanh** (`25 VU`, Ramp-up `15s`, Duration `60–90s`, dùng `users_load.csv`) | ~2 phút | Kiểm tra nhanh `p95`, `HTTP 5xx = 0` |
| **Tier 2 — Full Performance Suite** | Commit/PR chạm vào các tệp nhạy cảm về hiệu năng: `backend/server.js`, `backend/database.js`, schema/migration SQL, middleware xác thực (`authenticateToken`), `backend/package.json`, hoặc `performance/**/*.jmx` | Chạy **Load Test (25 VU, 120s)** + **Spike Test (Baseline 15 VU + Spike 130 VU, 120s)** + **Giám sát RAM `node.exe`** (trước, trong và sau khi dừng tải) + kiểm tra hồi quy lỗi `401` TOCTOU | ~6–8 phút | **Hard Gate:** So sánh p95/5xx/RAM với Rolling Baseline; Block PR nếu xác nhận Regression |
| **Tier 3 — Nightly Deep Stress & Soak** | Chạy định kỳ tự động bằng `schedule` (`cron: '0 19 * * *'` UTC = 02:00 sáng giờ VN) trên nhánh `main` | Chạy **Deep Stress (>200 VU)** để đo lại Breaking Point + **Endurance / Soak Test (10–15 phút)** để phát hiện Memory Leak (như rủi ro `userCarts` & RAM `143.5 MB`) | ~20–25 phút | Tạo GitHub Issue tự động nếu phát hiện rò rỉ RAM hoặc tụt ngưỡng chịu tải |

### 1.3. Minh họa cấu trúc Trigger trong GitHub Actions (`.github/workflows/perf-ci.yml`)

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

---

## 2. Sơ Đồ Luồng Kiểm Thử Hiệu Năng Liên Tục (Flowchart)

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

---

## 3. Cơ Chế Phát Hiện Suy Giảm p95 (p95 Regression Detection)

### 3.1. Mốc nền thực tế từ bài đo EShop (`docs/Task2_Final_Analysis.md`)

Pipeline sử dụng các mốc thực đo đã kiểm chứng của EShop làm tập baseline khởi tạo (*Initial Anchor Baseline*):

| Kịch bản / Pha đo | Mốc Baseline thực đo (EShop) | Ý nghĩa kiểm soát |
| --- | :---: | --- |
| **Load Test (25 VU)** | `p95 = 12.00 ms` (`Avg = 5.17 ms`, `0.00%` lỗi) | Mốc vận hành chuẩn hằng ngày |
| **Spike — Pha 1 Baseline (15 VU)** | `p95 = 12.00 ms` (`Avg = 4.50 ms`, `8.81 req/s`) | Đường nền trước xung |
| **Spike — Pha 2 Active Spike (145 VU)** | `p95 = 187.00 ms` (`Avg = 111.05 ms`, `566.19 req/s`) | Độ trễ cực đại khi bão hòa khóa SQLite |
| **Spike — Pha 3 Recovery (15 VU)** | `p95 = 17.00 ms` (`Avg = 4.84 ms`) | Khả năng xả hàng đợi sau đột biến |
| **RAM tiến trình `node.exe`** | Nền `21.7 MB` (tăng lên `143.5 MB` sau Stress) | Giám sát phình bộ nhớ / Memory Leak |

### 3.2. Quy tắc phát hiện suy giảm p95 hai lớp (Dual-Guard Threshold)

Nếu chỉ dùng **ngưỡng tương đối (%)**, các hệ thống có độ trễ nền rất thấp (như EShop local chỉ `12 ms`) sẽ liên tục phát sinh cảnh báo giả vì một dao động nhỏ vài mili-giây đã tương đương 20–30%. Ngược lại, nếu chỉ dùng **ngưỡng tuyệt đối (ms)**, sẽ khó áp dụng đồng nhất cho cả pha Load (`12 ms`) lẫn pha Spike (`187 ms`).

Vì vậy, mô hình áp dụng **Điều kiện Kép (Relative Guard AND Absolute Floor)** dựa trên **Rolling Baseline** ($B_{p95}$ = trung vị/trung bình trượt của **5 lần chạy hợp lệ gần nhất trên `main`**):

$$\text{p95 Regression} \iff \left( \frac{C_{p95} - B_{p95}}{B_{p95}} > 0.25 \right) \;\land\; \left( C_{p95} - B_{p95} > 10\text{ ms} \right)$$

*Ngoài ra, để chống hiện tượng **trôi baseline chậm (Baseline Drift)** — nơi mỗi PR tăng thêm 3–5 ms và không bao giờ vượt ngưỡng từng lượt — pipeline kiểm tra thêm một điều kiện phụ so với **Golden Release Anchor** ($A_{p95}$ của phiên bản release đầu kỳ): cảnh báo nếu $C_{p95} > A_{p95} \times 1.50$ và $C_{p95} - A_{p95} > 15\text{ ms}$.*

#### Ví dụ minh họa cụ thể trên số liệu EShop

| Tình huống kiểm thử | Baseline $B_{p95}$ | Kết quả PR $C_{p95}$ | Chênh lệch tương đối (%) | Chênh lệch tuyệt đối (ms) | Kết luận của Gate | Giải thích |
| --- | :---: | :---: | :---: | :---: | :---: | --- |
| **Load — Nhiễu nhỏ** | `12.0 ms` | `15.0 ms` | `+25.0%` | `+3.0 ms` *(≤ 10 ms)* | **PASS (Không báo giả)** | Tuy tăng 25% nhưng độ lệch thực chỉ 3 ms, nằm trong vùng dao động tự nhiên của OS/GC. |
| **Spike Recovery — Nhiễu nhỏ** | `17.0 ms` | `22.0 ms` | `+29.4%` | `+5.0 ms` *(≤ 10 ms)* | **PASS (Không báo giả)** | Vượt +25% nhưng lệch tuyệt đối chỉ 5 ms, tránh cảnh báo giả. |
| **Load — Hồi quy thật** *(ví dụ thêm truy vấn nặng hoặc bỏ index)* | `12.0 ms` | `25.0 ms` | `+108.3%` *(> 25%)* | `+13.0 ms` *(> 10 ms)* | **REGRESSION (Retry → Block PR)** | Thỏa đồng thời cả 2 điều kiện → phát hiện ngay suy giảm ở tải thường. |
| **Spike Active — Hồi quy thật** *(ví dụ tăng khóa ghi SQLite)* | `187.0 ms` | `245.0 ms` | `+31.0%` *(> 25%)* | `+58.0 ms` *(> 10 ms)* | **REGRESSION (Retry → Block PR)** | Độ trễ đỉnh vượt ngưỡng chịu đựng đáng kể cả về % lẫn ms. |

### 3.3. Tách biệt lỗi hệ thống (System Errors) với lỗi nghiệp vụ cố ý (Expected Business Errors)

Một bài học quan trọng từ Task 2 là nếu dùng quy tắc ngây thơ `Total Error % > 1% => FAIL`, mọi bài chạy Stress/Spike sử dụng `users_stress.csv` đều sẽ **Fail sai** vì ~11% lỗi (`10.99%` Stress, `10.97%` Spike) đến từ **kịch bản kiểm thử Account Lockout cố ý (`401`/`403`)**, trong khi server có **`0` lỗi 5xx**. Do đó, bộ phân tích `.jtl` trong pipeline tách lỗi thành **3 rổ độc lập**:

1. **System / Infrastructure Error Rate (`HTTP 5xx`, `Non HTTP response code`, Connection Reset, Timeout):**
   - **Ngưỡng cứng:** `0.00%` cho Load Test và `< 0.10%` cho Spike/Stress. Chỉ cần phát sinh `HTTP 500` (như `SQLITE_BUSY` hay unhandled exception) → **Fail Gate ngay lập tức**, bất kể `p95` đẹp đến đâu.
2. **Expected Business Error Rate (`HTTP 401` / `403` trên tập dữ liệu lockout `users_stress.csv`):**
   - **Không cộng dồn** vào tỷ lệ lỗi hệ thống.
   - Đối chiếu theo **dải kiểm soát nghiệp vụ**:
     - Ở kịch bản dùng `users_load.csv` (toàn tài khoản hợp lệ): `401/403` phải bằng **`0`**.
     - Ở kịch bản dùng `users_stress.csv` (có `user1`/`user2` sai mật khẩu): tỷ lệ `403` phải nằm trong biên kỳ vọng của dữ liệu (`~15%–18%` trên Login), và sau khi vá lỗi TOCTOU (Issue `#137`), số lỗi `401` trong cửa sổ `< 180s` phải **`<= 6`** (3 lần sai × 2 user) — nhờ đó pipeline còn tự động **phát hiện hồi quy Race Condition**!
3. **Resource / Memory Health Check (`node.exe`):**
   - Ghi nhận 3 mốc: `RAM_start` (nền ~`21.7 MB`), `RAM_peak` (đỉnh trong pha chạy), và `RAM_idle_after_30s` (sau khi dừng tải 30 giây).
   - Trong **Nightly Soak Test (15 phút)**, tính hồi quy tuyến tính (slope) của `heapUsed` và `rss` theo thời gian: nếu độ dốc dương liên tục (ví dụ `> +2 MB/phút` kéo dài không phẳng hóa) → gắn cờ **Memory Leak Suspect**.

---

## 4. Phân Tích Đánh Đổi (Trade-offs: Cost vs. False Alarms)

Việc triển khai kiểm thử hiệu năng liên tục luôn tồn tại sự đánh đổi trực tiếp giữa **Chi phí vận hành (Cost)** và **Độ tin cậy / tỷ lệ cảnh báo giả (False Alarms)**. Bảng dưới đây phân tích 5 trục đánh đổi chính và phương án cân bằng tối ưu cho EShop:

| Trục đánh đổi | Rủi ro về Chi phí (Cost) | Rủi ro về Cảnh báo giả / Bỏ lọt (False Alarms vs. False Negatives) | Giải pháp giảm thiểu đề xuất cho EShop |
| --- | --- | --- | --- |
| **1. Phạm vi chạy trên mỗi commit** | Chạy Full Suite (10–25 phút) cho mọi commit làm đốt nhanh hạn mức CI minutes (GitHub Actions) và kéo dài thời gian chờ merge PR của lập trình viên. | Bỏ qua quá nhiều tệp có thể để lọt hồi quy gián tiếp (ví dụ cập nhật thư viện trong `package.json`). | Áp dụng **Change-Based Decision Gate 4 tầng** (Mục 1.2): chỉ chạy Tier 2 trên PR chạm tệp nhạy cảm (`server.js`, `database.js`, `package.json`, `.jmx`) và đẩy Stress/Soak nặng xuống **Tier 3 Nightly**. |
| **2. Hạ tầng Runner: GitHub-hosted vs. Self-hosted** | **Self-hosted runner** (máy chủ/VM cố định không chia sẻ tải) tốn chi phí thuê máy (~20–40 USD/tháng) và công bảo trì hệ điều hành. | **GitHub-hosted runner** (VM dùng chung) chịu hiệu ứng **Noisy Neighbors** (tranh chấp CPU/Disk I/O với các job khác trên cùng host), dễ khiến `p95` SQLite nhảy ngẫu nhiên 20–50 ms → **tỷ lệ False Alarm cao** gây mệt mỏi cảnh báo (*Alert Fatigue*). | Dùng **Self-hosted runner cố định** (pin CPU/RAM, chạy bằng Docker với `--cpus` cố định) cho Tier 2 & Tier 3. Nếu bắt buộc dùng GitHub-hosted runner: chỉ dùng làm **Soft Warning** cho PR và kết hợp chạy lặp xác nhận (**Retry-on-Regression**). |
| **3. Độ nhạy của ngưỡng phát hiện p95** | Siết ngưỡng quá chặt làm tăng số lần chạy retry và tốn giờ kỹ sư điều tra các cảnh báo không có thật. | Ngưỡng quá chặt (ví dụ chỉ `> +10%`) gây bão cảnh báo giả do nhiễu V8/JVM GC; ngưỡng quá lỏng (ví dụ `> +100%`) bỏ lọt suy giảm nhỏ tích tụ dần theo từng sprint. | Kết hợp **Dual-Guard Threshold (`> 25%` VÀ `> 10 ms`)** + **Warm-up 15–30s** (loại bỏ giai đoạn JIT khởi động nguội khỏi phép tính `p95`) + **Golden Anchor Check** chống trôi baseline chậm. |
| **4. Cơ chế chặn PR (Blocking vs. Advisory)** | Chặn PR ngay lần đầu vượt ngưỡng (Hard Block) gây gián đoạn luồng làm việc khi gặp nhiễu thoáng qua (transient jitter). | Chỉ cảnh báo không chặn (Advisory only) thường bị dev bỏ qua khi gấp tiến độ, làm hồi quy hiệu năng lọt thẳng lên `main`. | Áp dụng **Retry-on-Regression (Confirm 2/2)**: chỉ **Hard Block PR** khi cả **2 lần chạy liên tiếp** đều xác nhận vượt ngưỡng hoặc có **HTTP 5xx > 0**; nếu lần 2 Pass thì ghi **Soft Warning** (đánh dấu nghi vấn nhiễu môi trường) và cho phép merge. |
| **5. Chuẩn bị dữ liệu sạch & độ sâu kiểm thử bộ nhớ** | Reset DB + chạy Soak Test 15 phút trên mỗi PR tốn quá nhiều thời gian phản hồi (feedback loop chậm). | Không reset DB làm tài khoản bị khóa 180s từ lượt trước gây sai lệch hoàn toàn tỷ lệ lỗi; bỏ hẳn Soak Test thì không phát hiện được rò rỉ RAM (như `node.exe` tăng lên `143.5 MB` hay `userCarts`). | **Tách đôi mục tiêu:** Mọi lượt chạy đều **bắt buộc Reset & Seed DB** (tốn < 3 giây nhưng đảm bảo tính lặp lại 100%); còn **Endurance/Soak Test (15 phút)** chạy tách riêng ở **Nightly Pipeline** để vừa bảo vệ tốc độ PR ban ngày, vừa phát hiện sớm Memory Leak trong vòng tối đa 24 giờ. |

### Tổng kết chiến lược cân bằng (Sweet Spot)
Với quy mô dự án như EShop, điểm cân bằng hiệu quả nhất về cả chi phí lẫn độ chính xác là:
1. **Lọc thông minh theo `git diff`** (tiết kiệm ~60–70% lượt chạy CI vô ích trên các commit tài liệu/UI).
2. **Ngưỡng kép (`>25%` AND `>10ms`) + Tách rạch ròi `5xx` với `401/403` + Retry-on-Regression (2/2)** để kéo tỷ lệ cảnh báo giả xuống mức tối thiểu mà không làm giảm khả năng bắt hồi quy thật.
3. **Phân vai rõ PR Gate vs. Nightly:** PR Gate giữ vòng phản hồi nhanh (~2–8 phút) bảo vệ độ trễ `p95` và lỗi `5xx`, còn Nightly Pipeline đảm nhiệm Deep Stress (>200 VU) và Endurance/Soak Test (15 phút) để kiểm soát trần tài nguyên và rò rỉ RAM dài hạn.
