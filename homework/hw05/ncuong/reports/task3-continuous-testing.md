# Task 3 — Continuous Performance Testing proposal (G9.6, 10 điểm)

## 1. Mục tiêu

Mỗi commit/PR vào `backend/` (hoặc nhãn `perf:run`) được quyết định tự động: có chạy perf test không → chạy ở mức nào → p95 có regression không → báo ở đâu. Không chạy full 3 scenario mỗi commit (tốn kém), nhưng regression thực sự không lọt.

## 2. Flow chart

```mermaid
flowchart TD
    A[Commit / Pull Request] --> B{Đụng backend/api/database<br/>hoặc nhãn perf:run?}
    B -- Không --> C[Skip perf test<br/>ghi lý do vào check]
    B -- Có --> D[Provision môi trường sạch:<br/>DB seed + reset lockout + preflight.sh]
    D --> E[Smoke load 3 phút<br/>25 VU, reuse Load plan]
    E --> F{Error nhỏ hơn 1%<br/>và p95 nhỏ hơn baseline x 1.2?}
    F -- Không --> G[FAIL + comment PR<br/>kèm .jtl + link HTML]
    F -- Có --> H[Đủ điều kiện nightly/release?<br/>full Load/Stress/Spike]
    H -- Không --> J[PASS + lưu baseline p95/p99/RPS]
    H -- Có --> K[Chạy full 3 scenario]
    K --> I{p95 vượt baseline<br/>quá 20% + 3 sigma?}
    I -- Có --> G
    I -- Không --> J
```

## 3. Thiết kế chi tiết

| Thành phần | Quyết định | Lý do (rút từ HW05 này) |
| --- | --- | --- |
| Runner | Self-hosted cố định (VD: chính M1 này), không dùng shared runner | p95 dao động theo máy; baseline chỉ có nghĩa trên cùng phần cứng (bài học M4) |
| Fixture | Snapshot DB + `seed-users.sh` + `preflight.sh` trước mỗi run | Đã dính run invalid vì thiếu fixture (AI-HW05-009) — tự động hoá bước này |
| Baseline | p50/p95/p99/RPS/error theo label, lưu mỗi merge vào `main` | So sánh theo label, không so RPS gộp (bài học M3: đơn vị sample vs workflow) |
| Ngưỡng regression | p95 tăng > 20% **và** vượt dải 3-sigma của 5 run gần nhất | Chống false alarm do GC/outlier (bài học M2: max đơn lẻ 748ms) |
| Chính sách chạy | Smoke 3′ mỗi PR chạm backend; full 3 scenario nightly + trước release | Cân bằng cost/time (xem §4) |
| Cảnh báo | Comment trực tiếp vào PR (bảng metrics + link `.jtl`/HTML) + block merge khi error > 1% hoặc p95 vượt ngưỡng | Evidence truy vết được, đúng tinh thần anti-cheat của môn |
| Lockout | `reset-db.sh` trong setup job; tài khoản perf riêng cho CI | Tránh 403 lockout làm nhiễu (đã gặp ở run invalid) |

## 4. Trade-off

| Vấn đề | Đánh đổi | Giảm thiểu (đã chọn) |
| --- | --- | --- |
| Chi phí runner/thời gian | Full 3 scenario/PR ≈ 30′ máy + điện; PR đông thì tắc hàng | Chỉ smoke/PR, full theo nightly; song song hoá scenario khi cần |
| False alarm | GC Node, nhiễu mạng loopback, outlier max đơn lẻ → p95 nhảy | Dải 3-sigma + ngưỡng 20% kép; chạy lại 1 lần trước khi block merge |
| Thời gian phản hồi PR | Thêm 3–5′ vào CI mỗi PR backend | Cache image, DB snapshot sẵn, smoke ngắn |
| Dữ liệu bẩn giữa run | Cart RAM + orders tồn đọng làm sai RSS/RPS | Restart service + reseed + preflight mỗi run (quy trình HW05 §3.4) |
| Plan vỡ khi API đổi | Endpoint đổi → `.jmx` fail hàng loạt | Sinh plan từ OpenAPI/spec bằng `make-plans.py`, version hoá plan theo API version |
| Ngưỡng lỗi thời | SUT nhanh dần → ngưỡng cũ dễ pass, mất tác dụng | Baseline trượt (rolling 5 runs), review ngưỡng mỗi release |

## 5. Vì sao mô hình này "disrupt" (G9.6)

Thay vì perf test là đợt kiểm tra thủ công cuối kỳ (như HW05 này: người dựng, người canh, người đọc log), pipeline biến nó thành **gate tự động theo từng commit** với baseline sống — lỗi performance bị bắt ở PR gây ra nó, kèm evidence `.jtl` để debug ngay, thay vì phát hiện sau release rồi đi tìm commit thủ phạm.
