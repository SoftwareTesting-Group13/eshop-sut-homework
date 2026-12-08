# FR-10 Cancel — Extended Test Cases (tự bổ sung)

> Bổ sung 5 case AI bỏ sót: concurrency, type coercion, vòng đời token, state machine phía admin, routing.  
> Chạy bằng `scripts/extend-fr10.mjs`, response thô ở `_extended-actual.json`. Bảng máy đọc: `EXTENDED.csv`.

## Tổng hợp

| TC-ID | Kỹ thuật | Expected (chuẩn) | Actual | Kết luận |
|---|---|---|---|---|
| FR10-E1 | Race condition (2 request song song) | 1 request 200, 1 request 400/409 | 200/400 — {"message":"Order canceled successfully"} | {"error":"Cannot cancel this order."} | PASS — SQLite serialize, chỉ 1 lần hủy thành công. |
| FR10-E2 | Type coercion của path id | 404 vì id không khớp chuỗi | 200 — {"message":"Order canceled successfully"} | BUG — SQLite ép '037' → 37, hủy đúng đơn; path id không được validate số nguyên. |
| FR10-E3 | Vòng đời token (revoke) | 401/403 — token phải bị vô hiệu | 200 — {"message":"Order canceled successfully"} | BUG — JWT stateless, không revoke; user bị xóa vẫn thao tác được. |
| FR10-E4 | Hồi sinh trạng thái qua admin | 400 — canceled là trạng thái cuối | 400 — {"error":"Invalid state transition from canceled to confirmed"} | PASS — chặn đúng. |
| FR10-E5 | Sai HTTP method | 404/405 JSON | 404 — <!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> < | BUG — Express trả 404 HTML, không phải JSON nhất quán. |

## Chi tiết + vì sao AI miss

### FR10-E1 — Race condition (2 request song song)

- **Input:** `2 request PUT cancel đồng thời trên cùng 1 đơn pending`
- **Expected (chuẩn):** 1 request 200, 1 request 400/409
- **Actual:** 200/400 — {"message":"Order canceled successfully"} | {"error":"Cannot cancel this order."}
- **Vì sao AI miss:** AI chỉ test hủy 2 lần tuần tự (P2-06), không nghĩ tới gửi đồng thời.
- **Kết luận:** PASS — SQLite serialize, chỉ 1 lần hủy thành công.

### FR10-E2 — Type coercion của path id

- **Input:** `Gọi cancel với id = '0' + id thật (vd 037 thay vì 37)`
- **Expected (chuẩn):** 404 vì id không khớp chuỗi
- **Actual:** 200 — {"message":"Order canceled successfully"}
- **Vì sao AI miss:** AI chỉ thử id chữ/số thực, không thử biến thể số có tiền tố 0.
- **Kết luận:** BUG — SQLite ép '037' → 37, hủy đúng đơn; path id không được validate số nguyên.

### FR10-E3 — Vòng đời token (revoke)

- **Input:** `Admin xóa user B, sau đó dùng token cũ của B hủy đơn của B`
- **Expected (chuẩn):** 401/403 — token phải bị vô hiệu
- **Actual:** 200 — {"message":"Order canceled successfully"}
- **Vì sao AI miss:** AI chỉ test token thiếu/sai/hết hạn, không test token của user đã bị xóa.
- **Kết luận:** BUG — JWT stateless, không revoke; user bị xóa vẫn thao tác được.

### FR10-E4 — Hồi sinh trạng thái qua admin

- **Input:** `Đơn canceled, admin PUT status=confirmed`
- **Expected (chuẩn):** 400 — canceled là trạng thái cuối
- **Actual:** 400 — {"error":"Invalid state transition from canceled to confirmed"}
- **Vì sao AI miss:** AI chỉ xét chuyển đổi trong endpoint cancel, không đối chiếu endpoint admin.
- **Kết luận:** PASS — chặn đúng.

### FR10-E5 — Sai HTTP method

- **Input:** `POST /api/orders/:id/cancel thay vì PUT`
- **Expected (chuẩn):** 404/405 JSON
- **Actual:** 404 — <!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <
- **Vì sao AI miss:** AI chỉ test đúng method, không test routing sai.
- **Kết luận:** BUG — Express trả 404 HTML, không phải JSON nhất quán.

## Bug mới phát hiện từ extend

| ID | Mức | Bug | Case |
|---|---|---|---|
| B14 | Low | Path id nhận tiền tố 0 (`037` = `37`) do SQLite ép kiểu | E2 |
| B15 | Medium | JWT không revoke — user bị xóa vẫn hủy được đơn | E3 |
| B16 | Low | Sai method trả 404 HTML thay vì JSON | E5 |

E1 (race) và E4 (canceled→confirmed) **PASS**. Ghi chú thêm khi test E3: `DELETE /api/admin/users/:id` chỉ có `authenticateToken`, **không kiểm tra role admin** → user thường xóa được user khác (thuộc phạm vi Pool C FR-14/admin, cần xác nhận lại khi làm Pool C).
