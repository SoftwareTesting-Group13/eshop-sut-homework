# FR-14 Category — Extended Test Cases (tự bổ sung)

> Bổ sung 5 case AI bỏ sót: concurrency, type coercion, vòng đời token, FK read-back, routing.  
> Chạy bằng `scripts/extend-fr14.mjs`, response thô ở `_extended-actual.json`. Bảng máy đọc: `EXTENDED.csv`.

## Tổng hợp

| TC-ID | Kỹ thuật | Expected (chuẩn) | Actual | Kết luận |
|---|---|---|---|---|
| FR14-E1 | Race condition (2 POST trùng tên song song) | 1 request 200 + 1 request 409 (chỉ 1 dòng) | 200/200 — 2 dòng cùng tên (`count=2`) | BUG — không UNIQUE nên race tạo trùng (cùng gốc B19) |
| FR14-E2 | Type coercion của path id | 404 vì id không khớp tuyệt đối | 200 — `{"message":"Category updated"}` (tên đã bị đổi) | BUG — `'037'` ép thành `37`, path không validate số nguyên |
| FR14-E3 | Vòng đời token (revoke) | 401/403 — token phải bị vô hiệu | 200 — `{"message":"Category created"}` | BUG — JWT stateless, không revoke; user bị xóa vẫn POST được |
| FR14-E4 | FK orphan read-back | 409 khi xóa, product không mồ côi | 200 — category mất, product còn với `category_id` chết | BUG — bằng chứng đọc lại cho B20 (product mồ côi thật) |
| FR14-E5 | Sai HTTP method/route | 404/405 JSON | 404 — `<!DOCTYPE html>...Cannot POST /api/categories/6` | BUG — mở rộng B21: sai method trả HTML, không JSON |

## Chi tiết + vì sao AI miss

### FR14-E1 — Race condition (2 POST trùng tên song song)

- **Input:** `2 request POST cùng name mới, gửi đồng thời`
- **Expected (chuẩn):** 1 request 200, 1 request 409 (chỉ 1 dòng cùng tên)
- **Actual:** 200/200 — `{"message":"Category created","id":4} | {"message":"Category created","id":5} | count=2`
- **Vì sao AI miss:** AI chỉ tạo trùng tuần tự (P2-06), không nghĩ tới gửi đồng thời.
- **Kết luận:** BUG — cùng gốc B19 (không UNIQUE); race càng chắc chắn tạo trùng. Log **B22**.

### FR14-E2 — Type coercion của path id

- **Input:** `Tạo category id=N, gọi PUT với id = '0' + N (vd 06 thay vì 6)`
- **Expected (chuẩn):** 404 vì id không khớp tuyệt đối
- **Actual:** 200 — `{"message":"Category updated"}` (GET lại tên đã bị đổi thành `E2-hacked`)
- **Vì sao AI miss:** AI chỉ thử id chữ/số thực/`0` (P1-16/17), không thử biến thể số có tiền tố 0.
- **Kết luận:** BUG — SQLite ép `'06'` → `6`, sửa đúng dòng; path id không được validate số nguyên. Log **B23** (cùng họ FR10-B14).

### FR14-E3 — Vòng đời token (revoke)

- **Input:** `Đăng ký user tạm → login lấy token → admin xóa user → dùng token cũ POST category`
- **Expected (chuẩn):** 401/403 — token phải bị vô hiệu
- **Actual:** 200 — `{"message":"Category created","id":7}`
- **Vì sao AI miss:** AI chỉ test token thiếu/sai/hết hạn (P3-01→04), không test token của user đã bị xóa.
- **Kết luận:** BUG — JWT stateless, `authenticateToken` chỉ verify chữ ký, không kiểm tra user còn tồn tại. Log **B24** (cùng họ FR10-B15).

### FR14-E4 — FK orphan read-back

- **Input:** `Tạo category → tạo product với category_id đó → DELETE category → GET lại product`
- **Expected (chuẩn):** 409 khi xóa (đang được tham chiếu), product không mồ côi
- **Actual:** 200 — `{"message":"Category deleted"}`; category đã mất (`catGone=true`) nhưng `GET /api/products/:id` vẫn trả product với `category_id` trỏ id đã xóa (`orphan=true`)
- **Vì sao AI miss:** AI chỉ check status xóa (P2-08), không GET lại product để chứng minh mồ côi thật.
- **Kết luận:** BUG — bằng chứng đọc lại khẳng định **B20** (không FK); không thêm ID mới.

### FR14-E5 — Sai HTTP method/route

- **Input:** `POST /api/categories/:id thay vì PUT`
- **Expected (chuẩn):** 404/405 JSON
- **Actual:** 404 — `<!DOCTYPE html>...Cannot POST /api/categories/6` (`Content-Type: text/html`)
- **Vì sao AI miss:** AI chỉ test đúng method, không test routing sai (P1-21 chỉ thử thiếu id).
- **Kết luận:** BUG — mở rộng **B21**: mọi route sai method đều trả HTML Express, không JSON nhất quán.
