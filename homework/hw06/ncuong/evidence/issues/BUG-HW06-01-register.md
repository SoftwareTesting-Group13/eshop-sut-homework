# BUG-HW06-01 — FR-01 Register accepts empty name, invalid email and empty password

> GitHub Issue: [#149](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/149) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

`POST /api/register` không validate đầu vào: `name` rỗng, `email` sai format, `password` rỗng đều trả `200` và tạo user. Theo chuẩn phải `400`.

| Mục | Giá trị |
| --- | --- |
| Feature | FR-01 register `POST /api/register` |
| Test case | FR01 P1-02/05/09, P4-08 (38 case audit: 10 VALID / 26 INVALID / 2 INCOMPLETE) |
| Môi trường | `http://localhost:3000`, backend `server.js` local, DB SQLite |
| Severity | **High** — bypass mọi validation đăng ký, đẻ account rác / chiếm email (xem thêm B2/B8) |

## Các bước tái hiện (copy-paste)

```bash
curl -s -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"","email":"not-an-email","password":""}'
```

## Expected / Actual

| Mốc | Expected (chuẩn) | Actual |
| --- | --- | --- |
| Status | `400` + `{error}` | `200 {"message":"User registered successfully","id":84}` |
| DB | Không tạo user | Tạo user id 84 |

## Bằng chứng

- Screenshot: `issue-1-register.png` (curl 200 tạo user)
- Audit: `testcases/FR01-register/AUDIT.md` (B1/B3), script `scripts/audit-fr01.mjs`, `_actual.json` (id 4–18 đều 200)
- Đã verify live ngày 08/12/2026 trên `localhost:3000`.
