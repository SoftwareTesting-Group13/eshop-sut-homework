# FR-01 Register — Báo cáo chung

> **Sinh viên:** Dương Nhật Cường — 23120223  
> **API:** `POST /api/register` (Pool A, FR-01)  
> **SUT:** `http://localhost:3000` · **Ngày:** 08/12/2026  
> **Tổng:** 38 case AI (P1–P4) + 5 case tự bổ sung = **43 case** · Chạy thật 100% qua `scripts/audit-fr01.mjs` / `extend-fr01.mjs`.

## 1. Coverage 4 phases

| Phase | Kỹ thuật | Case | File |
|---|---|---:|---|
| P1 | Partition/boundary: `name`, `email`, `password` (rỗng, space, sai format, thiếu key, sai kiểu, biên 255) | 15 | `P1-partition.csv` |
| P2 | State: email chưa/mới tồn tại, đăng ký lặp, xóa rồi đăng ký lại | 5 | `P2-state.csv` |
| P3 | Security: SQLi, XSS, mass assignment `role`, trùng email người khác | 10 | `P3-security.csv` |
| P4 | Schema: status + Content-Type + shape `{message,id}` / `{error}` | 8 | `P4-schema.csv` |
| Extend | Case-insensitivity, race, chuỗi register→login, prototype pollution, whitespace | 5 | `EXTENDED.csv` |

Ma trận partition chính: `name` (hợp lệ/rỗng/space/thiếu/số/null-byte), `email` (hợp lệ/sai format/thiếu/mảng/object/dài 255), `password` (hợp lệ/rỗng/1 ký tự/space/thiếu). State: `chưa tồn tại → tồn tại → trùng → xóa → tái tạo`.

## 2. Review chi tiết

**Điểm AI làm tốt:** đủ 3 field × partition cơ bản; có SQLi/XSS/mass assignment ở P3; có schema ở P4; expected ghi "theo chuẩn thông thường" để audit phân biệt AI-sai vs SUT-sai.

**Lỗ hổng AI và cách xử lý:**

| # | Lỗ hổng | Xử lý |
|---|---|---|
| G1 | P2 chỉ so trùng chuỗi tuyệt đối, không nghĩ email phải case-insensitive | Bù E1 (hoa/thường) |
| G2 | Chỉ test tuần tự, không concurrency | Bù E2 (2 request song song) |
| G3 | Test từng API biệt lập, không nối chuỗi tác động | Bù E3 (register password rỗng → login) |
| G4 | Chỉ thử field lạ thường (`role`), quên key đặc biệt JS | Bù E4 (`__proto__`) |
| G5 | Thử space *bên trong* email mà quên space *bao quanh* | Bù E5 |
| G6 | P2-05 thiếu precondition thao tác admin (phải xóa user qua `DELETE /api/admin/users/:id` cần token admin) | Chấm INCOMPLETE, ghi bổ sung |
| G7 | P4-04 thiếu precondition token admin để đối chiếu `GET /api/admin/users` | Chấm INCOMPLETE, ghi bổ sung |

**Giả định/mơ hồ đã đánh dấu trước audit:** email phải đúng format và UNIQUE, password phải có policy tối thiểu, `400/409` cho trùng — spec không ghi số, dùng chuẩn thông thường; nếu SUT khác thì đó là bug chứ không sửa expected.

**Nguyên nhân từ code:** `server.js` INSERT trực tiếp `req.body` không validate → P1 rỗng/sai kiểu vẫn 200; bảng `users` không UNIQUE email → P2 trùng vẫn 200; `authenticateToken` không liên quan (register public).

## 3. Kết quả audit (38 case: 10 VALID / 26 INVALID / 2 INCOMPLETE)

Chi tiết từng case: `AUDIT.md` + `AUDIT.csv` (nguồn `_actual.json`).

| ID | Mức | Bug | Nguồn |
|---|---|---|---|
| B1 | High | Không validate name/email/password: rỗng, toàn space, sai format, thiếu key, dài 256 đều tạo user | Audit |
| B2 | High | Email không UNIQUE: trùng tạo nhiều account, nguy cơ chiếm email | Audit |
| B3 | High | Không có password policy: rỗng, `"1"`, toàn space đều nhận | Audit |
| B4 | Medium | Nhận sai kiểu: `email=[]`, `email={...}`, `name=123`, null byte | Audit |
| B5 | Low | JSON malformed → 400 nhưng body HTML, không JSON | Audit |
| B6 | High | So trùng phân biệt hoa/thường → account trùng (E1) | Extend |
| B7 | High | Race: 2 request song song cùng email đều tạo user (E2) | Extend |
| B8 | Critical | Password rỗng đăng nhập được, bypass xác thực (E3) | Extend |
| B9 | Medium | Không trim email → tài khoản 'vô hình' (E5) | Extend |

Điểm tốt: mass assignment `role`/`is_admin` bị bỏ qua; SQLi/XSS lưu literal không thực thi (query tham số hóa); schema success đúng `{message,id}`.

2 INCOMPLETE (không phải bug SUT mà thiếu setup): P2-05 (thiếu bước admin xóa user), P4-04 (thiếu token admin để GET đối chiếu) — đã ghi bổ sung trong `AUDIT.md`.

## 4. Extend (5 case: 1 PASS / 4 BUG)

| TC | Kỹ thuật | Actual | Kết luận |
|---|---|---|---|
| E1 | Email hoa/thường | 200/200 hai user | BUG B6 |
| E2 | Race song song | 200/200 hai user | BUG B7 |
| E3 | Register rỗng → login | login 200 có token | BUG B8 (Critical) |
| E4 | Prototype pollution `__proto__` | role vẫn user | PASS |
| E5 | Email bao quanh space | login phải gõ đúng space | BUG B9 |

Vì sao AI miss: chỉ so chuỗi tuyệt đối; chỉ test tuần tự; chỉ test 1 API; chỉ thử field thường; chỉ thử space bên trong. Chi tiết: `EXTENDED.md`.

## 5. Kết luận

FR-01 là API yếu nhất về validate: mọi giả định chuẩn (required, format, unique, policy, trim, normalize) đều bị vi phạm, kèm 1 lỗi Critical (B8). Tổng 43 case vượt mốc ≥35. File: `P1-partition.csv`, `P2-state.csv`, `P3-security.csv`, `P4-schema.csv`, `AUDIT.md/csv`, `EXTENDED.md/csv`, `_actual.json`, `_extended-actual.json`.
