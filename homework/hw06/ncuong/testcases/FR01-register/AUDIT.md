# FR-01 Register — Audit Report

> **Sinh viên:** Dương Nhật Cường — 23120223  
> **API:** `POST /api/register` (Pool A, FR-01)  
> **SUT:** `http://localhost:3000`  
> **Ngày audit:** 08/12/2026  
> **Nguồn:** chạy `scripts/audit-fr01.mjs`, response thô ở `_actual.json`. Bảng gốc: `AUDIT.csv`.

## Tổng kết

| Phase | Case | VALID | INVALID | INCOMPLETE |
|---|---:|---:|---:|---:|
| P1-partition | 15 | 2 | 13 | 0 |
| P2-state | 5 | 1 | 3 | 1 |
| P3-security | 10 | 4 | 6 | 0 |
| P4-schema | 8 | 3 | 4 | 1 |
| **Tổng** | **38** | **10** | **26** | **2** |

## Bug phát hiện

| ID | Mức | Bug | Case chứng minh |
|---|---|---|---|
| B1 | High | Register không validate name/email/password: rỗng, toàn space, sai format, thiếu key, dài 256 đều tạo user | P1-02→07, P1-12/13, P4-05, P4-08 |
| B2 | High | Email không UNIQUE: đăng ký trùng tạo nhiều account; đăng ký bằng email người khác vẫn được → nguy cơ chiếm email | P2-02/03/04, P3-06/08, P4-06 |
| B3 | High | Không có password policy: rỗng, `"1"`, toàn space đều nhận | P1-09/10/11, P4-08 |
| B4 | Medium | Nhận sai kiểu dữ liệu: `email=[]`, `email={...}`, `name=123`, name chứa null byte `\u0000` | P1-14/15, P3-07/09/10 |
| B5 | Low | JSON malformed → 400 nhưng body HTML (`<!DOCTYPE html>`), không phải JSON | P4-07 |

Điểm tốt (VALID): mass assignment `role`/`is_admin` bị bỏ qua (P3-04/05); SQLi/XSS được lưu literal, không thực thi (P3-02/03 — query tham số hoá nên không phải lỗ hổng SQLi); schema response thành công đúng (P4-01/02/03).

## Chi tiết từng case

### P1-partition (15 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR01-P1-01 | 200 | 200, id=4 | **VALID** | Chạy audit-fr01.mjs 08/12/2026: đúng expected. | — |
| FR01-P1-02 | 400 | 200, id=5, tạo user | **INVALID** | SUT không validate name rỗng. Verify: POST body name="" → 200. | Expected đúng của SUT = 200; theo chuẩn phải 400 → bug B1 (thiếu validate). |
| FR01-P1-03 | 400 | 200, id=6, tạo user | **INVALID** | Name chỉ khoảng trắng vẫn được nhận, không trim/validate. | Expected SUT = 200; bug B1. |
| FR01-P1-04 | 400 | 200, id=7, tạo user | **INVALID** | Không giới hạn độ dài name (256 ký tự vẫn nhận). | Expected SUT = 200; bug B1. |
| FR01-P1-05 | 400 | 200, id=8 | **INVALID** | Email 'plainaddress' được insert nguyên văn, không check định dạng. | Expected SUT = 200; bug B1. |
| FR01-P1-06 | 400 | 200, id=9 | **INVALID** | Email 'a@' vẫn nhận. | Expected SUT = 200; bug B1. |
| FR01-P1-07 | 400 | 200, id=10 | **INVALID** | Email có khoảng trắng vẫn nhận. | Expected SUT = 200; bug B1. |
| FR01-P1-08 | 200 | 200, id=11 | **VALID** | Email 255 ký tự hợp lệ được nhận, đúng expected. | — |
| FR01-P1-09 | 400 | 200, id=12 | **INVALID** | Password rỗng vẫn tạo user. | Expected SUT = 200; bug B3 (không có password policy). |
| FR01-P1-10 | 400 | 200, id=13 | **INVALID** | Password '1' (1 ký tự) vẫn nhận. | Expected SUT = 200; bug B3. |
| FR01-P1-11 | 400 | 200, id=14 | **INVALID** | Password khoảng trắng vẫn nhận. | Expected SUT = 200; bug B3. |
| FR01-P1-12 | 400 | 200, id=15 | **INVALID** | Thiếu key password → insert NULL, vẫn 200. | Expected SUT = 200; bug B1. |
| FR01-P1-13 | 400 | 200, id=16 | **INVALID** | Thiếu key name → insert NULL, vẫn 200. | Expected SUT = 200; bug B1. |
| FR01-P1-14 | 400 | 200, id=17 | **INVALID** | email=[] (mảng) vẫn được chấp nhận thay vì 400. | Expected SUT = 200; bug B4 (sai kiểu dữ liệu). |
| FR01-P1-15 | 400 | 200, id=18 | **INVALID** | name=123 (số) vẫn được chấp nhận. | Expected SUT = 200; bug B4. |

### P2-state (5 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR01-P2-01 | 200 | 200, id=19 | **VALID** | Đăng ký lần 1 tạo user, đúng expected. | — |
| FR01-P2-02 | 409 | 200, id=20 (user trùng email) | **INVALID** | Đăng ký lần 2 cùng email tạo thêm user thay vì 409. | Expected SUT = 200 (tạo trùng) → bug B2 (email không UNIQUE). |
| FR01-P2-03 | 409 | 200, id=21 (user thứ 3 cùng email) | **INVALID** | Đổi name/password vẫn tạo user mới cùng email, không chặn. | Expected SUT = 200; bug B2 (nguy cơ chiếm email). |
| FR01-P2-04 | Step 1: 200, Step 2: 409 (gửi lặp 2 lần) | Step 1: 200 (id=22), Step 2: 200 (id=23) | **INVALID** | Chuỗi 2 requests y hệt trên cùng email: cả 2 đều tạo user thay vì chặn trùng ở lần 2. | Expected SUT lần 2 = 200 → bug B2 (email không UNIQUE). |
| FR01-P2-05 | 200 | 200, id=25 sau khi DELETE id=24 = 200 | **INCOMPLETE** | Hành vi đúng (email được giải phóng sau xoá) nhưng case thiếu precondition thao tác admin. | Bổ sung: login admin lấy token → register lấy id → DELETE /api/admin/users/{id} → register lại. |

### P3-security (10 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR01-P3-01 | 400 | 200, id=26 | **INVALID** | Chuỗi "' OR '1'='1" được nhận làm email. Query tham số hoá nên không chèn được SQL, nhưng thiếu validate định dạng. | Expected SUT = 200; bug B1 (không phải SQLi thành công). |
| FR01-P3-02 | 200 | 200, id=27; GET /api/products = 200 | **VALID** | Name lưu nguyên văn, không thực thi SQL; bảng users còn nguyên. | — |
| FR01-P3-03 | 200 | 200, id=28 | **VALID** | Name lưu literal, không thực thi script. | — |
| FR01-P3-04 | 200 + role vẫn user | 200, id=29; login lại role=user | **VALID** | Field role ngoài spec bị bỏ qua đúng. | — |
| FR01-P3-05 | 200 | 200, id=30 | **VALID** | Field is_admin bị bỏ qua, không cấp quyền. | — |
| FR01-P3-06 | 409 | 200, id=31 | **INVALID** | Đăng ký bằng email của user khác tạo user mới → có thể chiếm email. | Expected SUT = 200; bug B2. |
| FR01-P3-07 | 400 | 200, id=32 | **INVALID** | email dạng object vẫn tạo user; không lỗi nên không lộ SQL, nhưng nhận sai kiểu. | Expected SUT = 200; bug B4. |
| FR01-P3-08 | 409 | 200, id=33 | **INVALID** | Input trùng P3-06; response không phân biệt/không chặn email tồn tại, còn trả id mới. | Expected SUT = 200; bug B2 + case trùng ý (nên đổi sang so sánh body). |
| FR01-P3-09 | 400 | 200, id=34 | **INVALID** | Name chứa null byte (\u0000) vẫn được nhận. | Expected SUT = 200; bug B4. |
| FR01-P3-10 | 400 | 200, id=35 | **INVALID** | email dạng object {$ne:null} vẫn tạo user. | Expected SUT = 200; bug B4. |

### P4-schema (8 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR01-P4-01 | 200 + application/json | 200; Content-Type application/json; charset=utf-8 | **VALID** | Đúng status + header JSON. | — |
| FR01-P4-02 | {message:string, id:number} | {message, id} đúng 2 key | **VALID** | Không thừa field, kiểu đúng. | — |
| FR01-P4-03 | message = "User registered successfully" | Khớp đúng chuỗi | **VALID** | Message đúng spec. | — |
| FR01-P4-04 | id number > 0, tồn tại thật | 200, id=39; GET /api/admin/users có id=39 | **INCOMPLETE** | Hành vi đúng nhưng case thiếu precondition token admin để đối chiếu. | Bổ sung: login admin lấy token trước khi GET /api/admin/users. |
| FR01-P4-05 | 400 + {error:string} | 200, id=40 | **INVALID** | Name rỗng vẫn tạo user; không có nhánh lỗi validate. | Expected SUT = 200; bug B1 (không có error schema). |
| FR01-P4-06 | 409 + {error:string} | 200, id=41 | **INVALID** | Email trùng vẫn tạo user, không trả 409. | Expected SUT = 200; bug B2. |
| FR01-P4-07 | 400 + JSON {error} | 400 nhưng body HTML (<!DOCTYPE html> SyntaxError) | **INVALID** | Status đúng 400 nhưng body là HTML, Content-Type text/html → sai schema. | Expected SUT: 400 + text/html; bug B5 (body-parser trả HTML). |
| FR01-P4-08 | 400 / 400 cùng shape | 200 / 200 | **INVALID** | Cả 2 request lỗi (name rỗng, password rỗng) đều tạo user. | Expected SUT = 200/200; bug B1 + B3. |

## Case INCOMPLETE cần bổ sung setup

| TC-ID | Thiếu gì | Bổ sung |
|---|---|---|
| FR01-P2-05 | Hành vi đúng (email được giải phóng sau xoá) nhưng case thiếu precondition thao tác admin. | Bổ sung: login admin lấy token → register lấy id → DELETE /api/admin/users/{id} → register lại. |
| FR01-P4-04 | Hành vi đúng nhưng case thiếu precondition token admin để đối chiếu. | Bổ sung: login admin lấy token trước khi GET /api/admin/users. |
