# Ghi chú Spec 3 API (FR-01, FR-10, FR-14) — đọc từ `api_specification.md` + `backend/server.js`

Mục đích: ghi đúng thực tế code để tránh AI/đi test “đoán bừa”. Base URL: `http://localhost:3000`.

---

## FR-01 — Register (Pool A)
- **Endpoint**: `POST /api/register`
- **Auth**: không.
- **Body (JSON, theo spec)**: `{ "name", "email", "password" }`
- **Thành công (theo spec)**: `200 OK` + `{ "message": "User registered successfully", "id": <number> }`
- **Thực tế code (`server.js` ~20–30)**:
  - Insert vào DB với 3 trường; nếu lỗi DB (VD email trùng UNIQUE, lỗi SQL…) trả `500` + `{ "error": "<message>" }`.
  - Không thấy validate format email/password/name rỗng trong code → nhiều case “đáng lẽ 400” có thể trả `500` hoặc tạo được (cần test thật để ghi nhận).
- **Lưu ý audit**: khi AI viết “expect 400 email sai format” mà SUT trả 500, verdict thường **INVALID** nếu AI không nói rõ giả định — bạn phải ghi cách verify (curl/Postman) và expected “đúng theo SUT thật”.

---

## FR-10 — Cancel order (Pool B, phía user)
- **Endpoint**: `PUT /api/orders/:id/cancel`
- **Auth**: `Authorization: Bearer <token>` (bắt buộc). Thiếu token thường `401` (theo `authenticateToken`), token sai `403`.
- **Path param**: `:id` (order id).
- **Logic code (`server.js` ~297–350, quanh cancel)**:
  - Tìm order theo `id` **và** `user_id = req.user.id`. Không tìm thấy → `404` `{ "error": "Order not found" }` (cả khi order của người khác: cũng 404 vì điều kiện WHERE theo user_id).
  - Nếu `order.status === "delivered"` hoặc `order.status === "canceled"` → `400` `{ "error": "Cannot cancel this order." }` (comment trong code ghi chú logic “đáng lẽ” là chỉ cho hủy khi pending/confirmed — nhưng code thực tế **chặn delivered và canceled**).
  - Các trạng thái khác (theo hành vi code hiện tại): nếu không rơi vào 2 trường hợp trên thì cho `UPDATE status = "canceled"` và trả `200` `{ "message": "Order canceled successfully" }` (có thể xảy ra trường hợp `shipping` → **có thể bị hủy theo code hiện tại** — đây là điểm cần test thật, ghi nhận).
- **Spec (`api_specification.md` mục 4.6)**: “Chuyển trạng thái đơn hàng sang `canceled`. Chỉ được thực hiện khi đơn hàng chưa giao.” — có thể khác code; khi test phải ghi **actual vs spec/code** rõ ràng (bug/report).

---

## FR-14 — Category CRUD (Pool C)
- **Base**: `/api/categories`
- **GET `/api/categories`** (xem code `server.js` ~240–270): không thấy `authenticateToken` trên route này trong đoạn đã đọc → **theo code hiện tại có thể gọi không cần token** (khác chú thích “dành cho Admin” trong spec mục 3.4 — cần verify). Trả `200` + mảng JSON (code `res.json(rows)`).
- **POST `/api/categories`**: `authenticateToken` bắt buộc (`401` nếu thiếu, `403` nếu token sai). Body `{ "name": "..." }` (theo spec mục 3.4). Thành công trả `200` `{ "message": "Category created", "id": this.lastID }`. Lỗi DB (VD trùng tên nếu có ràng buộc — cần test) → `500` `{ "error": "..." }`.
- **PUT `/api/categories/:id`**: `authenticateToken` bắt buộc. Body `{ "name": "..." }`. Thành công `200` `{ "message": "Category updated" }`. Lỗi DB → `500`.
- **DELETE `/api/categories/:id`**: `authenticateToken` bắt buộc. Thành công `200` `{ "message": "Category deleted" }`. Lỗi DB → `500`.

---

## Ghi chú chung cho HW06 (áp dụng khi viết test/Audit)
- Header chống cheat: mọi request trong Postman/Newman phải có `X-Student-Id: 23120223` (collection đã set pre-request).
- Khi AI expected khác code/spec, phải ghi: **source expected** (AI/spec/code), **actual**, **cách verify** (curl/Postman, ngày giờ), rồi quyết định verdict.
- Các lỗi thường gặp do code: register/email trùng có thể `500`; cancel cho phép hủy khi `shipping` (khác “chỉ chưa giao” theo mô tả spec — cần test & report nếu muốn).
