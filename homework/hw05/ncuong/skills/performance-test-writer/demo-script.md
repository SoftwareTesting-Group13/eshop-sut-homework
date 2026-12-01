# Demo script — skill performance-test-writer (quay màn hình + giọng bạn, ~4–5 phút)

> Video riêng cho điểm Agent Skill: chạy skill end-to-end trên **1 endpoint group hoàn chỉnh**.

| Mốc | Nội dung nói + thao tác |
| --- | --- |
| 0:00–0:30 | Mở terminal: `whoami` + `hostname` (mbpm1.local). Giới thiệu skill + endpoint group demo (VD: read-heavy `GET /api/products`). |
| 0:30–1:30 | Chạy `make-plans.py`: chỉ ra 1 workflow sinh 3 plan; mở 1 `.jmx` trong JMeter GUI cho thấy 6 sampler + CSV + assertion. |
| 1:30–2:30 | Chạy `preflight.sh` (giải thích vì sao cần), rồi chạy 1 scenario ngắn non-GUI; mở Activity Monitor cạnh JMeter cùng khung. |
| 2:30–3:30 | Mở HTML dashboard + chạy `jtl-stats.sh`; đọc to RPS/p95/error; chỉ 1 dòng trong `.jtl` đối chiếu. |
| 3:30–4:30 | Mở `SKILL.md` mục Hard rules, kể 1 rule và câu chuyện của nó (VD: restart mất fixture → preflight). Kết + link repo. |

Checklist video: unlisted · giọng thật tiếng Việt · thấy JMeter + Activity Monitor cùng frame · link dán README + report.
