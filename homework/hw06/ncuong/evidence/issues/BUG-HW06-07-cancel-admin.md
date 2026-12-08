# BUG-HW06-07 — FR-10 state machine admin + message/format (B12/B13/B14/B16)

> GitHub Issue: [#155](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/155) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

Nhóm bug state machine phía admin + format còn lại của FR-10 (B10/B11 đã có #150/#151): admin cho `canceled → delivered` (B12, đơn đã hủy vẫn giao được), hủy lần 2 trả `400` message chung thay vì `409` rõ trạng thái (B13), path id `'037'` bị ép thành `37` (B14, SQLite affinity), sai method trả 404 HTML thay vì JSON (B16).

| Mục | Giá trị |
| --- | --- |
| Feature | FR-10 `PUT /api/orders/:id/cancel`, `PUT /api/admin/orders/:id/status` |
| Test case | P2-10 (B12), P2-05/06/08 (B13), E2 (B14), E5 (B16) |
| Severity | Medium (B12) / Low (B13/B14/B16) |

## Các bước tái hiện (copy-paste, verify live B12 ngày 08/12/2026)

```bash
# login user -> U, admin -> A, checkout -> O (xem BUG-HW06-02), rồi:
curl -s -X PUT http://localhost:3000/api/orders/$O/cancel -H "Authorization: Bearer $U"   # 200 canceled
curl -s -X PUT http://localhost:3000/api/admin/orders/$O/status -H "Authorization: Bearer $A" -H "Content-Type: application/json" -d '{"status":"delivered"}'
# Actual live: {"message":"Order status updated"} — đáng lẽ 400
curl -s -X PUT http://localhost:3000/api/orders/037/cancel -H "Authorization: Bearer $U"  # B14: ép kiểu
curl -s -X POST http://localhost:3000/api/orders/$O/cancel -H "Authorization: Bearer $U"  # B16: 404 HTML
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| Admin `canceled→delivered` | `400` | `200` |
| Hủy lần 2 | `409` rõ trạng thái | `400` chung chung |
| Path `'037'` | `404` | `200` (ép thành 37) |
| Sai method | `404/405` JSON | `404` HTML |

## Bằng chứng

- Screenshot: `issue-7-cancel-admin.png`
- Audit: `testcases/FR10-cancel/AUDIT.md` (B12/B13), `EXTENDED.md` (E2/E5 → B14/B16)
