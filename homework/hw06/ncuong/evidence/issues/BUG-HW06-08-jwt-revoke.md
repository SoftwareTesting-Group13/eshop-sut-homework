# BUG-HW06-08 — JWT không revoke: user bị xóa vẫn dùng token cũ (B15/B24, FR-10 + FR-14)

> GitHub Issue: [#156](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/156) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

`authenticateToken` chỉ verify chữ ký, không kiểm tra user còn tồn tại: admin xóa user B nhưng token cũ của B vẫn hủy được đơn (B15, E3) và POST được category (B24, E3). Cross-FR (FR-10 + FR-14 cùng gốc).

| Mục | Giá trị |
| --- | --- |
| Feature | FR-10 cancel + FR-14 category (auth) |
| Test case | FR10 E3, FR14 E3 (extend, AI chỉ test token thiếu/sai/hết hạn, không test token user đã xóa) |
| Severity | **Medium** — session không thể thu hồi, user bị ban vẫn thao tác |

## Các bước tái hiện (copy-paste)

```bash
# 1. Đăng ký user B, login lấy tokenB
# 2. Admin xóa user B: DELETE /api/admin/users/:id (Authorization: adminToken)
# 3. Dùng tokenB cũ:
curl -s -X PUT http://localhost:3000/api/orders/<id>/cancel -H "Authorization: Bearer <tokenB_cu>"
# Actual (audit): 200 — vẫn hủy được (đáng lẽ 401/403)
curl -s -X POST http://localhost:3000/api/categories -H "Authorization: Bearer <tokenB_cu>" -H "Content-Type: application/json" -d '{"name":"X"}'
# Actual (audit): 200 {"message":"Category created"} (đáng lẽ 401/403)
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| Token user đã xóa | `401/403` | `200` thao tác bình thường |

## Bằng chứng

- Screenshot: `issue-8-jwt-revoke.png`
- Audit: `testcases/FR10-cancel/EXTENDED.md` (E3/B15), `testcases/FR14-category/EXTENDED.md` (E3/B24), `_extended-actual.json`
