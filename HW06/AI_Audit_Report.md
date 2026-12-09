# AI Audit Report

> Mandatory appendix. The assignment requires each AI interaction used for the work to include tool name, date/time, prompt, and output. This file records this interaction in summary form. Add every later interaction and preserve actual prompts/outputs; do not reconstruct missing logs as quotations.

## Interaction 1 - feature selection and Task 1 guidance

- **AI tool:** OpenAI ChatGPT/Codex (fill exact product/model shown in account if required)
- **Date:** 2026-12-08
- **Time:** [TODO: local time for each interaction]
- **Prompt:** “trừ các fr 1 2 4 8 9 10 14 15 18, bạn hãy chọn 3 feature bạn cho là dễ hoàn thành nhất và hướng dẫn chi tiết các hoàn thành từng task”
- **Output summary:** Selected FR-05 (`GET /api/products`), FR-11 (`GET /api/orders/my-orders`), and FR-19 (`GET /api/admin/users`), one from each Pool A/B/C; explained assignment pipeline and task guidance.
- **Human review/correction:** [TODO: record your review]

## Interaction 2 - local Task 1 checks

- **AI tool:** OpenAI ChatGPT/Codex
- **Date:** 2026-12-08
- **Time:** [TODO: local time]
- **Prompt:** “tôi đã chạy backend ở localhost3000, ở vscode” and “b có thể hoàn thành task 1 không”
- **Output summary:** Checked selected endpoints against local backend. Product list and search returned HTTP 200; order history without token returned 401 and with demo user returned 200 with an empty list; admin users without token returned 401 and with demo admin returned 200 with two users and no password field. No data was changed.
- **Human review/correction:** [TODO]

## Further interactions

Add one section per AI interaction. Include the exact prompt, exact or appropriately preserved output, date/time, and your audit decision. Attach tool/session exports if needed to preserve complete logs.
