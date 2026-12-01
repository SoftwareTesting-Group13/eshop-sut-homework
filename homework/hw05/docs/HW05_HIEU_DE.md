# HW05 — Hiểu đề theo kiểu "mình sẽ ngồi làm gì"

> File này giải thích bài HW05 bằng ngôn ngữ thực dụng, không phải bản liệt kê yêu cầu.
> Đọc kèm: [`2026.HW05.Performance Testing_En.md`](./2026.HW05.Performance%20Testing_En.md) (đề gốc) và [`HW05_TASK_CHECKLIST.md`](./HW05_TASK_CHECKLIST.md) (checklist triển khai).

---

## 1. Một câu tóm tắt

Bài HW05 **không phải** viết test case kiểm tra chức năng đúng/sai. Bài này là:

> **Giả lập nhiều người dùng truy cập EShop cùng lúc, đo xem hệ thống chịu được đến đâu, rồi phân tích kết quả đó (có AI hỗ trợ) và viết báo cáo.**

HW02–HW04 bạn kiểm tra "bấm nút này có ra đúng không". HW05 hỏi: "nếu 100 người cùng bấm thì hệ thống còn trả lời nổi không, chậm bao nhiêu, có sập không, tốn bao nhiêu RAM/CPU?"

---

## 2. Bài này **không** yêu cầu gì (để khỏi bị phân tâm)

- Không cần sửa code SUT, không cần tối ưu hệ thống cho nó nhanh lên. Hệ thống chậm hay sập là **kết quả hợp lệ** — bạn chỉ đo và báo cáo.
- Không cần test frontend/mobile. Chỉ gọi API backend `http://localhost:3000`.
- Không cần test hết 19 FR. Chỉ cần **một luồng người dùng** đi qua 3 nhóm endpoint: đăng nhập → xem/tìm sản phẩm → thêm giỏ → đặt hàng.
- Không cần tự code tool. Dùng JMeter (hoặc k6), cấu hình bằng giao diện.

---

## 3. Công việc thực tế diễn ra như sau

### Bước 1 — Dựng môi trường (khoảng 30 phút)

- Chạy backend EShop.
- Backup database.
- Tạo sẵn ~50–100 tài khoản test (`perf01@eshop.test`…).
- Chuẩn bị 3 file CSV: tài khoản, sản phẩm, thông tin đặt hàng.

### Bước 2 — Định nghĩa "một người dùng ảo" làm gì (khoảng 1 giờ)

Đây là phần quan trọng nhất. Bạn chọn **một hành trình** và cả 3 bài test đều dùng lại đúng hành trình này:

```text
1. POST /api/login                  → lấy token
2. GET  /api/products?search=...    → tìm sản phẩm
3. GET  /api/products/1             → xem chi tiết
4. POST /api/cart                   → thêm vào giỏ (kèm token)
5. POST /api/checkout               → đặt hàng
6. GET  /api/orders/my-orders       → kiểm tra đơn vừa tạo
```

- Mỗi bước nghỉ 1.5–3.5 giây (**think-time**) để giống người thật.
- Dữ liệu lấy từ CSV, không hard-code.

### Bước 3 — Dựng test plan trong JMeter (khoảng 1.5 giờ)

Mở JMeter, kéo các thành phần:

- **Thread Group** — số người dùng ảo.
- **CSV Data Set Config** — đọc file dữ liệu.
- **HTTP Request** — cho từng bước.
- **JSON Extractor** — lấy token từ response login.
- **Assertion** — kiểm tra trả về 200.
- **Timer** — nghỉ giữa các bước.

Lưu thành file `.jmx`. Sau đó **copy ra 3 bản**, giữ nguyên workflow, chỉ đổi "hình dạng tải":

| Kịch bản | Ví dụ cấu hình | Câu hỏi nó trả lời |
| --- | --- | --- |
| **Load** | 30 người dùng, tăng dần trong 60s, chạy 10 phút | "Lúc bình thường, 30 người dùng cùng lúc thì hệ thống ổn không?" |
| **Stress** | Tăng dần 10 → 150 người trong 5 phút, giữ 10 phút | "Tăng dần đến bao nhiêu người thì hệ thống bắt đầu gãy?" |
| **Spike** | Đang 5 người, đột ngột nhảy lên 200 người trong 10 giây, giữ 1 phút, rồi về 5 | "Khách ùa vào đột ngột thì có sập không, sau đó có hồi phục không?" |

**Ví dụ đời thường:**

- **Load** = quán ăn giờ bình thường.
- **Stress** = thêm khách dần đến khi bếp không kịp.
- **Spike** = 200 người ùa vào cùng lúc.
- **Soak** = mở quán 3 tiếng xem bếp có "đuối" dần không.

### Bước 4 — Chạy và thu bằng chứng (khoảng 3 giờ)

Với mỗi kịch bản:

1. Reset database + reset lockout tài khoản.
2. Bật Activity Monitor để xem CPU/RAM của backend.
3. Chạy JMeter, **chụp màn hình có cả JMeter và Activity Monitor trong cùng khung**.
4. Lưu file kết quả `.jtl` — đây là log thô, mỗi request một dòng, là bằng chứng chính TA kiểm tra.
5. Xuất thư mục HTML report (dashboard có biểu đồ).
6. Ghi lại các số: request/giây, p95 (ms), % lỗi, RAM đỉnh.

Riêng Stress/Spike sẽ làm tài khoản bị khoá (SUT khoá sau 2 lần sai, 180 giây), nên phải ghi lại cách reset:

```bash
sqlite3 backend/database.sqlite "UPDATE users SET login_attempts=0, locked_until=NULL;"
```

### Bước 5 — Chạy thêm bài "soak" 10–15 phút (khoảng 1 giờ)

- Chạy ở mức 60–70% tải gây gãy, liên tục 10–15 phút.
- Xem RAM/CPU có tăng dần không.
- Kết luận phải có số, ví dụ:

> "Máy M1 16GB này chịu ổn định ~18 request/giây; sau 15 phút RAM backend tăng từ 120MB lên 480MB nên không thể chạy lâu hơn mà không restart."

Đây là "ngưỡng endurance trên phần cứng của bạn".

### Bước 6 — Nhờ AI phân tích, rồi **bắt lỗi AI** (khoảng 1.5 giờ)

Đưa file `.jtl` cho AI và hỏi: "tính p95, error rate, đề xuất ngưỡng". AI sẽ trả lời. Nhiệm vụ của bạn là **kiểm tra lại bằng số thật trong log** và chỉ ra AI sai chỗ nào.

Ví dụ các lỗi AI thường mắc:

- AI nói "p95 = 320ms" nhưng đó thực ra là cột Average; p95 thật là 1240ms.
- AI nói "403 là lỗi server" nhưng 403 là do tài khoản bị khoá theo thiết kế.
- AI khuyên "thêm index cho cột name" nhưng câu query là `LIKE '%abc%'` nên index không có tác dụng.

Đây là phần ăn điểm G9.3/G9.4: không phải AI làm hộ, mà bạn **review AI**.

### Bước 7 — Đề xuất CI (không cần code) (khoảng 0.5 giờ)

Vẽ một flowchart:

- Mỗi khi có commit, hệ thống tự quyết định có chạy performance test không.
- So p95 với lần trước.
- Nếu chậm hơn 20% thì cảnh báo.

Kèm bảng trade-off: tốn thời gian/tiền, dễ báo động giả. Chỉ cần thiết kế + lý luận, không cần implement.

### Bước 8 — Đóng gói (khoảng 1.5 giờ)

- Viết main report.
- Viết AI audit (log từng prompt).
- Viết AI critique 200–300 từ.
- Quay video ≥ 6 phút có giọng bạn.
- Xuất PDF.
- Zip theo tên `23120223_HW05_AI_Performance_090.zip`.

---

## 4. Ba "Task" trong đề — đừng nhầm với ba "kịch bản"

| Trong đề | Thực chất là gì |
| --- | --- |
| **Task 1** | Làm 3 kịch bản Load/Stress/Spike + soak + thu bằng chứng (70 điểm) |
| **Task 2** | Đưa log cho AI phân tích rồi bắt lỗi AI (10 điểm) |
| **Task 3** | Vẽ quy trình CI tự động chạy perf test (10 điểm) |
| **Agent Skill** | Đóng gói quy trình thành skill tái sử dụng + video demo (10 điểm) |

---

## 5. Sản phẩm cuối cùng trông như thế nào

| File/folder | Nó là gì | Để làm gì |
| --- | --- | --- |
| `23120223_Load_20261128.jmx` | File project JMeter | Chứng minh bạn thiết kế bài test |
| `...Load....jtl` | Log thô từng request | Bằng chứng số liệu thật, TA mở ra kiểm tra |
| `html/` | Dashboard biểu đồ | Xem kết quả trực quan |
| Ảnh chụp màn hình | JMeter + Activity Monitor | Chứng minh chạy trên máy bạn |
| Video YouTube | 6 phút bạn vừa thao tác vừa kể | Chứng minh bạn hiểu và tự làm |
| `main-report.md` | Báo cáo chính | Kể lại toàn bộ quá trình + kết quả + nhận xét |
| `ai-audit.md` | Log prompt/output AI | Bắt buộc theo chính sách AI |
| `ai-critique.md` | 200–300 từ nhận xét AI | Bắt buộc |
| `skills/` | Skill tái sử dụng | Điểm G9.6 |
| `README.md` | Bảng tóm tắt + tự đánh giá | Điểm nhanh cho TA |

---

## 6. Cách chấm điểm → nên dồn sức vào đâu

- **70/100 điểm** nằm ở việc chạy đủ 3 kịch bản và **có bằng chứng thật** (log, ảnh, video, HTML report). Đây là phần nặng nhất.
- Hệ thống chạy nhanh hay chậm **không ảnh hưởng điểm**. Điểm nằm ở phương pháp đúng, số liệu trung thực, biết giải thích.
- 20 điểm còn lại là phân tích AI + CI + skill — làm sau, khi đã có log.
- Đừng dành quá nhiều thời gian tối ưu report trước khi có đủ 3 file `.jtl`.

---

## 7. Nếu bây giờ bắt tay vào, 2 giờ đầu làm đúng thứ tự này

1. Cài JDK + JMeter:
   ```bash
   brew install --cask temurin
   brew install jmeter
   ```
2. Chạy backend, mở `http://localhost:3000/api/products` xem có JSON không.
3. Tạo 5 tài khoản test bằng `POST /api/register`.
4. Dựng **một** plan JMeter với **1 thread**, chạy 1 lần, xem View Results Tree thấy đủ 6 request trả 200.
5. Chỉ khi bước 4 chạy được mới nhân lên 30 thread và bắt đầu đo.

> Bước 4 là "chốt chặn" — rất nhiều bạn bị kẹt vì nhảy thẳng lên 100 thread khi plan còn sai token/CSV.

---

## 8. Tóm lại

Bạn không "làm bài kiểm thử chức năng" nữa, mà là **đóng vai kỹ sư performance**:

1. Dựng một đoàn người dùng ảo.
2. Đo hệ thống dưới 3 kiểu tải: bình thường, tăng dần đến gãy, và đột ngột.
3. Ghi lại bằng chứng (log, ảnh, video).
4. Viết báo cáo và bắt lỗi AI phân tích.
