# FR-10 Cancel — Báo cáo chung

> **Sinh viên:** Dương Nhật Cường — 23120223  
> **API:** `PUT /api/orders/:id/cancel` (Pool B, FR-10)  
> **Spec:** mục 4.6 — "Chuyển trạng thái sang `canceled`. Chỉ khi đơn **chưa giao**."  
> **SUT:** `http://localhost:3000` · **Ngày:** 08/12/2026  
> **Tổng:** 40 case AI (P1–P4) + 5 case tự bổ sung = **45 case** · Chạy thật qua `scripts/seed-fr10-orders.mjs`, `audit-fr10.mjs`, `extend-fr10.mjs`.

## 1. Setup dữ liệu (từ `PLAN.md`)

Seed 5 trạng thái + đơn của user B: `pending` (checkout mặc định), `confirmed`/`shipping`/`delivered`/`canceled` (qua `PUT /api/admin/orders/:id/status`), `orderOtherUser` (checkout bằng token B). Biến dùng chung: `userToken` (A), `userTokenB` (B), `adminToken`. Probe xác nhận trước generate: 401/403 đúng, `404 Order not found` dùng chung cho "không tồn tại + đơn người khác" (không leak), body thừa bị bỏ qua, `GET /api/orders/:id` không token đọc được đơn người khác (nghi IDOR → đưa vào P3).

## 2. Coverage 4 phases

| Phase | Kỹ thuật | Case | File |
|---|---|---:|---|
| P1 | Partition: path `id` (tồn tại/không/chữ/`0`/âm), header `Authorization` (thiếu/sai), body thừa | 12 | `P1-partition.csv` |
| P2 | State: hủy ở pending/confirmed/shipping/delivered/canceled, hủy 2 lần, hủy rồi admin đổi trạng thái | 10 | `P2-state.csv` |
| P3 | Security: thiếu/sai/hết hạn token, IDOR hủy + đọc đơn người khác, SQLi path, leo quyền admin, mass assignment | 10 | `P3-security.csv` |
| P4 | Schema: 200/400/401/403/404 + `{message}` vs `{error}` + Content-Type | 8 | `P4-schema.csv` |
| Extend | Race song song, coercion `037`, token user bị xóa, hồi sinh qua admin, sai method | 5 | `EXTENDED.csv` |

## 3. Review chi tiết

**Điểm AI làm tốt:** partition đủ trục path/header/body; state phủ 5 trạng thái + hủy lặp; P3 dám kiểm tra gián tiếp `GET /:id` (bắt được B11); P4 phân biệt body theo status.

**Lỗ hổng AI và cách xử lý:**

| # | Lỗ hổng | Xử lý |
|---|---|---|
| G1 | P3-08 enumerate id 1..5 trong khi đơn thật của A là id ≥28 → request vô nghĩa | Chấm INCOMPLETE, sửa: lấy đúng order id của A rồi dùng token B gọi |
| G2 | P2-03 (shipping) và P2-10 (canceled→delivered) là vùng tranh chấp spec/code | Giữ case, ghi rõ tranh chấp để audit chốt (B10/B12) |
| G3 | Chỉ hủy 2 lần tuần tự, không song song | Bù E1 |
| G4 | Chỉ thử id chữ/số, không thử `037`/số tiền tố 0 | Bù E2 |
| G5 | Chỉ thử token thiếu/sai, không thử token của user đã bị xóa | Bù E3 |
| G6 | Chỉ xét state trong endpoint cancel, không đối chiếu endpoint admin | Bù E4 |
| G7 | Chỉ test đúng method PUT | Bù E5 |

**Mơ hồ đã đánh dấu:** "chưa giao" có gồm `shipping`? (spec literal thì gồm, comment code thì không); hủy lần 2 nên 400 hay 409; `401 vs 403` cho token sai (SUT chọn 403 — chấp nhận).

## 4. Kết quả audit (40 case: 36 VALID / 3 INVALID / 1 INCOMPLETE)

Chi tiết: `AUDIT.md` + `AUDIT.csv` (nguồn `_actual.json`).

| ID | Mức | Bug | Nguồn |
|---|---|---|---|
| B10 | High | Hủy được đơn `shipping` (200) dù comment code ghi chỉ pending/confirmed | Audit |
| B11 | High | `GET /api/orders/:id` không cần token → lộ `user_id`, `total_amount`, `shipping_address` (IDOR đọc) | Audit |
| B12 | Medium | Admin cho `canceled → delivered` (đơn đã hủy vẫn giao được) | Audit |
| B13 | Low | Hủy lần 2 trả `400` message chung thay vì `409`/thông báo rõ trạng thái | Audit |
| B14 | Low | Path id `'037'` ép thành `37` (SQLite affinity), không validate số nguyên (E2) | Extend |
| B15 | Medium | JWT không revoke: user bị xóa vẫn hủy đơn bằng token cũ (E3) | Extend |
| B16 | Low | Sai method trả 404 HTML thay vì JSON (E5) | Extend |

Điểm tốt: phân quyền 401/403 đúng; 404 dùng chung không leak tồn tại; mass assignment `user_id` vô tác dụng; hủy 2 lần tuần tự chặn đúng; race song song chỉ 1 thành công (E1 PASS); hồi sinh `canceled→confirmed` bị chặn (E4 PASS).

1 INCOMPLETE: P3-08 (enumerate sai id) — đã ghi cách sửa.

## 5. Extend (5 case: 2 PASS / 3 BUG)

| TC | Kỹ thuật | Actual | Kết luận |
|---|---|---|---|
| E1 | Race 2 cancel song song | 200/400 | PASS — serialize đúng |
| E2 | Id `'037'` | 200 hủy đúng đơn | BUG B14 |
| E3 | Token user bị xóa | 200 vẫn hủy được | BUG B15 |
| E4 | Admin `canceled→confirmed` | 400 chặn | PASS |
| E5 | POST thay vì PUT | 404 HTML | BUG B16 |

## 6. Kết luận

FR-10 đúng phần lõi (phân quyền, chống leak tồn tại, chặn hủy muộn) nhưng lủng ở biên: `shipping` tranh chấp (B10), IDOR đọc (B11), state machine admin (B12), JWT revoke (B15). Tổng 45 case vượt mốc ≥35. File: `PLAN.md`, `P1-partition.csv` → `P4-schema.csv`, `AUDIT.md/csv`, `EXTENDED.md/csv`, `_seed.json`, `_actual.json`, `_extended-actual.json`.
