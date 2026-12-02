# AI Audit Report - Task 1 plan design

> This records the AI interaction in this Codex conversation. Before submission, add any later AI interactions, verify the timestamp shown by your own chat history, and attach the actual prompts/outputs required by the course template. Keep student review and corrections in your own words.

Student ID: 23120102

## Interaction 1

- AI tool: OpenAI Codex (model shown in the client: [fill exact model/version from client])
- Date: 2026-12-01; exact local time: [copy from chat history]
- Prompt / user instruction: “đọc và giải thích yêu cầu của HW05”
- Purpose: Read the attached HW05 instructions and summarize required work.
- AI output summary: Identified three plans (Load/Stress/Spike), a shared end-to-end workflow, CSV data, distinct report views, execution evidence, endurance run, AI analysis, CI proposal, audit report, critique, Git commits, and submission package.
- Human review: kiểm tra và review lại so với thực tế đề bài

## Interaction 2

- AI tool: OpenAI Codex (model shown in the client: [fill exact model/version from client])
- Date: 2026-12-01; exact local time: [copy from chat history]
- Prompt / user instruction: “bây giờ với task đầu tiên, hãy đưa ra 3 file jmx là test plane tương ứng cho Load, Spike, Stress”
- Purpose: Inspect the EShop API and prepare Task 1 files.
- AI output: Prepared three JMeter `.jmx` plans for the same login -> product listing/search -> product detail -> add-to-cart -> checkout flow, a CSV input file, scenario settings, a runbook and report template. It cited the course API spec at https://github.com/ttbhanh/eshop-sut/blob/main/api_specification.md.
- Human review findings to verify: The API specification lists `/api/login`, `/api/products`, `/api/products/:id`, `/api/cart`, `/api/checkout`. Source inspection indicates login lockout implementation may differ from the assignment text and checkout inserts an order without consuming the in-memory cart. Verify against the exact local SUT commit before finalizing the critique.
- Student corrections: đọc lại các test plans và tiến hành tự chạy

## Interaction 3

- AI tool: OpenAI Codex (model shown in the client: [fill exact model/version from client])
- Date: 2026-12-01; exact local time: [copy from chat history]
- Prompt / user instruction: “hướng dẫn cách chạy test plane”
- AI output summary: Agreed to prepare all supportable parts while leaving machine-specific execution proof, hardware screenshots and personal-voice video to the student's real environment; requested student ID and local SUT availability.
- Human review: tự chạy với câu lệnh được prompt và kiểm tra tính đúng đắn

## Interaction 4 - result interpretation

- AI tool: OpenAI Codex (GPT-6)
- Date/time: 2026-12-01, approximately 18:23 local (Asia/Saigon; confirm exact chat timestamp)
- Prompt: "ở task 3 yêu cầu đề xuất kiểm thử liên tục, hãy tạo file md kịch bản đề xuất kèm flowchart nếu cần".
- AI output: docs/task3_continuous_testing.md, docs/task3_continuous_testing.pdf
- Human review required: đọc qua kịch bản và kiểm tra tính khả thi

