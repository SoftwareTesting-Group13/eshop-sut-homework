# BUG-HW06-04 — FR-14 PUT/DELETE category with non-existent id returns 200

> GitHub Issue: [#152](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/152) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

`PUT/DELETE /api/categories/:id` không kiểm tra tồn tại: id `999999`, id chữ, `id=0`, xóa 2 lần đều trả `200` message thành công. Code không check `this.changes`.

| Mục | Giá trị |
| --- | --- |
| Feature | FR-14 category CRUD |
| Test case | FR14 P1-15/16/17/19/20, P2-04/05 (audit 25 VALID / 26 INVALID / 1 INCOMPLETE) |
| Môi trường | `http://localhost:3000`, user token thường |
| Severity | **High** — client tưởng sửa/xóa thành công trong khi không có dòng nào đổi |

## Các bước tái hiện (copy-paste)

```bash
U=$(curl -s -X POST http://localhost:3000/api/login -H "Content-Type: application/json" -d '{"email":"hw06@eshop.test","password":"Test1234!"}' | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")
curl -s -X PUT http://localhost:3000/api/categories/999999 -H "Authorization: Bearer $U" -H "Content-Type: application/json" -d '{"name":"X"}'
# Actual: {"message":"Category updated"}
curl -s -X DELETE http://localhost:3000/api/categories/999999 -H "Authorization: Bearer $U"
# Actual: {"message":"Category deleted"}
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| PUT/DELETE id không tồn tại | `404 + {error}` | `200 + {message}` |

## Bằng chứng

- Screenshot: `issue-4-category-404.png`
- Audit: `testcases/FR14-category/AUDIT.md` (B18), `_actual.json`
- Đã verify live ngày 08/12/2026.
