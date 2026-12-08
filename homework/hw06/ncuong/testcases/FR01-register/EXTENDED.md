# FR-01 Register — Extended Test Cases (tự bổ sung)

> Bổ sung 5 case AI bỏ sót, tập trung security + state + chuỗi API.  
> Chạy bằng `scripts/extend-fr01.mjs`, response thô ở `_extended-actual.json`. Bảng máy đọc: `EXTENDED.csv`.

## Tổng hợp

| TC-ID | Kỹ thuật | Expected (chuẩn) | Actual | Kết luận |
|---|---|---|---|---|
| FR01-E1 | Email case-insensitivity | Lần 2 phải bị coi là trùng (409) hoặc normalize lowercase trước khi lưu | 200 / 200 — tạo 2 user khác nhau (id 44, 45) | BUG — trùng email khác hoa/thường vẫn tạo account mới. |
| FR01-E2 | Race condition (TOCTOU) | Chỉ 1 request thành công (200), request còn lại 409 | 200 / 200 — tạo 2 user (id 46, 47) | BUG — check-then-insert không atomic. |
| FR01-E3 | Chuỗi 2 API: register → login | Register phải 400; login phải 401 | Register 200 (id 48) + login 200 có token | BUG nghiêm trọng — tài khoản password rỗng đăng nhập được (bypass xác thực). |
| FR01-E4 | Prototype pollution | 200, field lạ bị bỏ qua, role vẫn user, không ô nhiễm prototype | 200 (id 49); login lại role=user | PASS — không leo quyền, không ô nhiễm. |
| FR01-E5 | Whitespace bao quanh email | Trim khoảng trắng rồi lưu, hoặc từ chối 400 | 200 (id 50); login email đã trim = 401, login kèm space = 200 | BUG — tạo tài khoản 'vô hình', login phải gõ đúng space. |

## Chi tiết + vì sao AI miss

### FR01-E1 — Email case-insensitivity

- **Input:** `{"name":"A","email":"hw06_ext1@eshop.test","password":"Test1234!"} rồi {"email":"HW06_EXT1@ESHOP.TEST", ...}`
- **Expected (chuẩn):** Lần 2 phải bị coi là trùng (409) hoặc normalize lowercase trước khi lưu
- **Actual:** 200 / 200 — tạo 2 user khác nhau (id 44, 45)
- **Vì sao AI miss:** AI chỉ so trùng chuỗi tuyệt đối ở P2, không nghĩ email phải lowercase/normalize.
- **Kết luận:** BUG — trùng email khác hoa/thường vẫn tạo account mới.

### FR01-E2 — Race condition (TOCTOU)

- **Input:** `2 request POST /api/register song song, cùng email hw06_ext2@eshop.test`
- **Expected (chuẩn):** Chỉ 1 request thành công (200), request còn lại 409
- **Actual:** 200 / 200 — tạo 2 user (id 46, 47)
- **Vì sao AI miss:** AI chỉ test tuần tự (P2-04), không nghĩ tới gửi đồng thời; model hay bỏ qua concurrency.
- **Kết luận:** BUG — check-then-insert không atomic.

### FR01-E3 — Chuỗi 2 API: register → login

- **Input:** `Đăng ký password rỗng, sau đó login bằng chính email + password rỗng`
- **Expected (chuẩn):** Register phải 400; login phải 401
- **Actual:** Register 200 (id 48) + login 200 có token
- **Vì sao AI miss:** AI test từng API biệt lập; prompt giới hạn trong 1 endpoint nên không nối chuỗi tác động.
- **Kết luận:** BUG nghiêm trọng — tài khoản password rỗng đăng nhập được (bypass xác thực).

### FR01-E4 — Prototype pollution

- **Input:** `{"name":"A","email":"hw06_ext4@eshop.test","password":"Test1234!","__proto__":{"role":"admin"}}`
- **Expected (chuẩn):** 200, field lạ bị bỏ qua, role vẫn user, không ô nhiễm prototype
- **Actual:** 200 (id 49); login lại role=user
- **Vì sao AI miss:** AI chỉ thử field thường role/is_admin, không nghĩ tới key đặc biệt của JS object.
- **Kết luận:** PASS — không leo quyền, không ô nhiễm.

### FR01-E5 — Whitespace bao quanh email

- **Input:** `{"name":"A","email":" hw06_ext5@eshop.test ","password":"Test1234!"}`
- **Expected (chuẩn):** Trim khoảng trắng rồi lưu, hoặc từ chối 400
- **Actual:** 200 (id 50); login email đã trim = 401, login kèm space = 200
- **Vì sao AI miss:** AI thử space bên trong local part (P1-07) nhưng không thử space bao quanh toàn chuỗi.
- **Kết luận:** BUG — tạo tài khoản 'vô hình', login phải gõ đúng space.

## Bug mới phát hiện từ extend

| ID | Mức | Bug | Case |
|---|---|---|---|
| B6 | High | Email so trùng phân biệt hoa/thường → tạo account trùng | E1 |
| B7 | High | Race condition: 2 request song song cùng email đều tạo user | E2 |
| B8 | Critical | Tài khoản password rỗng đăng nhập được (bypass xác thực) | E3 |
| B9 | Medium | Không trim khoảng trắng email → tài khoản 'vô hình' | E5 |

E4 (prototype pollution) **PASS** — không leo quyền, không ô nhiễm.
