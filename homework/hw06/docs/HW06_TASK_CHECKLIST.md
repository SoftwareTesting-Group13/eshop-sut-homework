# HW06 — API Testing: Kế hoạch triển khai chi tiết (bản đầy đủ)

> Nguồn: [`2026.HW06.API Testing_En.md`](./2026.HW06.API%20Testing_En.md) (đề gốc).
> Giải thích thực dụng + đánh giá từng FR: [`HW06_HIEU_DE.md`](./HW06_HIEU_DE.md).
> Bài **cá nhân**, 10 giờ, nộp Moodle. Tổng **100 điểm**.
> Sinh viên: **Dương Nhật Cường — 23120223**, thư mục làm bài `homework/hw06/ncuong/`, nhánh `ncuong`.
> Phạm vi: FR-01 register + FR-10 cancel (user) + FR-14 category CRUD.
> Base URL: `http://localhost:3000`. Spec: `api_specification.md` ở root repo.
> Mọi lệnh chạy từ root repo trừ khi ghi khác.

---

## Tiến độ

| Phase | Trạng thái | Ghi chú |
| --- | :---: | --- |
| 0. Scaffold + chạy backend + thử tay 3 API | 🔄 | scaffold + backend `:3000` OK · đã chạy 00-setup (register/login/checkout/categories) · cancel chưa thử tay |
| 1. Xác nhận 3 API trong group | ✅ | FR-01 register / FR-10 cancel-user / FR-14 category |
| 2. API Pool A: generate ≥35 (4 đợt prompt) | ✅ | 38 case: partition 15, state 5, security 10, schema 8 → `testcases/FR01-register/` |
| 3. API Pool A: audit + extend +5 | ✅ | 38 case audit (10 VALID / 26 INVALID / 2 INCOMPLETE) + 5 case extend (thêm bug B6–B9) → `AUDIT.*` + `EXTENDED.*` |
| 4. API Pool B: generate → audit → extend | ✅ | 40 case (12/10/10/8) → audit **36 VALID / 3 INVALID / 1 INCOMPLETE** → extend 5 (B14–B16); `testcases/FR10-cancel/` |
| 5. API Pool C: generate → audit → extend | ✅ | 52 case (21/11/10/10) → audit **25 VALID / 26 INVALID / 1 INCOMPLETE** → extend 5 (B22–B24 + khẳng định B20/mở rộng B21); `REPORT.md` chung/FR, đã xóa P1/P2-review rời |
| 6. Postman collection + env + CSV + header script | ✅ | collection 25 reqs (00-setup 5 + PoolA 1 + PoolB 13 + PoolC 6), env hw06-local, 3 CSV, pre-request X-Student-Id — commit 9ac31eb + 03628ba |
| 7. Newman local + HTML report | ⬜ | hostname localhost |
| 8. Bug Issues + screenshot | ⬜ | tối thiểu 3–5 issues |
| 9. CI Actions: 1 xanh + 1 đỏ + report | ⬜ | link + screenshot |
| 10. Skill: diagram tự vẽ + pseudocode + video | ⬜ | G9.5 |
| 11. Report + audit + critique + README + PDF + zip | ⬜ | `23120223_HW06_AI_API_090.zip` |

> Chú thích: ✅ xong · 🔄 đang chạy · ⬜ chưa tới

---

## 0. TL;DR — điều kiện đạt & điểm

| # | Hạng mục | Yêu cầu tối thiểu | Bằng chứng bắt buộc | Điểm |
| ---: | --- | --- | --- | --- |
| 1 | API Pool A full pipeline | generate ≥35 + audit + extend ≥5 + execute + bugs | Excel + collection + Newman + Issues | 30 |
| 2 | API Pool B full pipeline | như trên | như trên | 30 |
| 3 | API Pool C full pipeline | như trên | như trên | 30 |
| 4 | Agent Skill test generator | diagram **tự vẽ** + pseudocode | PNG/Mermaid + md/py (+ video khuyến khích) | 10 |
| — | Postman features | càng nhiều càng tốt + **liệt kê** trong report | workspace, collection, variables, env, pre-request, tests, runner+data, monitor, mock | chung |
| — | CI/CD | pipeline + **1 run pass + 1 run fail** | yml + 2 link + 2 screenshot + report ngắn | chung |
| — | AI Audit | tool / ngày giờ / prompt / output mỗi interaction | `ai-audit.md` + PDF | bắt buộc |
| — | AI Critique | **200–300 từ**, đủ 3 câu hỏi | `ai-critique.md` + PDF | bắt buộc |
| — | Header chống cheat | `X-Student-Id: 23120223` **mọi request** | console screenshot | bắt buộc |
| — | Newman localhost | URL localhost/127.0.0.1 | terminal + HTML | bắt buộc |
| — | Git log | mỗi bước ≥1 commit | `git-commit-log.txt` | bắt buộc |
| — | README | bảng tự chấm + summary số liệu | `README.md` | bắt buộc |

**Rủi ro 0 điểm:** nộp trễ; thiếu 1 file bắt buộc; copy bài kể cả prompt; bịa bằng chứng.

---

## 1. Bối cảnh SUT + thử tay trước khi prompt AI

### 1.1. Chạy SUT (15 phút)

```bash
cp backend/database.sqlite backend/database.hw06.backup.sqlite
cd backend && node server.js
# terminal khác:
curl -s http://localhost:3000/api/products | head -c 300; echo
```

Chỉ cần backend `:3000` cho HW06. Frontend không cần. Tài khoản seed sẵn trong DB: admin + user test — dùng để thử tay ngay, tự register thêm user riêng khi cần test lockout/IDOR.

### 1.2. Thử tay 3 API đã chọn (30 phút, làm trước khi hỏi AI)

Với mỗi API, gọi tay 1 request đúng + 1 request sai trong Postman/curl để hiểu spec:

- FR-01 register: body hợp lệ → 200 có `message` + `id`? email rỗng/thiếu field → mấy? email trùng → mấy?
- FR-10 cancel: token user + order pending → 200? không token → mấy? đơn `delivered`/`canceled` → mấy?
- FR-14 category: `GET` không token → mấy? `POST/PUT/DELETE` thiếu token → mấy? `name` rỗng → mấy?

Ghi lại status + hình dạng JSON quan sát được — đây là "đáp án" để sau này audit AI (AI đoán sai thì lấy cái này ra sửa).

---

## 2. Đánh giá chi tiết toàn bộ FR

> Đánh giá theo **spec + độ phủ 4 nhóm của đề** (partition / state / security / schema). Không dựa vào code.
> Ký hiệu: ★★★★★ nên chọn, ★ nên tránh. Xem bản tóm tắt ở `HW06_HIEU_DE.md` mục 4, dưới đây là bản đầy đủ để tra khi cần đổi API.

### 2.1. Pool A — Authentication, Categories, Products (chọn 1)

**FR-01 register — `POST /api/register` `{name, email, password}` (không auth)**
- Partition: ★★★★★ — 3 field đều giàu biên (tên rỗng/dài, email thiếu @/trùng/dài, pass ngắn/yếu/rỗng).
- State: ★ — gần như không có state.
- Security: ★★★★ — email trùng, SQLi qua các field, pass yếu vẫn qua?
- Schema: ★★★ — `{message, id}` đơn giản.
- Setup: dễ nhất (không cần gì trước). Dễ đủ số lượng nhưng khó khoe state.
- Hợp khi: muốn API dễ, thích test validation thuần. Backup tốt cho login.

**FR-02 login + lockout — `POST /api/login` `{email, password}` → `{token, user}` (không auth)**
- Partition: ★★★★★ — email/pass đủ loại biên.
- State: ★★★★★ — lockout là state machine mini (thường → sai → khóa → mở lại), cộngmy else.
- Security: ★★★★★ — SQLi, brute-force, đoán user tồn tại/không, token.
- Schema: ★★★★ — token + user + phân biệt 401/403.
- Setup: dễ (user có sẵn). Một API phủ cả 4 nhóm.
- **Khuyên chọn cho Pool A.** Nhược duy nhất: nhiều người cũng muốn chọn → dễ trùng, cần hỏi group sớm.

**FR-03 forgot/reset 2 bước — `POST /api/forgot-password` `{email}` + `POST /api/reset-password` `{email, resetToken, newPassword}`**
- Partition: ★★★★ — email, token sai/hết hạn, pass mới yếu.
- State: ★★★★ — 2 bước phụ thuộc (phải gọi bước 1 mới có token cho bước 2).
- Security: ★★★★★ — OTP đoán được? reset không cần login? token dùng lại được?
- Schema: ★★★.
- Setup: phức tạp (chuỗi 2 bước, token dùng 1 lần), dễ flaky nếu làm ẩu.
- Hợp khi: muốn khoe state 2 bước + OTP. Chỉ chọn nếu tự tin xử lý chuỗi phụ thuộc.

**FR-04 profile — `GET /api/users/me`, `PUT /api/users/me` `{name, shipping_address, phone}` (Bearer)**
- Partition: ★★★★ — 3 field địa chỉ/điện thoại/tên.
- State: ★★ — ít state.
- Security: ★★★★★ — không token/sai token, sửa field không cho phép (VD role), xem/sửa của người khác?
- Schema: ★★★★.
- Setup: cần token trước. Đất security tốt, partition ổn.
- Backup tốt cho login. Hợp khi muốn nhấn security phân quyền.

**FR-05 listing/search — `GET /api/products`, `GET /api/products?search=` (không auth)**
- Partition: ★★★★★ — search rỗng/dài/ký tự đặc biệt/unicode/SQLi, không search.
- State: ★ — không state.
- Security: ★★★★ — injection qua search, lộ lỗi?
- Schema: ★★★★ — mảng, rỗng, thứ tự, phân trang (nếu có).
- Setup: dễ nhất, chạy nhanh, data-driven tốt.
- Hợp khi: thích test tìm kiếm + schema mảng. Nhược: thiếu state → phải bù bằng security/schema cho đủ 35 case hay.

**FR-06 product detail — `GET /api/products/:id` (không auth)**
- Partition: ★★★ — id số/chuỗi/âm/0/không tồn tại.
- State: ★ — không state.
- Security: ★★ — ít.
- Schema: ★★★★ — object đầy đủ vs rỗng vs 404.
- Đứng một mình quá đơn giản, khó đủ 35 case hay. **Không nên chọn riêng** — chỉ gộp với FR-05 thành "xem/tìm sản phẩm" nếu nhóm cho phép.

### 2.2. Pool B — Shopping Cart and Checkout (chọn 1)

**FR-07 cart — `GET /api/cart`, `POST /api/cart` `{id, name, price, quantity}` (Bearer)**
- Partition: ★★★★★ — quantity âm/0/lớn/số lẻ, price âm/chuỗi, thiếu field, id không tồn tại.
- State: ★★★ — giỏ rỗng/có hàng, thêm trùng sản phẩm.
- Security: ★★★★ — giá/số lượng do client gửi (sửa giá?), token người khác?
- Schema: ★★★★.
- Setup: cần token. Hay ở gian lận giá/số lượng. Backup tốt cho checkout.

**FR-08 checkout — `POST /api/checkout` `{total_amount, shipping_address}` → `{orderId}` (Bearer)**
- Partition: ★★★★★ — tiền âm/0/chuỗi/null/thiếu/khổng lồ/số lẻ, địa chỉ rỗng/dài/unicode.
- State: ★★★★★ — tạo order `pending`, là cửa ngõ vào state machine FR-10.
- Security: ★★★★ — tiền do client gửi, không token/sai token.
- Schema: ★★★★ — orderId + message.
- Setup: cần token (+ có thể cart trước). Chuỗi setup làm luôn đầu vào cho Pool C.
- **Khuyên chọn cho Pool B.** Cân bằng cả 4 nhóm, liền mạch với Pool C.

**FR-09 coupons — `POST /api/apply-coupon` `{code, total_amount, user_id}`**
- Partition: ★★★★★ — mã sai/hết hạn/rỗng, tiền dưới/ngang/trên mức tối thiểu (biên `>=`), loại percent/fixed.
- State: ★★★ — chưa dùng/đã dùng/hết lượt/hết hạn.
- Security: ★★★ — dùng mã của người khác? mã vô hiệu?
- Schema: ★★★★ — discount/final amount.
- Setup: phụ thuộc seed coupon (mã nào còn hạn?), dễ flaky nếu không kiểm seed trước.
- Chỉ chọn nếu thích test tính toán + biên. Cần liệt kê seed mã nào dùng được trước.

**FR-10 order state (phía user) — `PUT /api/orders/:id/cancel` (Bearer)**
- Partition: ★★★ — id tồn tại/không/chuỗi.
- State: ★★★★★ — hủy khi pending/confirmed/shipping/delivered/canceled (mỗi trạng thái một case).
- Security: ★★★★ — hủy đơn người khác?
- Schema: ★★★.
- Hẹp (chủ yếu quanh cancel). Nên để state "nặng" cho Pool C (admin), Pool B lấy checkout. Không nên lấy cancel làm API chính trừ khi bộ của bạn thiếu state.

**FR-11 order history — `GET /api/orders/my-orders`, `GET /api/orders/:id`**
- Partition: ★★ — ít param.
- State: ★★ — ít.
- Security: ★★★★★ — xem đơn người khác (IDOR) là mỏ vàng.
- Schema: ★★★★ — mảng/đơn, sắp xếp.
- Đứng riêng khó đủ 35 case hay. **Nên làm API phụ** (verify sau checkout: checkout xong GET my-orders thấy đơn mới) thay vì API chính.

### 2.3. Pool C — Web Admin (chọn 1)

**FR-12 access control — thuộc tính của mọi API admin (không endpoint riêng)**
- Không chọn đứng riêng. Thay vào đó **phủ chéo**: mỗi API Pool C đều có 2–3 case "token user thường gọi API admin → 403" + "không token → 401". Ghi rõ trong report là cover FR-12.

**FR-13 dashboard — không endpoint rõ trong spec**
- Không có endpoint để gọi + assert → khó viết 35 case + khó chạy Newman. **Tránh.**

**FR-14 category CRUD — `GET/POST/PUT/DELETE /api/categories...` (Bearer)**
- Partition: ★★★★ — tên rỗng/trùng/dài/đặc biệt, id không tồn tại.
- State: ★★ — CRUD ít state.
- Security: ★★★★ — user thường CRUD được không?
- Schema: ★★★.
- Đủ 4 verbs nên dễ đủ số lượng. Nghiệp vụ đơn giản, hợp người thích CRUD thuần.

**FR-15 product CRUD — `POST/PUT/DELETE /api/products...` `{name, price, description, imageUrl, category_id}`**
- Partition: ★★★★★ — price âm/0/chuỗi/khổng lồ, thiếu tên, category không tồn tại, URL ảnh sai.
- State: ★★ — ít.
- Security: ★★★★★ — auth mập mờ theo spec (cần test không token/user thường có gọi được không).
- Schema: ★★★★.
- Param nhiều + giàu biên + câu hỏi phân quyền → dễ đủ 35 case hay. **Backup số 1 cho Pool C.**

**FR-16 import CSV — `POST /api/admin/import-products` `{products: [...]}` (Bearer admin)**
- Partition: ★★★★★ — mảng rỗng, thiếu tên từng dòng, giá sai từng dòng, hàng loạt.
- State: ★★ — ít.
- Security: ★★★★ — user thường import được không?
- Schema: ★★★★ — inserted/errors.
- Body mảng lồng nhau phức tạp, setup khó, dễ flaky. Chỉ chọn nếu tự tin JSON mảng + muốn khoe bulk.

**FR-17 coupon CRUD — `POST/DELETE /api/admin/coupons...` `{code, type, discount_value, min_order_amount, expired_at, max_uses_per_user}`**
- Partition: ★★★★★ — type percent/fixed, value âm/lớn, ngày quá khứ/tương lai/sai format, min_order âm, mã trùng.
- State: ★★ — ít (mã active/inactive).
- Security: ★★★★ — user thường tạo/xóa được không?
- Schema: ★★★★.
- Nhiều param nhất Pool C → dễ đủ 35 case validation. Nhược: phụ thuộc ngày tháng (dễ flaky nếu hardcode ngày). **Backup số 2 cho Pool C.**

**FR-18 order admin — `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status` `{status}` (Bearer admin)**
- Partition: ★★★★ — orderId tồn tại/không/chuỗi, status hợp/lạ/rỗng/hoa-thường.
- State: ★★★★★ — ma trận 5 trạng thái đầy đủ nhất đề (pending/confirmed/shipping/delivered/canceled).
- Security: ★★★★★ — user thường đổi status được không? đổi đơn người khác?
- Schema: ★★★★ — message/error shape 400/404.
- Setup: cần 1 order pending (nhờ Pool B tạo). **Khuyên chọn cho Pool C.**

**FR-19 user admin — `GET /api/admin/users`, `DELETE /api/admin/users/:id` (Bearer admin)**
- Partition: ★★★ — id tồn tại/không/tự xóa mình/xóa admin khác.
- State: ★★ — ít.
- Security: ★★★★★ — user thường xem/xóa được không?
- Schema: ★★★.
- Security hay nhưng partition/state ít, khó đủ 35 case hay đứng riêng. Chỉ chọn nếu thích phân quyền thuần.

### 2.4. Phạm vi 3 API

| Pool | FR | Endpoint | Vai trò trong bài |
| --- | --- | --- | --- |
| A | FR-01 register | `POST /api/register` | Validation 3 field + security; không cần token |
| B | FR-10 cancel (user) | `PUT /api/orders/:id/cancel` | Cover state đơn hàng + IDOR |
| C | FR-14 category CRUD | `GET/POST/PUT/DELETE /api/categories...` | CRUD 4 verbs + phân quyền |

---

## 3. Cấu trúc thư mục (tạo ngay phase 0)

```text
homework/hw06/ncuong/
├── README.md                        # bảng tự chấm + test summary + link
├── testcases/
│   ├── api-poolA.xlsx               # sheet RawAI + Audit + Extended
│   ├── api-poolB.xlsx
│   ├── api-poolC.xlsx
│   └── summary.xlsx                 # tổng generated/added/executed/passed/failed/bugs
├── postman/
│   ├── collection.json              # 1 collection, 4 folder: 00-setup, PoolA, PoolB, PoolC
│   ├── environment.local.json       # baseUrl=http://localhost:3000 + tokens + ids
│   ├── register-data.csv              # data-driven FR-01 (≥10 dòng)
│   ├── cancel-data.csv                # orderId + trạng thái (nếu cần Runner)
│   └── newman-report.html
├── scripts/
│   ├── seed-hw06.sh                 # register user, login lấy token, tạo dữ liệu mẫu
│   └── run-newman.sh                # 1 lệnh chạy full + xuất html
├── evidence/
│   ├── header-console.png           # Postman console thấy X-Student-Id — BẮT BUỘC
│   ├── newman-console.png           # terminal newman thấy localhost — BẮT BUỘC
│   ├── cicd-pass.png / cicd-fail.png
│   └── issues/                      # screenshot từng Issue
├── skills/
│   └── api-test-generator/
│       ├── SKILL.md
│       ├── pseudocode.md
│       └── diagram.png              # TỰ VẼ (kèm nguồn .mmd/.drawio)
├── reports/
│   ├── main-report.md / .pdf
│   ├── ai-audit.md / .pdf
│   ├── ai-critique.md / .pdf
│   └── cicd-report.md               # hoặc gộp vào main-report
├── openapi/
│   └── eshop.openapi.yaml          # optional; AI-gen thì phải audit
└── git-commit-log.txt
```

```bash
mkdir -p homework/hw06/ncuong/{testcases,postman,scripts,evidence/issues,skills/api-test-generator,reports,openapi}
```

---

## 4. Pipeline cho mỗi API (lặp 3 lần — mỗi API 30 điểm)

### 4.1. Generate — 4 prompt chuẩn (thay tên endpoint vào chỗ [...])

> Dẫn từng bước, không gộp. Lưu nguyên văn prompt + output + ngày giờ vào `ai-audit.md`.

**Trạng thái FR-01:** đã chạy đủ 4 đợt — 15 partition + 5 state + 10 security + 8 schema = **38 case**, lưu `testcases/FR01-register/P1-partition.csv` → `P4-schema.csv`. Prompt/output: `reports/ai-audit.md` AI-HW06-014..021.

**Trạng thái FR-10 (Pool B):** đã chạy đủ 4 đợt — 12 partition + 10 state + 10 security + 8 schema = **40 case** (`P1-partition.csv` → `P4-schema.csv`), audit 36 VALID / 3 INVALID / 1 INCOMPLETE + extend 5 (B14–B16), `REPORT.md` chung. Setup: `testcases/FR10-cancel/PLAN.md`, `scripts/seed-fr10-orders.mjs`, `postman/cancel-data.csv`.

**Trạng thái FR-14 (Pool C):** đã chạy đủ 4 đợt — 21 partition + 11 state + 10 security + 10 schema = **52 case**, audit 25 VALID / 26 INVALID / 1 INCOMPLETE + extend 5 (B22–B24), `REPORT.md` chung (đã gộp/xóa P1-review, P2-review, P2-state-diagram).

**P1 — Partitions (mục tiêu 10–12 case):**

```text
Bạn là chuyên gia API testing (ISTQB). Đây là spec của [TÊN API + METHOD + PATH + BODY SPEC dán nguyên văn từ api_specification.md]:
1. Liệt kê mọi parameter (body/header/path/query), kiểu, bắt buộc/không, ràng buộc theo spec.
2. Với mỗi parameter, chia partition: valid / invalid / boundary / missing / wrong-type.
3. Sinh bảng 12 test case: ID | Partition | Precondition | Input | Expected (status + body dạng gì).
Chỉ làm partition ở bước này, chưa làm state/security/schema.
```

**P2 — State (mục tiêu 6–8 case):**

```text
Tiếp tục API trên. Đây là yêu cầu trạng thái liên quan [FR-10 pending→confirmed→shipping→delivered + cancel / hoặc lockout nếu là login — dán nguyên văn]:
Vẽ chuyển đổi trạng thái, rồi sinh 8 case: một nửa hợp lệ + một nửa bất hợp lệ.
Mỗi case ghi precondition setup cụ thể (VD: "tạo order mới để có pending rồi mới chuyển").
Bao gồm luật hủy/cancel.
```

**P3 — Security SEC-01–SEC-07 (mục tiêu 8–12 case):**

```text
Map SEC-01–SEC-07 trong spec vào API này. Với mỗi SEC áp dụng được, sinh 2 case:
SQL injection / IDOR xem-sửa dữ liệu người khác / thiếu token / token sai / leo quyền
(user gọi API admin) / lộ dữ liệu nhạy cảm. Mỗi case ghi payload cụ thể + expected
đúng (401/403/400) + vì sao payload đó nguy hiểm.
```

**P4 — Schema (mục tiêu 5–9 case):**

```text
So response của API với spec. Sinh case assert: từng field có/không, kiểu dữ liệu,
field thừa/thiếu, phân biệt body của 200 vs 401 vs 403 vs 404.
Mỗi case ghi assert cụ thể (VD: "có field token là string dài > 10").
```

Xong 4 đợt → gộp + khử trùng → ≥35 case/API. Nếu thiếu thì hỏi tiếp "bổ sung thêm 5 case biên cho param X".

### 4.2. Audit — verdict từng case (mẫu Excel)

Cột: `TC-ID | Nhóm | Precondition | Input | AI Expected | Verdict | Lý do + cách verify | Bản sửa`.

- **VALID:** giữ nguyên (ghi "đã chạy tay ngày X ra đúng như AI nói").
- **INVALID:** AI đoán sai status/body so với hành vi thật → sửa expected, ghi "verify bằng Postman/curl ngày X: thực tế trả ...".
- **INCOMPLETE:** thiếu precondition/setup → bổ sung bước setup (VD: "cần login lấy token trước", "cần tạo order pending trước").
- Lỗi AI hay mắc để soi: nhầm 401/403/404; thiếu setup nhiều bước; case schema chung chung không assert field cụ thể; mặc định tin spec chuẩn.

### 4.3. Extend — ≥5 case tự viết/API (tập trung security + state)

Hướng nghĩ (không cần code, chỉ cần tư duy kẻ tấn công + biên):

- Pool A (FR-01 register): email trùng/đã tồn tại, email SQLi/biên dài 255 ký tự, password rỗng/yếu/khoảng trắng, name rỗng/dài, thiếu field, sai kiểu.
- Pool B (FR-10 cancel): hủy khi pending/confirmed/shipping/delivered/canceled (mỗi trạng thái 1 case); hủy đơn người khác (IDOR); không token/sai token; orderId không tồn tại/chuỗi; hủy 2 lần liên tiếp.
- Pool C (FR-14 category CRUD): không token / token user thường; name rỗng/trùng/dài/ký tự đặc biệt; id không tồn tại/chuỗi; POST/PUT/DELETE với body thiếu/sai kiểu.

Mỗi case thêm ghi **"vì sao AI miss"**: prompt thiếu ngữ cảnh / model mặc định tin spec / API cần setup nhiều bước nên AI lười sinh.

### 4.4. Execute — Postman + Newman (làm 1 lần cho cả 3 API)

Cấu trúc collection:

```text
EShop-HW06-23120223 (FR-01/10/14)
├── 00-setup (register 2 user + login user/admin lưu token; checkout 1 order pending để FR-10 có cái hủy; GET categories lấy id mẫu)
├── PoolA-FR01-register (38 case, dùng CSV register-data.csv)
├── PoolB-cancel (login → checkout tạo order → PUT cancel → verify; mỗi trạng thái 1 case)
└── PoolC-category (GET/POST/PUT/DELETE; dùng {{categoryId}} chuyền tay)
```

3 script bắt buộc:

```js
// 1. Collection Pre-request Script — BẮT BUỘC
pm.request.headers.add({key: 'X-Student-Id', value: '23120223'});
console.log('X-Student-Id: 23120223 | ' + pm.request.method + ' ' + pm.request.url);
```

```js
// 2. Setup login Tests — lưu token (đặt ở request login)
var j = pm.response.json();
pm.test('login 200 + token', function () {
  pm.response.to.have.status(200);
  pm.expect(j.token).to.be.a('string').with.length.above(10);
});
pm.environment.set('userToken', j.token); // admin thì set adminToken
```

```js
// 3. Tests mẫu mỗi request (sửa status/field cho khớp API)
pm.test('status + shape', function () {
  pm.response.to.have.status(200);
  pm.expect(pm.response.json()).to.be.an('object');
});
```

Environment + CSV:

```json
// environment.local.json
{ "name": "hw06-local", "values": [
  {"key": "baseUrl", "value": "http://localhost:3000"},
  {"key": "userToken", "value": ""},
  {"key": "adminToken", "value": ""},
  {"key": "orderId", "value": ""},
  {"key": "categoryId", "value": ""}
]}
```

```csv
// register-data.csv (FR-01) — ≥10 dòng
caseId,name,email,password,expectedStatus
R-001,HW06 User,hw06_01@eshop.test,Test1234!,200
R-002,,hw06_02@eshop.test,Test1234!,400
R-003,HW06 User,,Test1234!,400
R-004,HW06 User,hw06_01@eshop.test,Test1234!,409
R-005,HW06 User,not-an-email,Test1234!,400
R-006,HW06 User,hw06_06@eshop.test,,400
```

Chạy Newman:

```bash
npm i -g newman newman-reporter-htmlextra
newman run homework/hw06/ncuong/postman/collection.json \
 -e homework/hw06/ncuong/postman/environment.local.json \
 -d homework/hw06/ncuong/postman/register-data.csv \
 -r cli,htmlextra --reporter-htmlextra-export homework/hw06/ncuong/postman/newman-report.html
```

- [x] `header-console.png` — đã có `evidence/header-console.png` (Console thấy `X-Student-Id: 23120223`).
- [ ] `newman-console.png` — chưa chạy Newman.
- [x] Postman features đã dùng: workspace, collection/folders, variables `{{baseUrl}}`, environments, pre-request, tests + `pm.environment.set`.
- [ ] Postman features còn lại: Runner + data file, mock server, monitor.

### 4.5. Report bugs — từ reproduce đến Issue

Mẫu Issue:

```text
Title: [HW06][PoolB] Checkout ... (ghi API + hiện tượng)
Env: <hostname>, backend commit <hash>, http://localhost:3000
Steps (copy-paste được): 1. ... 2. ...
Actual: ... (kèm screenshot response)
Expected (theo spec FR-...): ...
Severity: High/Medium/Low.
```

- [ ] Tối thiểu 3–5 Issues. Mỗi Issue 1 screenshot. Dán link vào report + README. Ghi rõ bug nào AI miss.

---

## 5. CI/CD — pipeline + 2 runs

`.github/workflows/api-tests.yml` (ở repo bài làm):

```yaml
name: hw06-api-tests
on: [push]
jobs:
  newman:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm --prefix backend install --no-audit --no-fund
      - run: node backend/server.js & sleep 6; curl -sf http://localhost:3000/api/products > /dev/null
      - run: npm i -g newman newman-reporter-htmlextra
      - run: |
          newman run homework/hw06/ncuong/postman/collection.json \
            -e homework/hw06/ncuong/postman/environment.local.json -r cli --bail
```

1. Commit xanh `ci(hw06): green — all pass` → Actions ✅ → lưu link + `cicd-pass.png`.
2. Commit đỏ: sửa cố ý 1 assertion (200→201) → Actions ❌ 1 fail → lưu link + `cicd-fail.png` → revert ngay.
3. Viết `cicd-report.md` ~1 trang: pipeline mấy step, trigger gì, 2 runs khác nhau ở commit/dòng nào + link.

---

## 6. Agent Skill — máy đẻ test case (G9.5)

Diagram tự vẽ (Excalidraw/draw.io, xuất PNG + giữ nguồn):

```mermaid
flowchart TD
    S[API spec md] --> P[Spec Parser: endpoint, params, FR, SEC]
    P --> D[Partition Strategist]
    P --> T[State Strategist]
    P --> C[Security Strategist]
    P --> V[Schema Strategist]
    D & T & C & V --> G[Postman Generator: collection + CSV + asserts]
    G --> R[Dry-run Validator: chạy thử + gán verdict]
    R --> O[collection.json + xlsx + audit log]
```

Ghi dưới diagram 3 quyết định thiết kế (VD: tách 4 strategist để prompt ngắn; validator chạy thử trước khi chốt số liệu; header MSSV gắn ở tầng generator). Pseudocode ~30 dòng (`pseudocode.md`): parse spec → sinh 4 nhóm → dedupe → render Postman (gắn header) → dry-run → label. Đóng thành `SKILL.md` (khi nào dùng, input, các bước, output, bước nào human review). Video demo 2–3 phút cho 1 API (unlisted YouTube).

---

## 7. AI Audit & Critique (làm song song từ đầu)

Audit (`ai-audit.md`), mỗi interaction:

```md
### AI-HW06-001 — 2026-12-06 10:30 ICT — <tool>
**Prompt (nguyên văn):** ...
**Output (tóm tắt + path raw):** ...
**Dùng cho:** Pool A partition
**Human review:** giữ 8/12, sửa 4 vì ...
```

Mở đầu: "I use AI tools for the following tasks: ...". Ghi cả prompt sửa lỗi (bằng chứng review).

Critique (`ai-critique.md`, 200–300 từ, đếm từ!): (1) AI sai/thiếu ở đâu + dẫn chứng từ bài này, (2) vì sao miss, (3) bài học cộng tác. Xuất md + pdf.

---

## 8. Chống gian lận — tự kiểm 5 phút trước khi nộp

- [ ] Console search `X-Student-Id` thấy hàng loạt dòng — đã chụp.
- [ ] Terminal + HTML đều hiện `localhost:3000`.
- [ ] Diagram thể hiện thiết kế riêng (không phải ảnh tạo sẵn).
- [ ] Mọi số trong report truy vết được về file/Issue/link.
- [ ] Không copy prompt bạn khác.

---

## 9. Git log — 12 mốc gợi ý

| # | Message | Nội dung |
| ---: | --- | --- |
| 1 | `chore(hw06): scaffold + backup DB + thử tay` | thư mục, backup, thử tay |
| 2 | `feat(hw06): PoolA AI generate 35+` | raw P1–P4 |
| 3 | `docs(hw06): PoolA audit + extend` | Excel + 5 case |
| 4 | `feat(hw06): PoolB generate + audit + extend` | như trên |
| 5 | `feat(hw06): PoolC generate + audit + extend` | như trên |
| 6 | `feat(hw06): postman collection + env + CSV + header` | collection + env + CSV + ảnh |
| 7 | `test(hw06): newman local + html` | html + console |
| 8 | `docs(hw06): bug issues` | link Issues |
| 9 | `ci(hw06): actions + green run` | yml + link pass |
| 10 | `ci(hw06): red run demo` | 1 fail + link + revert |
| 11 | `feat(hw06): api-test-generator skill + diagram` | SKILL + png + pseudocode + video |
| 12 | `docs(hw06): report + audit + critique + readme + zip` | md + pdf + log |

```bash
git log --pretty=format:'%h %ad %s' --date=iso -- homework/hw06 > homework/hw06/ncuong/git-commit-log.txt
```

---

## 10. Outline main report (viết cuối)

```text
1. SV + môi trường (MSSV, hostname, backend commit, cách chạy)
2. Ba API + mapping Pool/FR + lý do chọn (dẫn mục 2 file này)
3. Pool A: 4 prompt tóm tắt → bảng audit → 5 case extend + vì sao miss → Newman → bugs + Issues
4. Pool B: như trên
5. Pool C: như trên (+ FR-12 phủ chéo phân quyền)
6. Postman features đã dùng (list + ảnh Runner/Monitor/Mock)
7. CI/CD: yml + link xanh/đỏ + screenshot
8. Bugs tổng hợp (bảng severity + link)
9. Skill: diagram + pseudocode + video + quyết định thiết kế
10. Kết luận & bài học
Appendix A: AI Audit (link)  B: Critique nguyên văn  C: Git log  D: Evidence ảnh
```

Xuất PDF (pandoc / VS Code PDF), mở kiểm tra hình + bảng.

---

## 11. Checklist nộp + phân bổ 10 giờ

Nộp trong `23120223_HW06_AI_API_090.zip`: README (tự chấm 30+30+30+10 + summary APIs/generated/added/executed/passed/failed/bugs); main md+pdf; collection + env + html + list features; cicd report + 2 links + 2 ảnh; Excel + summary; diagram + pseudocode; openapi optional; bug screenshots; audit + critique md+pdf; git log.

| Giờ | Việc | Output |
| --- | --- | --- |
| 0:00–0:30 | Chạy backend, thử tay, xác nhận 3 API, scaffold | backend sống + thư mục |
| 0:30–2:30 | 12 prompt AI (4/API × 3), lưu raw | ≥105 case thô + audit |
| 2:30–4:00 | Audit verdict + sửa + extend 15 case | 3 xlsx |
| 4:00–5:00 | Postman 00-setup + 3 folder + env + CSV + header | collection chạy tay xanh |
| 5:00–6:00 | Newman + HTML + 2 ảnh anti-cheat + features | html + ảnh |
| 6:00–7:00 | 3–5 Issues + CI xanh/đỏ | links + ảnh |
| 7:00–8:00 | Skill diagram + pseudocode + video | png + md + video |
| 8:00–9:00 | Main report + README | md xong |
| 9:00–10:00 | Audit/critique + đếm từ + PDF + log + zip + self-check | zip nộp |

> Thiếu giờ: cắt openapi optional trước, video còn 2 phút, mock/monitor tối thiểu. **Không cắt**: header ảnh, Newman localhost, CI 2 runs, audit/critique, git log.
