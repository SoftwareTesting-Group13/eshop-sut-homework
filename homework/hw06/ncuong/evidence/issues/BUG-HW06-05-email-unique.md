# BUG-HW06-05 — FR-01 email không UNIQUE, không normalize (B2/B6/B7/B9)

> GitHub Issue: [#153](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/153) · SUT: `http://localhost:3000` · SV: 23120223

## Tóm tắt

Email đăng ký không có ràng buộc UNIQUE và không normalize: đăng ký trùng tạo thêm account (B2), hoa/thường coi là khác nhau (B6), race song song đều tạo được (B7), không trim space (B9). #149 đã báo nhóm validate format; issue này báo nhóm trùng/normalize.

| Mục | Giá trị |
| --- | --- |
| Feature | FR-01 register `POST /api/register` |
| Test case | P2-02/03/04, E1/E2/E5 (audit B2 + extend B6/B7/B9) |
| Severity | **High** — chiếm email, account trùng/rác, tài khoản 'vô hình' |

## Các bước tái hiện (copy-paste)

```bash
curl -s -X POST http://localhost:3000/api/register -H "Content-Type: application/json" -d '{"name":"A","email":"dup@eshop.test","password":"Test1234!"}'
curl -s -X POST http://localhost:3000/api/register -H "Content-Type: application/json" -d '{"name":"B","email":"dup@eshop.test","password":"Test1234!"}'
# Actual: cả 2 đều 200, tạo 2 id khác nhau (audit: id 20/21)
curl -s -X POST http://localhost:3000/api/register -H "Content-Type: application/json" -d '{"name":"A","email":"  dup@eshop.test  ","password":"Test1234!"}'
# Actual: 200 — login phải gõ đúng space mới được (B9)
```

## Expected / Actual

| Mốc | Expected | Actual |
| --- | --- | --- |
| Trùng email | `409` | `200` tạo thêm user |
| Hoa/thường, space | normalize rồi so | `200` tạo thêm user |

## Bằng chứng

- Screenshot: `issue-5-email-unique.png`
- Audit: `testcases/FR01-register/AUDIT.md` (B2), `EXTENDED.md` (B6/B7/B9), `_actual.json`, `_extended-actual.json`
