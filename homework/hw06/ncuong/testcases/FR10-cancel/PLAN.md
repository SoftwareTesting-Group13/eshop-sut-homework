# FR-10 — Pool B Setup

> **API:** `PUT /api/orders/:id/cancel` — hủy đơn hàng (user).
> **Spec:** [`api_specification.md` mục 4.6](../../../../../api_specification.md) — "Chuyển trạng thái đơn hàng sang `canceled`. Chỉ được thực hiện khi đơn hàng **chưa giao**."
> **SUT:** `http://localhost:3000`. **Ngày setup:** 08/12/2026.

---

## 1. Dữ liệu cần chuẩn bị (đã seed)

| Biến | Ý nghĩa | Lấy từ |
|---|---|---|
| `userToken` (A) | Chủ sở hữu đơn | login `hw06_fr10_a@eshop.test` |
| `userTokenB` (B) | User khác — test IDOR | login `hw06_fr10_b@eshop.test` |
| `adminToken` | Chuyển trạng thái đơn | login `admin@eshop.com` |
| `orderPending` | Đơn `pending`, thuộc A | checkout, không đổi trạng thái |
| `orderConfirmed` | Đơn `confirmed` | admin: pending → confirmed |
| `orderShipping` | Đơn `shipping` | admin: → confirmed → shipping |
| `orderDelivered` | Đơn `delivered` | admin: → shipping → delivered |
| `orderCanceled` | Đơn `canceled` | admin: → confirmed → canceled |
| `orderOtherUser` | Đơn thuộc B | checkout bằng token B |

Sinh lại toàn bộ: `node homework/hw06/ncuong/scripts/seed-fr10-orders.mjs` → ghi `testcases/FR10-cancel/_seed.json`.

### Cách tạo từng trạng thái (đã kiểm chứng)

```text
pending    : POST /api/checkout (mặc định)
confirmed  : PUT /api/admin/orders/:id/status {"status":"confirmed"}
shipping   : -> confirmed -> {"status":"shipping"}
delivered  : -> shipping  -> {"status":"delivered"}
canceled   : -> confirmed -> {"status":"canceled"}
```

Admin chỉ cho các bước: `pending→confirmed|canceled`, `confirmed→shipping|canceled`, `shipping→delivered`, và một nhánh lạ `canceled→delivered`.

---

## 2. Hành vi SUT đã xác nhận (08/12/2026)

| Probe | Kết quả | Ghi chú cho audit |
|---|---|---|
| `PUT /api/orders/:id/cancel` không token | `401 {"error":"Unauthorized"}` | đúng |
| Token sai (`abc.def.ghi`) | `403 {"error":"Forbidden"}` | đúng (401 vs 403 tùy chuẩn, SUT chọn 403) |
| B hủy đơn của A | `404 {"error":"Order not found"}` | không lộ đơn tồn tại — tốt |
| `id=abc`, `id=0` | `404 {"error":"Order not found"}` | không crash |
| Hủy đơn `delivered` | `400 {"error":"Cannot cancel this order."}` | đúng spec |
| Hủy đơn `canceled` lần 2 | `400` cùng message | idempotent-ish, không 409 |
| **Hủy đơn `shipping`** | **`200`** | **nghi vấn**: comment trong code nói chỉ `pending/confirmed`; spec nói "chưa giao" nên tranh cãi → đưa vào audit |
| Body thừa (`{"status":"delivered"}`) | `200`, body bị bỏ qua | mass-assignment không tác dụng |
| `GET /api/orders/:id` **không token** | `200` kèm `user_id`, `shipping_address` | lỗ IDOR lân cận (không thuộc cancel nhưng cùng resource) |

Thông báo lỗi dùng chung `Order not found` cho cả "không tồn tại" và "không phải của mình" → không leak sự tồn tại (điểm tốt).

---

## 3. Phân bổ case mục tiêu (≥35)

| Phase | Nội dung | Mục tiêu | File |
|---|---|---:|---|
| P1 | Partition: `id` (path), `Authorization` (header), body không bắt buộc | 12 | `P1-partition.csv` |
| P2 | State: 5 trạng thái + hủy 2 lần + hủy rồi đổi trạng thái | 10 | `P2-state.csv` |
| P3 | Security: thiếu/sai token, IDOR, SQLi path, leo quyền, leak qua `GET /api/orders/:id` | 10 | `P3-security.csv` |
| P4 | Schema: 200/400/401/403/404, `{message}` vs `{error}`, Content-Type | 8 | `P4-schema.csv` |
| **Tổng** | | **40** | |

---

## 4. Prompt 4 phase (điền sẵn cho FR-10)

**P1 — Partitions**

```text
Bạn là chuyên gia API testing (ISTQB). Đây là spec của API PUT /api/orders/:id/cancel (EShop, base http://localhost:3000):
"Hủy đơn hàng. Endpoint: PUT /api/orders/:id/cancel. Mô tả: Chuyển trạng thái đơn hàng sang canceled. Chỉ được thực hiện khi đơn hàng chưa giao."
Header bắt buộc: Authorization: Bearer <token>. Không có body.
1. Liệt kê mọi parameter (path id, header Authorization), kiểu, bắt buộc/không, ràng buộc.
2. Chia partition: valid / invalid / boundary / missing / wrong-type cho từng parameter.
3. Sinh 12 test case: TC-ID | Partition | Precondition | Input | Expected status + body.
Chỉ làm partition, chưa làm state/security/schema. Ghi rõ expected là "theo chuẩn thông thường".
```

**P2 — State**

```text
Tiếp tục API PUT /api/orders/:id/cancel. Đây là vòng đời đơn hàng của EShop (dán nguyên văn):
pending → confirmed → shipping → delivered; pending/confirmed → canceled. Admin đổi trạng thái qua PUT /api/admin/orders/:id/status.
Vẽ chuyển đổi trạng thái, rồi sinh 10 case: một nửa hợp lệ, một nửa bất hợp lệ.
Mỗi case ghi precondition setup cụ thể (VD: "tạo order mới → admin set confirmed rồi mới cancel").
Bao gồm: hủy khi pending / confirmed / shipping / delivered / canceled, hủy 2 lần liên tiếp, hủy rồi admin đổi trạng thái.
Nêu rõ case nào spec không nói (mơ hồ) để audit sau.
```

**P3 — Security**

```text
Map SEC-01–SEC-07 vào API PUT /api/orders/:id/cancel:
SQL injection qua path id / thiếu token / token sai / token hết hạn / IDOR hủy đơn người khác /
user thường gọi API admin / lộ dữ liệu nhạy cảm.
Mỗi case: payload cụ thể + expected status (401/403/404/400) + vì sao nguy hiểm.
Thêm case kiểm tra gián tiếp: GET /api/orders/:id không token có đọc được đơn người khác không.
Sinh 10 case.
```

**P4 — Schema**

```text
So response của PUT /api/orders/:id/cancel với chuẩn:
- 200: {"message":"..."} — đúng 1 field string, Content-Type application/json.
- 400/401/403/404: {"error":"..."} — JSON nhất quán, không HTML/stack.
Sinh 8 case assert cụ thể: status, Content-Type, key bắt buộc, kiểu dữ liệu, field thừa, phân biệt body 400 vs 401 vs 403 vs 404.
Ghi expected là "theo chuẩn thông thường".
```

---

## 5. Hướng extend (≥5 case, sau audit)

- Hủy đơn `shipping` — spec mơ hồ, code cho phép: đây là case tranh chấp chính.
- Hủy 2 request **song song** cùng order (race): cả 2 trả 200 hay 1 cái 400?
- Hủy order rồi `GET /api/orders/:id` kiểm tra trạng thái thật đã `canceled`.
- Hủy đơn của user đã bị admin xóa (`DELETE /api/admin/users/:id`) → đơn mồ côi xử lý sao.
- `id` dạng số thực `"1.0"`, `"01"`, `"1 "`, `"+1"`, `1e3` — SQLite ép kiểu thầm lặng.
- Hủy đơn `delivered` rồi admin đổi ngược về `canceled` (nhánh `canceled→delivered` trong code).

---

## 6. Việc cần làm trước khi generate

- [x] Seed đủ 5 trạng thái + order của user B (`scripts/seed-fr10-orders.mjs`).
- [x] Ghi lại hành vi thật của 10 probe (bảng mục 2).
- [x] Tạo `postman/cancel-data.csv` cho Runner (orderId + trạng thái mong đợi).
- [x] Chạy P1 → P2 → P3 → P4: 12 + 10 + 10 + 8 = **40 case** (P1-partition.csv → P4-schema.csv).
- [x] Audit 40 case → **36 VALID / 3 INVALID / 1 INCOMPLETE** (`AUDIT.csv` + `AUDIT.md`).
- [x] Extend 5 case → `EXTENDED.csv` + `EXTENDED.md` (B14–B16).
