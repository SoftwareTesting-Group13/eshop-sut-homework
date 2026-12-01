# Skill: performance-test-writer

> Tái sử dụng cho: thiết kế plan JMeter end-to-end data-driven + chạy + phân tích `.jtl` cho endpoint group khác của EShop (hoặc API khác có OpenAPI).

## Khi nào dùng

- Input: base URL, danh sách endpoint theo nhóm (auth-heavy / read-heavy / transactional), schema CSV, mức tải (threads/ramp/duration).
- Output: `.jmx` đúng convention `{SID}_{Scenario}_{YYYYMMDD}`, `.jtl`, HTML dashboard, bảng metrics, ngưỡng đề xuất.

## 6 bước (ladder)

1. **Map endpoint → workflow.** Mỗi virtual user đi qua đủ 3 nhóm theo thứ tự phụ thuộc (token từ auth dùng cho transactional). Ghi mapping FR ↔ endpoint.
2. **Sinh CSV.** Credential đúng (không đưa sai password vào load — lockout), id sản phẩm tồn tại thật (lấy từ API), payload checkout hợp lệ. Term search không dấu cách.
3. **Sinh plan** bằng `scripts/make-plans.py` (1 workflow → 3 scenario, listener khác nhau). Không viết XML tay.
4. **Preflight** (`scripts/preflight.sh`): backend 200, users ≥ threads, locked = 0, seed login OK. Fail-fast, không chạy mù.
5. **Chạy non-GUI + sampler** (`sample-backend.sh`), xuất HTML, tính stats (`jtl-stats.sh`). Đối chiếu orders ↔ checkout.
6. **Phân tích theo checklist Task 2:** p95 (không phải avg), đơn vị sample vs workflow, CPU % 1-core vs máy, max đơn lẻ vs p99, RSS chuỗi thời gian (không kết luận từ 2 điểm).

## Hard rules (từ xương máu HW05)

- Restart backend → **luôn seed lại + preflight** (SUT DROP toàn bộ bảng khi boot).
- View Results Tree chỉ errors-only khi chạy tải lớn (kẻo OOM).
- 403 sau login fail = token rỗng (`jwt.verify` fail), không phải lỗi server — đọc `failureMessage` + code SUT trước khi kết luận.
- Không tuyên bố breaking point nếu chưa thấy gãy; báo "không chạm tới trong phạm vi X VU".
- Khuyến nghị tối ưu phải gắn code SUT: index vô dụng với `LIKE '%x%'`; cluster mất cart RAM.

## Output contract

- `plans/`, `data/`, `results/<scenario>/` (.jtl + html + backend-resources.csv), bảng metrics, video demo end-to-end trên 1 endpoint group.
