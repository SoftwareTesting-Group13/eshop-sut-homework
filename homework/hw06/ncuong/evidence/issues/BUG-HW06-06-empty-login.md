# BUG-HW06-06 — FR-01 Critical: password rỗng đăng nhập được + lỗi validate kiểu/format (B8/B4/B5)

> GitHub Issue: [#154](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/154) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

Nặng nhất FR-01: đăng ký `password=""` vẫn `200` tạo user, rồi **login bằng password rỗng vẫn được cấp JWT** (B8, Critical — bypass xác thực). Cùng gốc thiếu validation: nhận sai kiểu `email=[]`, `name=123`, null byte (B4); body JSON sai cú pháp trả `400` nhưng body là HTML `text/html` thay vì JSON (B5).

| Mục | Giá trị |
| --- | --- |
| Feature | FR-01 register + login `POST /api/register`, `POST /api/login` |
| Test case | E3 (B8), P1-14/15 + P3-07/09/10 (B4), P4-07 (B5) |
| Severity | **Critical** (B8); Medium (B4); Low (B5) |

## Các bước tái hiện (copy-paste, verify live 08/12/2026)

```bash
E="b8_$(date +%s)@eshop.test"
curl -s -X POST http://localhost:3000/api/register -H "Content-Type: application/json" -d "{\"name\":\"B8\",\"email\":\"$E\",\"password\":\"\"}"
# Actual live: {"message":"User registered successfully","id":85}
curl -s -X POST http://localhost:3000/api/login -H "Content-Type: application/json" -d "{\"email\":\"$E\",\"password\":\"\"}"
# Actual live: {"message":"Login successful","token":"eyJ..."} — bypass
curl -s -X POST http://localhost:3000/api/register -H "Content-Type: application/json" -d '{"name":123,"email":[],"password":"x"}'
# Actual: 200 (B4)
curl -s -X POST http://localhost:3000/api/register -H "Content-Type: text/plain" -d '{"name":"A",'
# Actual: 400 nhưng body <!DOCTYPE html> (B5)
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| Register rỗng / sai kiểu | `400` | `200` tạo user |
| Login password rỗng | `401` | `200` + token |
| JSON sai cú pháp | `400` JSON | `400` HTML |

## Bằng chứng

- Screenshot: `issue-6-empty-login.png`
- Audit: `testcases/FR01-register/AUDIT.md` (B4/B5), `EXTENDED.md` (E3/B8), `_extended-actual.json` (id 48 + login 200)
