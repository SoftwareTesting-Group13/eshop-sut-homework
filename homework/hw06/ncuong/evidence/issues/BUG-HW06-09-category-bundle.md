# BUG-HW06-09 — FR-14 category validation bundle (B17/B19/B20/B21 + B22/B23)

> GitHub Issue: [#157](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/157) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

Nhóm bug category còn lại (B18 đã có #152): POST không validate `name` — rỗng/thiếu/null/số/mảng/space đều `200`, đẻ dòng `name=null` làm bẩn GET (B17); tên không UNIQUE (B19, race song song cũng `200/200` — B22); xóa category đang được product tham chiếu vẫn `200`, product mồ côi (B20, có read-back chứng minh); sai route thiếu id / sai method trả 404 HTML thay vì JSON (B21, mở rộng B22-E5); path id tiền tố 0 `'06'` ép thành `6` (B23).

| Mục | Giá trị |
| --- | --- |
| Feature | FR-14 category CRUD |
| Test case | P1-04→09/P4-04/05 (B17), P2-06/07 (B19), P2-08 (B20), P1-21 (B21), E1 (B22), E2 (B23) |
| Severity | High (B17) / Medium (B19/B20) / Low (B21/B23) |

## Các bước tái hiện (copy-paste, verify live B18/B20 ngày 08/12/2026)

```bash
U=$(curl -s -X POST http://localhost:3000/api/login -H "Content-Type: application/json" -d '{"email":"hw06@eshop.test","password":"Test1234!"}' | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")
curl -s -X POST http://localhost:3000/api/categories -H "Authorization: Bearer $U" -H "Content-Type: application/json" -d '{"name":""}'        # B17: 200
curl -s -X POST http://localhost:3000/api/categories -H "Authorization: Bearer $U" -H "Content-Type: application/json" -d '{"name":"Dup"}'       # x2 lần: B19
curl -s -X DELETE http://localhost:3000/api/categories/<id-dang-duoc-product-dung> -H "Authorization: Bearer $U"                                # B20: 200
curl -s -X PUT http://localhost:3000/api/categories/999999 -H "Authorization: Bearer $U" -H "Content-Type: application/json" -d '{"name":"X"}'  # 200 (B18, đã có #152)
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| Name rỗng/thiếu/null/số/mảng | `400` | `200` |
| Trùng tên | `409` | `200` (+ race `200/200`) |
| Xóa khi đang được tham chiếu | `409`, product nguyên vẹn | `200`, product mồ côi |
| Sai route/method | JSON | HTML |
| Path `'06'` | `404` | `200` (ép thành 6) |

## Bằng chứng

- Screenshot: `issue-9-category-bundle.png`
- Audit: `testcases/FR14-category/AUDIT.md` (B17/B19/B20/B21), `EXTENDED.md` (B22/B23), `_actual.json`
