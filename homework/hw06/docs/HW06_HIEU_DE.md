# HW06 — Hiểu đề theo kiểu "mình sẽ ngồi làm gì" (bản chi tiết)

> File này giải thích đề HW06 bằng ngôn ngữ thực dụng.
> Đọc kèm: [`2026.HW06.API Testing_En.md`](./2026.HW06.API%20Testing_En.md) (đề gốc) và [`HW06_TASK_CHECKLIST.md`](./HW06_TASK_CHECKLIST.md) (checklist triển khai).
> Spec API: `api_specification.md` ở root repo. Base URL: `http://localhost:3000`.
> Sinh viên: Dương Nhật Cường — 23120223. Header bắt buộc: `X-Student-Id: 23120223`.
> Phạm vi: FR-01 register + FR-10 cancel (user) + FR-14 category CRUD.

---

## 1. Một câu tóm tắt

Bài HW06 **không phải** test giao diện web. Bài này là:

> **Chọn 3 API backend của EShop (mỗi Pool A/B/C một cái), nhờ AI sinh test case theo đúng 4 nhóm kỹ thuật, tự mình chấm lại từng case, tự viết thêm case AI bỏ sót, chạy thật bằng Postman/Newman, log bug thật, cho vào CI, rồi thiết kế một "máy đẻ test case" bằng AI.**

HW02–HW04 hỏi "bấm nút này có ra đúng không". HW05 hỏi "nhiều người bấm cùng lúc có sập không". HW06 hỏi: **"API có đúng spec không, có bị hack được không, có chuyển trạng thái bậy được không?"**

---

## 2. Bài này **không** yêu cầu gì (để khỏi bị phân tâm)

- Không cần test hết 19 FR. Chỉ cần **3 API**, mỗi Pool A/B/C một cái. Pool D mobile bỏ hẳn.
- Không cần sửa code SUT. Chỉ cần tìm bug và báo cáo.
- Không được dùng một prompt AI duy nhất kiểu "sinh hết test cho tao". Đề **cấm** — phải dẫn AI từng bước đúng technique đã học.
- Không cần test frontend (5173/5174). Chỉ gọi backend `:3000`.
- Không được nộp raw output AI mà không sửa. Nộp thế là vi phạm "human review", mất điểm.
- Không cần hệ thống pass hết. Có bug là **tốt** — bug có Issue + screenshot là điểm.

---

## 3. Đề bắt làm gì — giải thích từng chữ

### 3.1. "Chọn 3 API, mỗi Pool một cái"

- Pool A (xác thực/sản phẩm đọc), Pool B (giỏ/checkout/đơn), Pool C (admin). Xem đánh giá chi tiết từng FR ở mục 4.
- Mỗi API là **một endpoint chính** + các endpoint phụ để setup (VD: test checkout cần login trước — login là setup, checkout mới là API chấm điểm).
- Phải hỏi group trước để **không trùng bộ 3**. Trùng là rắc rối copy — đề ghi copy cả prompt cũng 0 điểm.

### 3.2. "Generate ≥35 case/API, phủ 4 nhóm"

Đây là lõi của đề. 4 nhóm bắt buộc, thiếu nhóm nào là mất điểm nhóm đó:

1. **Domain partitions (phân vùng tương đương):** mọi tham số của API đều phải có case hợp lệ / không hợp lệ / biên / thiếu / sai kiểu. VD: email (đúng, thiếu @, rỗng, 255 ký tự), password (đúng, sai, rỗng), price (dương, 0, âm, chuỗi), search (thường, rỗng, ký tự đặc biệt).
2. **State transitions:** đơn hàng `pending → confirmed → shipping → delivered` + luật hủy. API nào dính tới đơn hàng thì phải có ma trận chuyển hợp lệ/bất hợp lệ. API không dính đơn (như login) thì state là lockout (bình thường → sai 1 lần → khóa → mở khóa).
3. **Security SEC-01–SEC-07:** SQL injection, IDOR (truy cập dữ liệu người khác), leo quyền (user gọi API admin), thiếu/sai token, lộ dữ liệu nhạy cảm. Mỗi API phải có ít nhất vài case tấn công với payload cụ thể.
4. **Schema validation:** response có đúng hình dạng spec không — đủ field không, kiểu đúng không, status code đúng không (200 vs 401 vs 403 vs 404 khác nhau ra sao).

### 3.3. "Audit VALID/INVALID/INCOMPLETE"

- **VALID:** chạy được ngay, expected khớp hành vi thật của SUT.
- **INVALID:** expected sai so với SUT (AI đoán 404 nhưng SUT trả 401) → sửa expected, ghi lý do + cách verify (curl/Postman ngày nào).
- **INCOMPLETE:** thiếu precondition/setup (AI bảo "hủy đơn shipping" nhưng không nói lấy đơn shipping ở đâu) → bổ sung bước setup.
- Mọi case phải có 1 trong 3 nhãn. Không nhãn = chưa audit.

### 3.4. "Extend ≥5 case tự viết"

AI giỏi sinh case "sách vở", dở sinh case "cần setup 2–3 bước" và "cần tư duy kẻ tấn công". Đánh vào đó: brute-force, IDOR, leo quyền, tiền âm, nhảy cóc trạng thái, token hết hạn. Mỗi case thêm phải giải thích **vì sao AI miss** (prompt thiếu ngữ cảnh / model mặc định tin spec / API cần setup phức tạp).

### 3.5. "Execute Postman + Newman, header X-Student-Id"

- 1 collection, mỗi API một folder. Mọi request phải có header `X-Student-Id: 23120223` (làm bằng pre-request script ở cấp collection cho chắc).
- Mở Postman Console chụp ảnh thấy header → bằng chứng anti-cheat.
- Chạy bằng Newman trên `localhost`, xuất HTML report → bằng chứng chạy thật.

### 3.6. "Report bugs ra Issues"

Bug reproduce được bằng Postman/curl thì tạo GitHub Issue: tiêu đề, môi trường, bước tái hiện copy-paste được, expected/actual, screenshot. Kể cả bug AI miss cũng ghi rõ.

### 3.7. "Postman features + CI/CD"

- Dùng càng nhiều tính năng Postman càng tốt: workspace, collection, variables, environments, pre-request script, tests, Runner + data file, monitor, mock server. Xong **liệt kê** đã dùng gì trong report.
- CI: cho collection vào GitHub Actions chạy Newman. Cần **2 runs**: 1 xanh (pass hết) + 1 đỏ (1 case fail cố ý). Lưu link + screenshot cả hai + viết report ngắn.

### 3.8. "Agent Skill — máy đẻ test case"

Thiết kế (không cần code chạy hoàn hảo): input là API spec → output là test cases. Nộp **diagram tự vẽ** (tool gì cũng được nhưng tự thiết kế, cấm để AI vẽ hộ) + **pseudocode**. Khuyến khích đóng thành Skill tái dùng + video demo cho 1 API.

### 3.9. "Audit + Critique + Git log + Zip"

- Audit: mỗi lần hỏi AI ghi tool / ngày giờ / prompt / output.
- Critique: 200–300 từ (đếm từ!), trả lời 3 câu: AI sai/thiếu ở đâu, vì sao miss, bài học cộng tác.
- Git: mỗi bước 1 commit (generate, audit, extend, execute cho mỗi API...), xuất log ra txt.
- Zip tên `23120223_HW06_AI_API_090.zip`, đủ file theo checklist. Thiếu 1 file bắt buộc = 0.

---

## 4. Đánh giá tiềm năng từng FR (để chọn 3 API)

> Đánh giá dựa trên **spec + khả năng phủ 4 nhóm của đề**, chưa đụng code. Thang tiềm năng: ★★★★★ = rất hợp HW06, ★ = nên tránh.
> Cột "4 nhóm" ghi nhóm nào FR đó cho nhiều đất diễn.

### 4.1. Pool A — Authentication, Categories, Products

| FR | Endpoint (spec) | Auth | 4 nhóm tiềm năng | Đánh giá & lý do | Tiềm năng |
| --- | --- | --- | --- | --- | --- |
| FR-01 register | `POST /api/register` `{name, email, password}` | không | Partition ★★★★★ (3 field đều giàu biên), Security ★★★★ (trùng email, SQLi, pass yếu), Schema ★★★ | Dễ setup (không cần token), case nhiều, bug hay gặp (trùng email, pass rỗng vẫn qua). Hợp người thích test validation thuần. Nhược: không có state machine. | ★★★★ |
| FR-02 login + lockout | `POST /api/login` `{email, password}` → `{token, user}` | không | Partition ★★★★★, State ★★★★★ (lockout là state: thường → sai → khóa → mở), Security ★★★★★ (SQLi, brute-force, enum user, token), Schema ★★★★ | **Ứng viên số 1 Pool A.** Một mình nó phủ cả 4 nhóm, state lockout hay, security nhiều. Setup dễ (chỉ cần user có sẵn). | ★★★★★ |
| FR-03 forgot/reset (2 bước) | `POST /api/forgot-password` `{email}` → `{resetToken}`; `POST /api/reset-password` `{email, resetToken, newPassword}` | không | Partition ★★★★, State ★★★★ (2 bước phụ thuộc nhau), Security ★★★★★ (OTP đoán được, reset không cần login), Schema ★★★ | Hay nhưng setup phức tạp (phải gọi bước 1 lấy token rồi mới test bước 2), dễ flaky. Hợp nếu muốn khoe state 2 bước + OTP. | ★★★★ |
| FR-04 profile | `GET /api/users/me`, `PUT /api/users/me` `{name, shipping_address, phone}` | Bearer | Partition ★★★★ (3 field), Security ★★★★★ (không token, token người khác, sửa field cấm như role) | Phải có token trước. Đất security tốt (IDOR, leo quyền nếu cho sửa role). Nhược: ít state. | ★★★★ |
| FR-05 listing/search | `GET /api/products`, `GET /api/products?search=` | không | Partition ★★★★★ (search rỗng, dài, ký tự đặc biệt, SQLi), Security ★★★★, Schema ★★★★ (mảng, phân trang, rỗng) | Không cần auth, chạy nhanh, data-driven tốt. Nhược: không state, ít phân quyền. Hợp người thích test tìm kiếm + schema mảng. | ★★★★ |
| FR-06 product detail | `GET /api/products/:id` | không | Partition ★★★ (id số/chuỗi/âm/không tồn tại), Schema ★★★★ (object vs rỗng vs 404) | Quá đơn giản đứng một mình — khó đủ 35 case hay nếu không gộp với FR-05. Chỉ nên chọn nếu gộp "detail + search" thành 1 API. | ★★ |

**Phạm vi Pool A:** FR-01 register. FR-05 là phương án dự phòng. FR-06 không nên đứng một mình.

### 4.2. Pool B — Shopping Cart and Checkout

| FR | Endpoint (spec) | Auth | 4 nhóm tiềm năng | Đánh giá & lý do | Tiềm năng |
| --- | --- | --- | --- | --- | --- |
| FR-07 cart | `GET /api/cart`, `POST /api/cart` `{id, name, price, quantity}` | Bearer | Partition ★★★★★ (quantity âm/0/lớn, price âm, thiếu field), Security ★★★★ (giá do client gửi — sửa giá?), Schema ★★★★ | Cần token. Hay ở chỗ body do client tự khai giá/số lượng → nhiều case gian lận. Nhược: state giỏ (rỗng/có hàng) đơn giản. | ★★★★ |
| FR-08 checkout | `POST /api/checkout` `{total_amount, shipping_address}` → `{orderId}` | Bearer | Partition ★★★★★ (tiền âm/0/chuỗi/khổng lồ, địa chỉ rỗng/dài), State ★★★★★ (tạo order pending — cửa ngõ vào state machine), Security ★★★★ (tiền do client gửi, không token), Schema ★★★★ | **Ứng viên số 1 Pool B.** Là cầu nối vào FR-10, setup cho API Pool C luôn. Case tiền + địa chỉ rất giàu. Cần setup login + (có thể) cart trước. | ★★★★★ |
| FR-09 coupons | `POST /api/apply-coupon` `{code, total_amount, user_id}` | không (theo spec) | Partition ★★★★★ (mã sai/hết hạn, tiền dưới mức tối thiểu, biên `>=` vs `>`), State ★★★ (chưa dùng/đã dùng/hết lượt), Security ★★★ | Tính toán giảm giá → case biên và công thức nhiều. Nhược: logic phụ thuộc seed coupon (mã nào còn hạn?), dễ flaky nếu không kiểm seed. | ★★★ |
| FR-10 order state machine | `PUT /api/orders/:id/cancel` (user hủy), `PUT /api/admin/orders/:id/status` (admin chuyển) | Bearer | State ★★★★★ (ma trận pending/confirmed/shipping/delivered/canceled), Security ★★★★ (hủy đơn người khác?) | Nếu chọn FR-10 phía user (cancel) thì state hay nhưng hẹp (chủ yếu quanh cancel). Nên để state machine "nặng" cho Pool C (admin), Pool B lấy checkout làm cửa ngõ. | ★★★★ (phía user) |
| FR-11 order history | `GET /api/orders/my-orders`, `GET /api/orders/:id` | Bearer (my-orders); `/:id` theo spec không ghi auth | Partition ★★, Security ★★★★★ (xem đơn người khác — IDOR là mỏ vàng), Schema ★★★★ | Đứng một mình thì ít partition/state, khó đủ 35 case hay. Hợp làm **API phụ/setup** (verify sau checkout) hoặc gộp với FR-08. Không nên chọn làm API chính Pool B. | ★★ |

**Phạm vi Pool B:** FR-10 cancel (phía user) — API giữ vai trò cover state đơn hàng. FR-07 là phương án dự phòng. FR-11 chỉ nên làm phụ (verify sau khi tạo/hủy đơn).

### 4.3. Pool C — Web Admin

| FR | Endpoint (spec) | Auth | 4 nhóm tiềm năng | Đánh giá & lý do | Tiềm năng |
| --- | --- | --- | --- | --- | --- |
| FR-12 access control | Không phải 1 endpoint mà là **thuộc tính** của mọi API admin (user gọi có 403 không) | Bearer (+ role admin) | Security ★★★★★ | Không nên chọn đứng một mình vì không có endpoint riêng — mà nên **phủ vào mọi API Pool C** (mỗi API admin đều có case "user thường gọi → 403"). | ★★ (đứng riêng) / ★★★★★ (phủ chéo) |
| FR-13 dashboard | Spec không định nghĩa endpoint riêng | ? | — | Không có endpoint rõ trong spec → khó viết 35 case + khó chạy Newman. Tránh. | ★ |
| FR-14 category CRUD | `GET/POST/PUT/DELETE /api/categories...` | Bearer (theo spec) | Partition ★★★★ (tên rỗng/trùng/dài), Security ★★★★ (user thường CRUD?), Schema ★★★ | CRUD đầy đủ 4 verbs → dễ đủ số lượng. Nhược: ít state, nghiệp vụ đơn giản. Hợp người thích CRUD thuần. | ★★★ |
| FR-15 product CRUD | `POST/PUT/DELETE /api/products...` `{name, price, description, imageUrl, category_id}` | Theo spec **không ghi auth** cho product CRUD (khác categories) | Partition ★★★★★ (price âm/0/chuỗi, thiếu field, category không tồn tại), Security ★★★★★ (ai cũng gọi được? user thường?), Schema ★★★★ | **Ứng viên mạnh Pool C.** Param nhiều + giàu biên (price), security mập mờ auth → nhiều case phân quyền hay. Setup cần (có thể) token admin. | ★★★★★ |
| FR-16 import CSV | `POST /api/admin/import-products` `{products: [...]}` | Bearer admin | Partition ★★★★★ (mảng rỗng, thiếu tên, giá sai, hàng loạt), Security ★★★★, Schema ★★★★ | Hay nhưng body phức tạp (mảng lồng nhau), setup seed khó, dễ flaky. Chỉ nên chọn nếu tự tin xử lý JSON mảng + muốn khoe case bulk. | ★★★ |
| FR-17 coupon CRUD | `POST/DELETE /api/admin/coupons...` `{code, type, discount_value, ...}` | Bearer admin | Partition ★★★★★ (type percent/fixed, value âm/lớn, ngày hết hạn, min_order), Security ★★★★ | Param nhiều nhất nhì Pool C → dễ đủ 35 case validation. Nhược: ít state, phụ thuộc ngày tháng (dễ flaky). | ★★★★ |
| FR-18 order admin | `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status` `{status}` | Bearer admin | Partition ★★★★, State ★★★★★ (full ma trận 5 trạng thái — state hay nhất đề), Security ★★★★★ (user gọi admin?), Schema ★★★★ | **Ứng viên số 1 Pool C.** State machine đầy đủ nhất, cộng phân quyền admin/user. Setup cần 1 order pending (nhờ Pool B tạo). | ★★★★★ |
| FR-19 user admin | `GET /api/admin/users`, `DELETE /api/admin/users/:id` | Bearer admin | Partition ★★★ (id tồn tại/không), Security ★★★★★ (xóa chính mình? xóa admin khác? user thường xóa?), Schema ★★★ | Security hay (xóa user) nhưng partition/state ít, khó đủ 35 case hay nếu đứng một mình. Hợp làm phụ hoặc cho người thích test phân quyền thuần. | ★★★ |

**Phạm vi Pool C:** FR-14 category CRUD. FR-17 là phương án dự phòng. FR-13 (không endpoint), FR-12/FR-19 không nên đứng riêng.

### 4.4. Phạm vi 3 API (mỗi Pool một cái)

| Pool | FR | Endpoint | Vai trò trong bài |
| --- | --- | --- | --- |
| A | FR-01 register | `POST /api/register` | Validation 3 field + security trùng mail/SQLi; setup đơn giản, không cần token |
| B | FR-10 cancel (user) | `PUT /api/orders/:id/cancel` | Cover state đơn hàng (pending/confirmed/shipping/delivered/canceled) + IDOR hủy đơn người khác |
| C | FR-14 category CRUD | `GET/POST/PUT/DELETE /api/categories...` | CRUD 4 verbs, partition tên/id + phân quyền user/admin |

---

## 5. Công việc thực tế diễn ra như sau (từng bước ngồi làm)

### Bước 1 — Dựng môi trường + xác định 3 API (30–45 phút)

1. Chạy backend, `curl http://localhost:3000/api/products` thấy JSON là sống.
2. Đọc spec của 3 API đã chọn, thử tay mỗi API 1 request đúng + 1 request sai trong Postman cho quen (chưa cần script).
3. Hỏi group chống trùng, tạo thư mục `homework/hw06/ncuong/` theo checklist.
4. Chuẩn bị tài khoản: 1 user tự register + admin seed sẵn (`admin@eshop.com`).

### Bước 2 — Dẫn AI sinh test case, mỗi API ≥ 35 case (2 giờ)

Hỏi **4 đợt/API**, đúng thứ tự technique:

1. Partitions: "liệt kê mọi param, chia valid/invalid/boundary/missing, sinh 10–12 case".
2. State: "vẽ state liên quan (lockout / pending→.../cancel), sinh 6–8 case kèm precondition setup".
3. Security: "map SEC-01–SEC-07 vào API này, sinh case SQLi/IDOR/token/leo quyền kèm payload".
4. Schema: "so response với spec, sinh case assert field/kiểu/status".

Lưu nguyên văn output — thiếu là mất điểm audit.

### Bước 3 — Audit VALID/INVALID/INCOMPLETE (1.5 giờ)

Mỗi case một dòng Excel: ID, nhóm, input, AI expected, verdict, lý do + cách verify (curl/Postman ngày nào), bản sửa. Lỗi AI hay mắc: nhầm status (401/403/404), thiếu precondition setup, case schema chung chung không assert field cụ thể, tin spec chuẩn trong khi SUT làm khác.

### Bước 4 — Tự viết thêm ≥ 5 case/API (1 giờ)

Đánh vào chỗ AI dở: case cần setup 2–3 bước (khóa rồi mở, tạo order rồi chuyển nhiều nấc), case tư duy kẻ tấn công (IDOR, leo quyền, tiền âm, nhảy cóc trạng thái), case biên (rỗng, 255 ký tự, 0, âm, hoa/thường). Mỗi case ghi "vì sao AI miss" (prompt thiếu ngữ cảnh / model tin spec / API cần setup phức tạp).

### Bước 5 — Chạy thật Postman + Newman (2.5 giờ)

1 collection 3 folder + 1 folder setup (register/login lấy token, checkout tạo order để có cái hủy). Pre-request script cấp collection gắn `X-Student-Id: 23120223` + `console.log` → chụp console. Tests assert status + field quan trọng. Dùng CSV chạy Runner cho API nhiều input (register, category). Chạy Newman local, xuất HTML. Dùng thêm variables/environments/monitor/mock để có cái liệt kê.

### Bước 6 — Log bug + CI (2 giờ)

Bug reproduce được → GitHub Issue (tiêu đề, môi trường, bước tái hiện, expected/actual, screenshot). Viết Actions chạy Newman; 2 commits: xanh (pass) + đỏ (sửa 1 assertion cho fail cố ý rồi revert). Lưu link + screenshot + report ngắn.

### Bước 7 — Máy đẻ test case (1 giờ)

Vẽ tay sơ đồ: Spec → Parser → 4 chiến lược (Partition/State/Security/Schema) → Generator (collection + CSV) → Validator. Viết pseudocode ~30 dòng. Đóng thành Skill + video demo 2–3 phút cho 1 API.

### Bước 8 — Đóng gói (1 giờ)

Main report theo outline checklist, audit (từng prompt), critique 200–300 từ đủ 3 câu, README + summary số liệu, xuất PDF, git log, zip đúng tên.

---

## 6. Sản phẩm cuối cùng (mở zip ra thấy gì)

| File | TA kiểm tra gì |
| --- | --- |
| `collection.json` (3 folder) | Mở bằng Postman thấy ≥105 request, có pre-request header |
| `environment.local.json` | baseUrl localhost, có tokens/orderId |
| CSV data files | Runner chạy được với data |
| `newman-report.html` | Pass/fail, URL localhost |
| Excel 3 file + summary | Đếm case, đọc verdict + lý do + bản sửa |
| `header-console.png` | Có dòng X-Student-Id không |
| 2 link CI (xanh + đỏ) | Click vào thấy Actions thật không |
| Issues + screenshot | Reproduce được không |
| `diagram.png` + pseudocode | Có phải tự vẽ/thiết kế không |
| `main-report.md/.pdf`, `ai-audit.md/.pdf`, `ai-critique.md/.pdf` (200–300 từ) | Đủ nội dung + đủ từ không |
| `README.md` (tự chấm + summary số) | Số APIs/generated/added/executed/passed/failed/bugs |
| `git-commit-log.txt` | Có commit từng bước không |

---

## 7. Cách chấm điểm → dồn sức vào đâu

- **90/100** nằm ở 3 pipeline API (mỗi API 30). Làm chắc từng API, đừng làm dở cả ba.
- Audit + extend (verdict + lý do + bản sửa + case security/state tự viết) quan trọng hơn số lượng thô. 35 case có lý do thắng 50 case copy-paste.
- Bằng chứng thật (Newman localhost, header screenshot, CI xanh/đỏ, Issue screenshot) là điều kiện cần — thiếu/bịa là 0.
- 10 điểm skill: diagram tự vẽ + pseudocode hợp lý đã có điểm khá, thêm video là chắc.
- Thứ tự ưu tiên khi thiếu giờ: **chạy được → đủ case → đủ bằng chứng → mới viết đẹp**.

---

## 8. Hai giờ đầu làm đúng thứ tự này

1. Chạy backend + thử tay 1 request đúng/sai cho mỗi API đã chọn (30 phút).
2. Xác nhận 3 API trong group (10 phút).
3. Tạo collection rỗng có pre-request header, chạy 1 request, mở console thấy `X-Student-Id` (20 phút).
4. Prompt AI đợt 1 (partition) cho API đầu tiên, lưu output (30 phút).
5. Chỉ khi 4 bước trên xong mới nhân ra 3 API và các đợt tiếp theo.

> Bước 3 là điểm kiểm tra bắt buộc — nhiều trường hợp sinh 100 case rồi mới phát hiện header chưa gắn hoặc token không lưu, phải chạy lại từ đầu.

---

## 9. Tóm lại (30 giây)

1. Ba API thực hiện: register / cancel (user) / category-CRUD.
2. Dắt AI sinh ≥35/API theo 4 nhóm: partition, state, security, schema.
3. Chấm từng case, tự thêm ≥5 case khó.
4. Chạy Postman/Newman (header MSSV), log bug ra Issues, cho vào CI (1 xanh + 1 đỏ).
5. Vẽ máy đẻ test + pseudocode.
6. Viết báo cáo + audit + critique 200–300 từ, đóng zip đúng tên.
