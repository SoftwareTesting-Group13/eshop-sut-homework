# BUG-HW06-02 — FR-10 Cancel succeeds on shipping order

> GitHub Issue: [#150](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/150) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

`PUT /api/orders/:id/cancel` cho hủy đơn đang `shipping` (trả `200`), trong khi comment code ghi chỉ cho `pending/confirmed` và nghiệp vụ "chưa giao" không gồm hàng đang giao.

| Mục | Giá trị |
| --- | --- |
| Feature | FR-10 cancel `PUT /api/orders/:id/cancel` |
| Test case | FR10 P2-03 (INVALID), extend không thêm — bug từ audit |
| Môi trường | `http://localhost:3000`, user `hw06@eshop.test`, admin `admin@eshop.com` |
| Severity | **High** — user hủy được đơn đang giao, sai nghiệp vụ |

## Các bước tái hiện (copy-paste)

```bash
U=$(curl -s -X POST http://localhost:3000/api/login -H "Content-Type: application/json" -d '{"email":"hw06@eshop.test","password":"Test1234!"}' | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")
A=$(curl -s -X POST http://localhost:3000/api/login -H "Content-Type: application/json" -d '{"email":"admin@eshop.com","password":"Admin123!"}' | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")
O=$(curl -s -X POST http://localhost:3000/api/checkout -H "Content-Type: application/json" -H "Authorization: Bearer $U" -d '{"total_amount":200000,"shipping_address":"123 Le Loi, TP.HCM"}' | python3 -c "import json,sys;print(json.load(sys.stdin)['orderId'])")
curl -s -X PUT http://localhost:3000/api/admin/orders/$O/status -H "Authorization: Bearer $A" -H "Content-Type: application/json" -d '{"status":"confirmed"}'
curl -s -X PUT http://localhost:3000/api/admin/orders/$O/status -H "Authorization: Bearer $A" -H "Content-Type: application/json" -d '{"status":"shipping"}'
curl -s -X PUT http://localhost:3000/api/orders/$O/cancel -H "Authorization: Bearer $U"
# Actual live order 162: {"message":"Order canceled successfully"}
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| Cancel khi `shipping` | `400` | `200 {"message":"Order canceled successfully"}` |

## Bằng chứng

- Screenshot: `issue-2-cancel-shipping.png`
- Audit: `testcases/FR10-cancel/AUDIT.md` (P2-03 INVALID, B10), `_actual.json`
- Đã verify live order 162 ngày 08/12/2026.
