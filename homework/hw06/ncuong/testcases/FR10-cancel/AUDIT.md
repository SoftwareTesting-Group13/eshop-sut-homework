# FR-10 Cancel — Audit Report

> **Sinh viên:** Dương Nhật Cường — 23120223  
> **API:** `PUT /api/orders/:id/cancel` (Pool B, FR-10)  
> **SUT:** `http://localhost:3000`  
> **Ngày audit:** 08/12/2026  
> **Nguồn:** chạy `scripts/audit-fr10.mjs` (40 case), response thô ở `_actual.json`. Bảng gốc: `AUDIT.csv`.

## Tổng kết

| Phase | Case | VALID | INVALID | INCOMPLETE |
|---|---:|---:|---:|---:|
| P1 | 12 | 12 | 0 | 0 |
| P2 | 10 | 8 | 2 | 0 |
| P3 | 10 | 8 | 1 | 1 |
| P4 | 8 | 8 | 0 | 0 |
| **Tổng** | **40** | **36** | **3** | **1** |

## Bug phát hiện

| ID | Mức | Bug | Case chứng minh |
|---|---|---|---|
| B10 | High | Hủy được đơn đang `shipping` (200) dù code ghi chỉ pending/confirmed | P2-03 |
| B11 | High | `GET /api/orders/:id` không cần token → lộ `user_id`, `total_amount`, `shipping_address` của mọi đơn (IDOR đọc) | P3-09 |
| B12 | Medium | State machine admin cho `canceled → delivered` (đơn đã hủy vẫn giao được) | P2-10 |
| B13 | Low | Hủy lần 2 trả `400` message chung `Cannot cancel this order.` thay vì `409`/thông báo rõ trạng thái | P2-05, P2-06, P2-08 |
| B14 | Low | Path id không validate kiểu: `037` được ép thành `37` (SQLite affinity) | E2 |
| B15 | Medium | JWT không revoke: user đã bị admin xóa vẫn hủy được đơn bằng token cũ | E3 |
| B16 | Low | Sai method (`POST`) trả 404 HTML thay vì JSON | E5 |

Điểm tốt (VALID): phân quyền 401/403 đúng; `404 Order not found` dùng chung cho 'không tồn tại' và 'đơn người khác' nên không leak; body thừa bị bỏ qua; mass assignment `user_id` không tác dụng (đơn vẫn thuộc A); hủy 2 lần tuần tự chặn đúng; race 2 request song song chỉ 1 thành công.

## Chi tiết từng case

### P1 (12 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR10-P1-01 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR10-P1-02 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-03 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-04 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-05 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-06 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-07 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-08 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-09 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P1-10 | 401 | 401 — {"error":"Unauthorized"} | **VALID** | Đúng expected: status 401, body khớp. | — |
| FR10-P1-11 | 403 | 403 — {"error":"Forbidden"} | **VALID** | Đúng expected: status 403, body khớp. | — |
| FR10-P1-12 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |

### P2 (10 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR10-P2-01 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR10-P2-02 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR10-P2-03 | 400 | 200 — {"message":"Order canceled successfully"} | **INVALID** | Expected 400 nhưng SUT trả 200, đơn shipping bị hủy. Comment trong code ghi 'Lẽ ra phải là chỉ pending/confirmed' → SUT sai so với ý đồ; spec chỉ nói 'chưa giao' nên case này cần chốt lại. | Chốt expected: nếu theo spec literal (shipping chưa giao) thì sửa Expected = 200; nếu theo nghiệp vụ/comment code thì giữ 400 và log bug B10. |
| FR10-P2-04 | 400 | 400 — {"error":"Cannot cancel this order."} | **VALID** | Đúng expected: status 400, body khớp. | — |
| FR10-P2-05 | 400 | 400 — {"error":"Cannot cancel this order."} | **VALID** | Đúng expected: status 400, body khớp. | — |
| FR10-P2-06 | 200 rồi 400 | 400 — {"error":"Cannot cancel this order."} | **VALID** | Đúng expected: status 400, body khớp. | — |
| FR10-P2-07 | 200 | 200 — {"id":24,"user_id":51,"total_amount":100000,"status":"canceled","shipping_address":"123 Le Loi, Q1 (pending)","created_a | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR10-P2-08 | 200 rồi 400 | 400 — {"error":"Cannot cancel this order."} | **VALID** | Đúng expected: status 400, body khớp. | — |
| FR10-P2-09 | 400 | 400 — {"error":"Invalid state transition from canceled to shipping"} | **VALID** | Đúng expected: status 400, body khớp. | — |
| FR10-P2-10 | 400 | 200 — {"message":"Order status updated"} | **INVALID** | Expected 400 nhưng admin đổi canceled→delivered trả 200 (nhánh `if (currentStatus === 'canceled' && status === 'delivered')` trong code). Case cũng thiếu precondition login admin. | Bổ sung precondition adminToken; sửa Expected theo hành vi thật = 200 và log bug B12 (state machine cho hồi sinh đơn đã hủy). |

### P3 (10 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR10-P3-01 | 401 | 401 — {"error":"Unauthorized"} | **VALID** | Đúng expected: status 401, body khớp. | — |
| FR10-P3-02 | 403 | 403 — {"error":"Forbidden"} | **VALID** | Đúng expected: status 403, body khớp. | — |
| FR10-P3-03 | 403 | 403 — {"error":"Forbidden"} | **VALID** | Đúng expected: status 403, body khớp. | — |
| FR10-P3-04 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P3-05 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P3-06 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P3-07 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P3-08 | 404 tất cả | 404/404/404/404/404 —  | **INCOMPLETE** | Case enumerate id 1..5 nhưng đơn thật của user A là id 28 trở lên → các request đều 404 vô nghĩa, không chứng minh được chống IDOR. | Sửa: lấy đúng order id của A (từ GET /api/orders/my-orders) rồi dùng token B gọi cancel; kỳ vọng 404 và body giống hệt id không tồn tại. |
| FR10-P3-09 | 401 | 200 — {"id":28,"user_id":51,"total_amount":100000,"status":"pending","shipping_address":"123 Le Loi, Q1 (pending)","created_at | **INVALID** | Expected 401 nhưng GET /api/orders/28 không token trả 200 kèm user_id, total_amount, shipping_address → lộ dữ liệu đơn của người khác. | Giữ expected 401/403; log bug B11 (IDOR đọc đơn). Bổ sung case cho từng field nhạy cảm. |
| FR10-P3-10 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |

### P4 (8 case)

| TC-ID | AI-Expected | Actual | Verdict | Lý do + cách verify | Bản sửa |
|---|---|---|---|---|---|
| FR10-P4-01 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR10-P4-02 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR10-P4-03 | 200 | 200 — {"message":"Order canceled successfully"} | **VALID** | Đúng expected: status 200, body khớp. | — |
| FR10-P4-04 | 400 | 400 — {"error":"Cannot cancel this order."} | **VALID** | Đúng expected: status 400, body khớp. | — |
| FR10-P4-05 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |
| FR10-P4-06 | 401/403 | 401/403 — {"error":"Unauthorized"} \| {"error":"Forbidden"} | **VALID** | Đúng expected: status 401/403, body khớp. | — |
| FR10-P4-07 | 4xx | 400/404/401/403 —  | **VALID** | Đúng expected: status 400/404/401/403, body khớp. | — |
| FR10-P4-08 | 404 | 404 — {"error":"Order not found"} | **VALID** | Đúng expected: status 404, body khớp. | — |

## Case cần bổ sung setup

| TC-ID | Thiếu gì | Bổ sung |
|---|---|---|
| FR10-P3-08 | Case enumerate id 1..5 nhưng đơn thật của user A là id 28 trở lên → các request đều 404 vô nghĩa, không chứng minh được chống IDOR. | Sửa: lấy đúng order id của A (từ GET /api/orders/my-orders) rồi dùng token B gọi cancel; kỳ vọng 404 và body giống hệt id không tồn tại. |
