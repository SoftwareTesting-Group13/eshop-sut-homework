# BUG-HW06-03 — FR-10 GET /api/orders/:id without token leaks order data (IDOR read)

> GitHub Issue: [#151](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/151) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

`GET /api/orders/:id` không yêu cầu token, trả `200` kèm `user_id`, `total_amount`, `shipping_address` của đơn người khác.

| Mục | Giá trị |
| --- | --- |
| Feature | FR-10 (đọc đơn) `GET /api/orders/:id` |
| Test case | FR10 P3-09 (INVALID — expected 401, actual 200) |
| Môi trường | `http://localhost:3000`, không cần `Authorization` |
| Severity | **High** — lộ PII đơn hàng, IDOR đọc |

## Các bước tái hiện (copy-paste)

```bash
curl -s -i http://localhost:3000/api/orders/28
# Actual: HTTP/1.1 200 OK + {"id":28,"user_id":3,"total_amount":200000,...}
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| GET không token | `401 Unauthorized` | `200` + full order JSON |

## Bằng chứng

- Screenshot: `issue-3-idor-read.png`
- Audit: `testcases/FR10-cancel/AUDIT.md` (P3-09 INVALID, B11), `_actual.json`
- Đã verify live order 28 ngày 08/12/2026.
