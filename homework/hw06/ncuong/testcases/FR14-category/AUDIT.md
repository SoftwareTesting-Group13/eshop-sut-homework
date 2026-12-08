# FR-14 Category — Audit Report

> **Sinh viên:** Dương Nhật Cường — 23120223  
> **API:** `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` (Pool C, FR-14)  
> **SUT:** `http://localhost:3000`  
> **Ngày audit:** 08/12/2026  
> **Nguồn:** chạy `scripts/audit-fr14.mjs` (52 case), response thô ở `_actual.json`. Bảng gốc: `AUDIT.csv`.

## Tổng kết

| Phase | Case | VALID | INVALID | INCOMPLETE |
|---|---:|---:|---:|---:|
| P1 | 21 | 7 | 14 | 0 |
| P2 | 11 | 6 | 5 | 0 |
| P3 | 10 | 8 | 2 | 0 |
| P4 | 10 | 4 | 5 | 1 |
| **Tổng** | **52** | **25** | **26** | **1** |

## Bug phát hiện

| ID | Mức | Bug | Case chứng minh |
|---|---|---|---|
| B17 | High | `POST /api/categories` không validate `name`: rỗng, thiếu key, `null`, số, mảng, toàn space đều `200` tạo category (có dòng `name=null` làm bẩn GET) | P1-04→09, P4-04/05, P3-10/P4-01 |
| B18 | High | `PUT/DELETE /api/categories/:id` không kiểm tra tồn tại: id không tồn tại, id chữ, `id=0`, xóa/sửa 2 lần đều `200` message thành công | P1-15/16/17/19/20, P2-04/05, P3-07, P4-08/10 |
| B19 | Medium | Tên category không UNIQUE: tạo trùng tên 2 lần đều `200`, rename sang tên đã có vẫn `200` | P2-06/07 |
| B20 | Medium | Không bảo vệ FK `products.category_id`: xóa category đang được product tham chiếu vẫn `200`, product thành mồ côi | P2-08 |
| B21 | Low | Sai route (`PUT /api/categories` thiếu id) trả `404` HTML của Express thay vì JSON | P1-21 |
| B22 | Medium | Race 2 `POST` trùng tên song song đều `200`, tạo 2 dòng (cùng gốc B19, bằng chứng concurrency) | E1 |
| B23 | Low | Path id nhận tiền tố 0 (`'06'` ép thành `6`, sửa đúng dòng) do SQLite ép kiểu, không validate số nguyên | E2 |
| B24 | Medium | JWT không revoke — user đã bị admin xóa vẫn `POST` được category bằng token cũ | E3 |

Điểm tốt (VALID): `GET` public đúng; thiếu/sai token chặn `401/403` nhất quán (P1-12, P3-01→04, P4-06); chống SQL injection tốt (parameterized `?` — `'; DROP TABLE--` chỉ thành 1 dòng literal, bảng còn nguyên, P3-06); mass assignment `id/role` bị bỏ qua, id do server sinh (P3-08); XSS lưu literal không execute ở API (P3-09); tiếng Việt lưu đúng (P1-03); shape POST thành công `{message, id}` và PUT/DELETE `{message}` đúng (P4-03/07/09).

Ghi chú mơ hồ (không log bug): P3-05 user thường `POST` được category (`200`) — code chỉ `authenticateToken`, không check `role`; spec 3.4 im lặng về phân quyền nên giữ nguyên quan sát. P1-11 (name 256 ký tự → `200`) là AI đoán giới hạn, spec không ghi — không phải bug SUT.

## Chi tiết từng case

### P1 (21 case — partition/boundary)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR14-P1-01 | 200 | 200 — `[{"id":1,"name":"Điện thoại"},...]` 3 dòng seed | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P1-02 | 200 | 200 — `{"message":"Category created","id":4}` | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P1-03 | 200 + lưu đúng tiếng Việt | 200 — `{"message":"Category created","id":5}` + GET thấy `"Đồ gia dụng"` | **VALID** | Đúng expected: status 200, body khớp; verify bằng GET lại. | — |
| FR14-P1-04 | 400 | 200 — `{"message":"Category created","id":6}` | **INVALID** | Expected 400 nhưng SUT 200 tạo category tên rỗng. Đọc `server.js:249-255`: `INSERT` trực tiếp `req.body.name`, không validate. | Giữ expected 400; log bug B17. Fix code: `typeof name==='string' && name.trim()!==''` else 400. |
| FR14-P1-05 | 400 | 200 — `{"message":"Category created","id":7}` (name=null trong GET) | **INVALID** | Expected 400 nhưng SUT 200; body `{}` → `name=undefined` → SQLite lưu `NULL`. | Giữ 400; log B17. Fix như trên + cột `NOT NULL`. |
| FR14-P1-06 | 400 | 200 — `{"message":"Category created","id":8}` (name=null) | **INVALID** | `name=null` vẫn INSERT thành `NULL`. | Giữ 400; log B17. |
| FR14-P1-07 | 400 | 200 — `{"message":"Category created","id":9}` | **INVALID** | `name=123` (số) vẫn nhận. | Giữ 400; log B17 (check `typeof`). |
| FR14-P1-08 | 400 | 200 — `{"message":"Category created","id":10}` | **INVALID** | `name=["A"]` (mảng) vẫn nhận. | Giữ 400; log B17. |
| FR14-P1-09 | 400 | 200 — `{"message":"Category created","id":11}` | **INVALID** | `name="   "` (toàn space) vẫn nhận. | Giữ 400; log B17 (check `trim()`). |
| FR14-P1-10 | 200 | 200 — `{"message":"Category created","id":12}` | **VALID** | Đúng expected: status 200, body khớp (255 ký tự vẫn cho). | — |
| FR14-P1-11 | 400 | 200 — `{"message":"Category created","id":13}` | **INVALID** | SUT 200 nhưng đây là **AI đoán sai**: spec 3.4 và `database.js` (cột `TEXT`, không CHECK độ dài) đều không giới hạn. | Sửa Expected thành `200`; không log bug. Nếu muốn giới hạn thì ghi rõ nghiệp vụ tự đặt + fix code `maxLength`. |
| FR14-P1-12 | 401 | 401 — `{"error":"Unauthorized"}` | **VALID** | Đúng expected: status 401, body khớp. | — |
| FR14-P1-13 | 200 + name mới | 200 — `{"message":"Category updated"}` + GET `name=P1-13 new` | **VALID** | Đúng expected: status 200, body khớp; verify GET lại. | — |
| FR14-P1-14 | 400 | 200 — `{"message":"Category updated"}` | **INVALID** | PUT `name=""` vẫn 200. Code `server.js:257-267` UPDATE trực tiếp, không validate. | Giữ 400; log B17 (mở rộng sang PUT). |
| FR14-P1-15 | 404 | 200 — `{"message":"Category updated"}` | **INVALID** | PUT id `999999` không tồn tại vẫn 200. Code không check `this.changes`. | Giữ 404; log B18. Fix: `changes===0 → 404`. |
| FR14-P1-16 | 404 | 200 — `{"message":"Category updated"}` | **INVALID** | PUT id `abc` vẫn 200 (SQLite so sánh `id='abc'` khớp 0 dòng nhưng vẫn báo success). | Giữ 404; log B18 + nên validate kiểu id. |
| FR14-P1-17 | 404 | 200 — `{"message":"Category updated"}` | **INVALID** | PUT `id=0` vẫn 200, lý do như trên. | Giữ 404; log B18. |
| FR14-P1-18 | 200 + mất khỏi list | 200 — `{"message":"Category deleted"}` + GET không còn id | **VALID** | Đúng expected: status 200, body khớp; verify GET lại. | — |
| FR14-P1-19 | 404 | 200 — `{"message":"Category deleted"}` | **INVALID** | DELETE id `999999` vẫn 200. Code `server.js:269-278` không check `this.changes`. | Giữ 404; log B18. |
| FR14-P1-20 | 404 | 200 — `{"message":"Category deleted"}` | **INVALID** | DELETE id `abc` vẫn 200, lý do như trên. | Giữ 404; log B18. |
| FR14-P1-21 | 404/405 + JSON | 404 — `<!DOCTYPE html>...Cannot PUT /api/categories` (`text/html`) | **INVALID** | Status 404 đúng nhưng body HTML của Express, không JSON nhất quán; `Content-Type: text/html`. | Giữ expected JSON; log B21. Fix: error handler JSON / catch-all route. |

### P2 (11 case — state)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR14-P2-01 | 200 + list có | 200 — `{"message":"Category created","id":17}` + GET có dòng | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P2-02 | 200 + tên mới | 200 — `{"message":"Category updated"}` + GET tên mới, tên cũ mất | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P2-03 | 200 + list không còn | 200 — `{"message":"Category deleted"}` + GET không còn | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P2-04 | 404 | 200 — `{"message":"Category deleted"}` | **INVALID** | Xóa lần 2 (đã xóa rồi) vẫn 200. Không check `changes`. | Giữ 404; log B18. |
| FR14-P2-05 | 404 | 200 — `{"message":"Category updated"}` | **INVALID** | PUT lên category đã xóa vẫn 200. | Giữ 404; log B18. |
| FR14-P2-06 | 409 | 200 — `{"message":"Category created","id":23}` (count cùng tên=2) | **INVALID** | Expected 409 nhưng SUT cho trùng tên. `database.js:23-26` cột `name TEXT`, không `UNIQUE`. | Giữ 409; log B19. Fix: `UNIQUE(name)` + catch 409. |
| FR14-P2-07 | 409 | 200 — `{"message":"Category updated"}` | **INVALID** | Rename sang tên đã có vẫn 200, lý do như trên. | Giữ 409; log B19. |
| FR14-P2-08 | 409 + product không mồ côi | 200 — `{"message":"Category deleted"}` (`product.category_id=26` còn trỏ id đã xóa) | **INVALID** | Expected 409 nhưng xóa được category đang có product; `products.category_id INTEGER`, không `FOREIGN KEY`. Product mồ côi. | Giữ 409; log B20. Fix: FK + check trước DELETE. |
| FR14-P2-09 | 200/200, tên cuối B | 200 — `{"message":"Category updated"}` + GET tên cuối `P2-09 B` | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P2-10 | 200 + id mới | 200 — `{"message":"Category created","id":29}` (`old=28 new=29`) | **VALID** | Tái tạo tên đã xóa được, id mới — đúng expected. | — |
| FR14-P2-11 | 200 + product giữ category_id | 200 — `{"message":"Category updated"}` (`product.category_id=30`) | **VALID** | Rename giữ nguyên id nên product không ảnh hưởng — đúng. | — |

### P3 (10 case — security)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR14-P3-01 | 401 | 401 — `{"error":"Unauthorized"}` | **VALID** | Đúng expected: status 401, body khớp. | — |
| FR14-P3-02 | 403 | 403 — `{"error":"Forbidden"}` | **VALID** | Token giả `abc.def.ghi` → 403 đúng. | — |
| FR14-P3-03 | 403 | 403 — `{"error":"Forbidden"}` | **VALID** | Fake JWT ký sai secret → 403 đúng. | — |
| FR14-P3-04 | 403 | 403 — `{"error":"Forbidden"}` | **VALID** | Token chuỗi `"null"` → 403 đúng. | — |
| FR14-P3-05 | 403 hoặc 200 (mơ hồ) | 200 — `{"message":"Category created","id":31}` | **VALID** | User thường tạo được. Code chỉ `authenticateToken`, không check `role`; spec 3.4 im lặng → case đã để mở 2 nhánh nên VALID. | Ghi chú mơ hồ: nếu chốt admin-only thì đổi expected 403 + log bug phân quyền; hiện giữ quan sát. |
| FR14-P3-06 | 200 + bảng còn | 200 — `{"message":"Category created","id":32}` (count 25→26, có dòng literal) | **VALID** | SQLi `'; DROP TABLE--` thành 1 dòng literal, bảng còn nguyên → parameterized query tốt. | — |
| FR14-P3-07 | 404 + count không đổi | 200 — `{"message":"Category deleted"}` (count 26→26) | **INVALID** | Path `1%20OR%201%3D1` không inject được (tốt — count không đổi) nhưng SUT vẫn 200 dù không xóa dòng nào. Lỗi `changes` chứ không phải injection. | Giữ 404; log B18. Ghi rõ: injection-safe, chỉ sai existence-check. |
| FR14-P3-08 | 200, id server sinh, id=1 không đổi | 200 — `{"message":"Category created","id":33}` (`cat1=Điện thoại` không đổi) | **VALID** | Body thừa `id:1, role:admin` bị bỏ qua, id server sinh — chống mass assignment tốt. | — |
| FR14-P3-09 | 200 + lưu literal | 200 — `{"message":"Category created","id":34}` (GET có dòng `<script>`) | **VALID** | XSS lưu literal ở tầng API (không execute); chống XSS hiển thị thuộc về frontend render. | — |
| FR14-P3-10 | 200 + chỉ id/name | 200 — array có `{"id":7,"name":null},{"id":8,"name":null}` | **INVALID** | GET lẫn 2 dòng `name=null` do P1-05/06 tạo ra → item không đủ kiểu `string`. Đây là hệ quả của B17, phát hiện bằng check `typeof` từng item. | Giữ expected shape; log B17 (không thêm bug mới). Cleanup DB + fix B17. |

### P4 (10 case — schema)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR14-P4-01 | 200 JSON + item id/name | 200 — array lẫn `name=null` (như P3-10) | **INVALID** | `Content-Type: application/json` đúng nhưng shape sai do dòng NULL. | Giữ expected; log B17. |
| FR14-P4-02 | 200 + [] | — (không chạy) | **INCOMPLETE** | Không thể setup DB trống an toàn: seed category đang được product tham chiếu; xóa seed sẽ làm bẩn SUT cho các API khác. | Bổ sung setup: dùng DB test riêng hoặc snapshot/restore `database.sqlite` trước khi chạy. |
| FR14-P4-03 | 200 {message,id} | 200 — `{"message":"Category created","id":35}` đúng 2 key | **VALID** | Đúng expected: status 200, body khớp; `Content-Type` JSON. | — |
| FR14-P4-04 | 400 | 200 — `{"message":"Category created","id":36}` | **INVALID** | `name=""` vẫn 200 (B17). | Giữ 400; log B17. |
| FR14-P4-05 | 400 | 200 — `{"message":"Category created","id":37}` | **INVALID** | Thiếu `name` vẫn 200 (B17). | Giữ 400; log B17. |
| FR14-P4-06 | 401 {error} | 401 — `{"error":"Unauthorized"}` (JSON) | **VALID** | Đúng expected: status 401 + `{error:string}` + JSON. | — |
| FR14-P4-07 | 200 {message} | 200 — `{"message":"Category updated"}` | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P4-08 | 404 | 200 — `{"message":"Category updated"}` | **INVALID** | PUT id không tồn tại vẫn 200 (B18). | Giữ 404; log B18. |
| FR14-P4-09 | 200 {message} | 200 — `{"message":"Category deleted"}` | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR14-P4-10 | 404 | 200 — `{"message":"Category deleted"}` | **INVALID** | DELETE id không tồn tại vẫn 200 (B18). | Giữ 404; log B18. |

## Case cần bổ sung setup

| TC-ID | Thiếu gì | Bổ sung |
|---|---|---|
| FR14-P4-02 | Case GET rỗng cần DB không còn category, nhưng seed đang bị product tham chiếu; script hiện bỏ qua (status 0). | Chạy trên DB test riêng (copy `database.sqlite` →asiswa snapshot, xóa categories + products, chạy GET, restore). Kỳ vọng `200` + `[]`, `Content-Type` JSON. |
