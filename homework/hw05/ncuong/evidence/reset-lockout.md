# Reset account lockout — procedure & log (HW05 Task 1)

## Quy trình reset (dùng giữa các scenario)

```bash
# Cách 1 — chỉ xóa cờ lockout (giữ orders/data):
bash homework/hw05/ncuong/scripts/reset-db.sh

# Cách 2 — restore DB sạch + restart backend (xả RAM carts):
#   1. kill backend đang giữ cổng 3000
#   2. cp backend/database.hw05.backup.sqlite backend/database.sqlite
#   3. start backend
#   4. seed lại users (bắt buộc — backup chưa có perf users):
bash homework/hw05/ncuong/scripts/seed-users.sh 200 perf
#   5. kiểm tra:
bash homework/hw05/ncuong/scripts/preflight.sh 200
#      → phải ra: backend=200, users=200, locked=0, login=OK
```

Kiểm chứng trực tiếp bằng SQL:

```bash
sqlite3 backend/database.sqlite \
  "SELECT COUNT(*) FROM users WHERE locked_until IS NOT NULL;"
# → 0
```

## Log thực tế các run chính thức (01/12/2026)

| Run | Locked users sau run | Reset đã làm |
| --- | ---: | --- |
| Load lần 1 (invalid) | toàn bộ login 401 do mất fixture, không phải lockout | restore + restart + seed lại 60 users |
| Load lần 2 | 0 | restart + seed 150 → preflight OK trước run |
| Stress | 0 | restart + seed 150 → preflight OK trước run |
| Spike | 0 | restart + seed 200 → preflight OK trước run |
| Soak | 0 | restart + seed 200 → preflight OK trước run |

Nhận xét: không run chính thức nào trigger lockout (toàn bộ credential trong CSV đều đúng — sai password không bao giờ được đưa vào tải, đúng thiết kế tránh nhiễu). Cơ chế lockout của SUT (+2 counter, khoá 180s) đã được xác minh bằng đọc code `backend/server.js` và ghi trong main report §1.2.
