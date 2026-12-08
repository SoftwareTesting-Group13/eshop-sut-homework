# FR-14 Category — Báo cáo chung

> **Sinh viên:** Dương Nhật Cường — 23120223  
> **API:** `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` (Pool C, FR-14)  
> **Spec:** mục 3.4 (im lặng về token, trùng tên, 404, FK)  
> **SUT:** `http://localhost:3000` · **Ngày:** 08/12/2026  
> **Tổng:** 52 case AI (21+11+10+10) + 5 case tự bổ sung = **57 case** · Chạy thật qua `scripts/audit-fr14.mjs`, `extend-fr14.mjs`.

## 1. Coverage 4 phases

| Phase | Kỹ thuật | Case | File |
|---|---|---:|---|
| P1 | Partition/boundary: method/path (thiếu `:id`), `name` (ASCII, tiếng Việt, rỗng, thiếu, null, số, mảng, space, 255/256), `id` (không tồn tại, chữ, 0), thiếu token | 21 | `P1-partition.csv` |
| P2 | State trên máy `NotExisted → Existed → Deleted` + trùng tên + FK product + rename giữ liên kết | 11 | `P2-state.csv` |
| P3 | Security: thiếu/sai/giả/fake token, user thường ghi, SQLi, mass assignment, XSS literal, shape GET | 10 | `P3-security.csv` |
| P4 | Schema: GET array/`[]`, POST `{message,id}`, PUT/DELETE `{message}`, lỗi `{error}` + JSON, 200/401/404 | 10 | `P4-schema.csv` |
| Extend | Race trùng tên, coercion tiền tố 0, token user bị xóa, orphan read-back, sai method | 5 | `EXTENDED.csv` |

## 2. State machine

Category không có cột `status`; "trạng thái" = sự tồn tại của bản ghi + giá trị `name`.

```mermaid
stateDiagram-v2
    [*] --> NotExisted
    NotExisted --> Existed: POST /api/categories [200]
    Existed --> Existed: PUT /api/categories/:id (đổi tên) [200]
    Existed --> Deleted: DELETE /api/categories/:id [200]
    Deleted --> Existed: POST cùng tên (id mới) [200]
    Deleted --> Deleted: DELETE lần 2 [404]
    Deleted --> Deleted: PUT sau khi xóa [404]
    Existed --> Existed: POST trùng tên [409 kỳ vọng]
    Existed --> Existed: PUT rename trùng tên [409 kỳ vọng]
    Existed --> Existed: DELETE khi product tham chiếu [409 kỳ vọng]
    NotExisted --> NotExisted: PUT/DELETE id không tồn tại [404]
```

`?/kỳ vọng` = spec 3.4 không định nghĩa, đánh dấu để audit. Verify mọi chuyển đổi bằng `GET /api/categories` (spec **không có** `GET /:id`), riêng case FK (P2-08) verify thêm bằng `GET /api/products`. Ánh xạ: P2-01 tạo mới · P2-02 rename · P2-03 xóa · P2-04 xóa lần 2 · P2-05 PUT sau xóa · P2-06 POST trùng · P2-07 rename trùng · P2-08 xóa khi có product · P2-09 rename 2 lần · P2-10 tái tạo tên cũ · P2-11 rename giữ liên kết product.

## 3. Review chi tiết

**P1 — lỗ hổng AI đã fix trước audit:** thiếu case method/path sai (thêm P1-21); PUT không có partition body `name` (thêm P1-14); `name` thiếu null/array (thêm P1-06/08); thiếu tiếng Việt có dấu (thêm P1-03 `"Đồ gia dụng"`); `id` thiếu biên 0 (thêm P1-17); bỏ case `GET ?search=` không thuộc parameter spec. Giữ nguyên có lý do: không lặp "thiếu token" cho PUT/DELETE (chung `authenticateToken`); token sai để P3; trùng tên/SQLi để P2/P3; 255/256 là giả định (spec không giới hạn).

**P2 — lỗ hổng AI đã fix:** không case nào ghi precondition token (code yêu cầu `authenticateToken` cho mọi ghi) → ghi `(token)` vào Input; thiếu rename-giữ-liên-kết (thêm P2-11); setup tạo product chưa rõ (code `POST /api/products` public) → ghi rõ; verify `GET /:id` không tồn tại → đổi thành GET list; giữ P2-04 dù trùng ý P1-19 vì khác setup (vừa bị xóa vs ngẫu nhiên).

**Đối chiếu spec 3.4:** không ghi yêu cầu token (khác 3.3 "Dành cho Admin") → 401 là giả định; không quy định trùng tên/FK/404 → 409/404 là chuẩn thông thường; body PUT không ghi → dùng `{"name"}` theo ngữ cảnh.

**Nguyên nhân từ code:** POST không validate → rỗng/null vẫn 200; PUT/DELETE không check `this.changes` → id lạ vẫn 200; không UNIQUE → trùng 200; không FK → xóa khi có product vẫn 200.

Ghi chú ngoài phạm vi (không tính vào bug FR-14): `POST /api/products` thiếu auth, `GET /products?search=` nối chuỗi SQL, `GET /api/products/:id` trả `200 {}` + đổi price thành string khi id chẵn.

## 4. Kết quả audit (52 case: 25 VALID / 26 INVALID / 1 INCOMPLETE)

Chi tiết: `AUDIT.md` + `AUDIT.csv` (nguồn `_actual.json`). P1: 7/14/0 · P2: 6/5/0 · P3: 8/2/0 · P4: 4/5/1.

| ID | Mức | Bug | Nguồn |
|---|---|---|---|
| B17 | High | POST không validate `name`: rỗng/thiếu/null/số/mảng/space đều 200, đẻ dòng `name=null` làm bẩn GET | Audit |
| B18 | High | PUT/DELETE không check tồn tại: id lạ/chữ/`0`/xóa 2 lần đều 200 | Audit |
| B19 | Medium | Tên không UNIQUE: trùng tên vẫn 200 | Audit |
| B20 | Medium | Không FK `products.category_id`: xóa category đang dùng vẫn 200, product mồ côi | Audit |
| B21 | Low | Sai route thiếu id trả 404 HTML, không JSON | Audit |
| B22 | Medium | Race 2 POST trùng tên đều 200 (cùng gốc B19) | Extend |
| B23 | Low | Path id tiền tố 0 (`'06'`→`6`), không validate số nguyên | Extend |
| B24 | Medium | JWT không revoke: user bị xóa vẫn POST được | Extend |

Điểm tốt: 401/403 nhất quán; SQLi thành literal (parameterized tốt); mass assignment `id/role` vô tác dụng; tiếng Việt đúng; shape success `{message,id}`/`{message}` đúng. Mơ hồ (không log bug): user thường POST được (spec im lặng, code chỉ check token); P1-11 (256 ký tự → 200) là AI đoán sai — spec/DB không giới hạn nên sửa expected thành 200. 1 INCOMPLETE: P4-02 (GET rỗng cần DB trống, seed đang bị product tham chiếu — cần DB test riêng + snapshot/restore).

## 5. Extend (5 case: 0 PASS / 5 BUG)

| TC | Kỹ thuật | Actual | Kết luận |
|---|---|---|---|
| E1 | Race 2 POST trùng tên | 200/200, `count=2` | BUG B22 |
| E2 | PUT id `'06'` | 200, tên bị đổi thật | BUG B23 |
| E3 | Token user bị xóa | 200 tạo được | BUG B24 |
| E4 | Xóa cat rồi GET lại product | product mồ côi thật | BUG khẳng định B20 |
| E5 | POST `/categories/:id` sai method | 404 HTML | BUG mở rộng B21 |

Vì sao AI miss: chỉ test tuần tự; chỉ thử id chữ/`0`; chỉ thử token thiếu/sai; chỉ check status xóa; chỉ test đúng method.

## 6. Kết luận

FR-14 hỏng ở 3 trụ cột: validate đầu vào (B17), existence-check (B18), ràng buộc dữ liệu (B19/B20) — khiến 26/52 case INVALID, nặng nhất trong 3 FR. Tổng 57 case vượt mốc ≥35. File: `P1-partition.csv`, `P2-state.csv`, `P3-security.csv`, `P4-schema.csv`, `AUDIT.md/csv`, `EXTENDED.md/csv`, `_actual.json`, `_extended-actual.json`.
