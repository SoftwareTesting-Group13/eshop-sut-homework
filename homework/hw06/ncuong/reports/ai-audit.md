# AI Audit Report — HW06

> **Sinh viên:** Dương Nhật Cường — 23120223
> **AI tool:** OpenCode (agent) · model `Big Pickle`
> **Phạm vi log:** toàn bộ phiên làm HW06 từ khi nhận đề đến bước setup Postman (08/12/2026).
> **Giờ ghi nhận:** theo ngày của phiên làm việc; giờ chính xác cần đối chiếu lại lịch sử chat nếu TA yêu cầu.

**Tuyên bố:** I use AI tools for the following tasks: đọc/chuyển đề, phân tích yêu cầu đề và đánh giá FR, lập kế hoạch triển khai, đọc API spec để ghi chú, và tạo khung Postman/CSV cho collection.

---

## AI-HW06-001 — 06/12/2026

**Prompt (nguyên văn):**
> Đọc file @homework/hw06/docs/2026.HW06.API Testing_En.pdf , chuyển file sang markdown dùm t và tóm tắt chi tiết những gì dc yêu cầu trong bài tập + plan t cần triển khai cho homework này.

**Output (tóm tắt):**
- Không đọc trực tiếp được PDF (model không nhận input PDF) → báo lỗi cho người dùng.
- Tạo `homework/hw06/docs/2026.HW06.API Testing_En.md`: bản chuyển 8 trang / 17 mục của đề.
- Tóm tắt yêu cầu: 3 API (Pool A/B/C), ≥35 case/API theo 4 nhóm (partition/state/security/schema), audit, extend ≥5, execute Postman+Newman với header `X-Student-Id`, bug Issues, Postman features, CI 2 runs, Agent Skill, audit/critique/git log.
- Đề xuất plan: chọn 3 API, 8 phase triển khai.

**Human review:** bản Markdown được dùng làm nguồn tham chiếu về sau; đã đối chiếu với đề PDF gốc khi cần.

---

## AI-HW06-002 — 06/12/2026

**Prompt (nguyên văn):**
> Viết plan+ tóm tắt những việc cần làm thành markdown luôn

**Output (tóm tắt):**
- Tạo `docs/HW06_HIEU_DE.md` (giải thích thực dụng) và `docs/HW06_TASK_CHECKLIST.md` (kế hoạch chi tiết: tiến độ, TL;DR điểm, cấu trúc thư mục, 4 prompt AI, audit, execute, CI, skill, git log, phân bổ 10 giờ).

**Human review:** dùng làm checklist cá nhân; các con số thời lượng là gợi ý.

---

## AI-HW06-003 — 06/12/2026

**Prompt (nguyên văn):**
> Viết chi tiết hơn nữa đi m

**Output (tóm tắt):**
- Đọc `backend/server.js`, `backend/database.js`, viết lại 2 file với chi tiết bug đọc từ code (B1–B13), cơ cấu 35 case/API, prompt mẫu, script Postman, CI…

**Human review / hiệu chỉnh:** output này bị người dùng bác ở bước AI-HW06-004 vì lẫn phân tích code vào phần hiểu đề.

---

## AI-HW06-004 — 06/12/2026

**Prompt (nguyên văn):**
> Bạn t chọn fr 4 9 18 rồi ấy, giờ m review t nên chọn fr nào đây m

**Output (tóm tắt):**
- Đề xuất bộ FR-02 login + FR-08 checkout + FR-15 product CRUD; so sánh với bộ 04/09/18; nêu lý do chọn (state/security/setup) và backup.

**Human review:** người dùng chấp nhận tạm thời, sau đó đổi vì trùng thành viên khác.

## AI-HW06-005 — 07/12/2026

**Prompt (nguyên văn):**
> OK chốt 1 10 14 nhé.

**Output (tóm tắt):**
- Cập nhật 2 file docs sang phạm vi FR-01/10/14: dòng đầu, chốt Pool A/B/C, bảng bộ 3, gợi ý extend (register/cancel/category), collection 00-setup→register→cancel→category, CSV `register-data.csv`, env thêm `categoryId`.

**Human review:** phát hiện cách diễn đạt ghi lịch sử "bộ 02/08/15 đã bị lấy" không phù hợp → yêu cầu dọn.

---

## AI-HW06-006 — 07/12/2026

**Prompt (nguyên văn):**
> oK đã chốt 1 10 14 rồi, giờ xem vvaf hướng dẫn t chuẩn bị triển khai các task như thế nào đi m

**Output (tóm tắt):**
- Kiểm tra repo, tạo khung `homework/hw06/ncuong/`: `postman/collection.json` (4 folder + pre-request header), `environment.local.json`, `register-data.csv`, `category-data.csv`, `scripts/seed-hw06.sh`, `scripts/run-newman.sh`, `testcases/template.csv`, `README.md`, backup DB.
- Hướng dẫn 5 task triển khai.

**Human review:** khung dùng làm điểm xuất phát; file CSV/collection cần chỉnh theo kết quả chạy thật.

---

## AI-HW06-007 — 08/12/2026

**Prompt (nguyên văn):**
> Giờ t cần làm gì tiếp theo đây

**Output (tóm tắt):**
- 5 bước tiếp theo: đọc spec 3 API → bật backend → Task 0 Postman (import collection/env, chạy 00-setup, chụp console header) → Task 1 prompt AI cho FR-01 (4 đợt) → ghi ra file testcases.

**Human review:** thực hiện theo; bước 1 được yêu cầu ghi lại thành file.

---

## AI-HW06-008 — 08/12/2026

**Prompt (nguyên văn):**
> Đọc spec 3 API trước (5 phút)
> Mở api_specification.md ở root repo, chỉ đọc 3 phần: POST /api/register, PUT /api/orders/:id/cancel, GET/POST/PUT/DELETE /api/categories.... Ghi nháp input/output/status để sau này không bị AI “đoán bừa”.
>
> Cái này m check r ghi luôn dùm t nhé, ghi sao để về sau m có thể đọc được ấy

**Output (tóm tắt):**
- Đọc `api_specification.md` mục 1.1, 4.6, 3.4; đối chiếu nhanh `backend/server.js`.
- Tạo `homework/hw06/ncuong/reports/api-spec-notes.md`: input/output/status dự kiến cho FR-01, FR-10, FR-14, ghi rõ điểm spec vs code cần verify (register lỗi DB → 500; cancel chặn delivered/canceled → 400, trạng thái khác → 200; GET categories không auth trong code).

**Human review:** các kết luận về code chỉ là ghi chú dự kiến — mọi expected phải verify bằng request thật trước khi chấm verdict.

---

## AI-HW06-009 — 08/12/2026

**Prompt (nguyên văn):**
> import collection ntn v m, improt cái nào ở đâu

**Output (tóm tắt):**
- Hướng dẫn import `environment.local.json` trước (Environments → Import), chọn env `hw06-local`; sau đó import `collection.json` (Collections → Import); kiểm tra pre-request script header cấp collection; chạy 00-setup 1→5.

**Human review:** người dùng import thành công, gửi screenshot xác nhận.

---

## AI-HW06-010 — 08/12/2026

**Prompt (nguyên văn):**
> OK rồi đúng ko m
> [kèm screenshot Postman]

**Output (tóm tắt):**
- Xác nhận đúng: collection `EShop-HW06-23120223 (01-10-14)`, env `hw06-local`, folder `00-setup` đủ 5 request.
- Nhắc bước tiếp: bật backend, chạy 00-setup, chụp console có `X-Student-Id`.

**Human review:** screenshot được lưu làm bằng chứng setup.

---

## AI-HW06-011 — 08/12/2026

**Prompt (nguyên văn):**
> tức là mở backend xong, dô 00-setup và nhấn send từng cái từ 1 -> 5 và mở postman console lên r chụp phải không

**Output (tóm tắt):**
- Xác nhận đúng quy trình 4 bước: bật backend → mở Console → Send lần lượt 5 request → chụp ảnh có `X-Student-Id` lưu vào `evidence/header-console.png`.

**Human review:** dùng làm hướng dẫn thao tác.

---

## AI-HW06-012 — 08/12/2026

**Prompt (nguyên văn):**
> T đã setup xong postman + chụp ảnh + chạy backend, công việc tiếp theo cần làm là gì

**Output (tóm tắt):**
- Kiểm tra `evidence/`: đã có `header-console.png` (523 KB, 08/12 14:30) → Task 0 hoàn tất.
- Xác định việc kế tiếp là Task 1 — Generate cho FR-01 register: 4 đợt prompt riêng (partition → state → security → schema), mục tiêu ≥35 case, lưu vào `testcases/` và ghi prompt/output vào audit log.

**Human review:** chờ người dùng xác nhận bắt đầu Generate FR-01.

---

## AI-HW06-013 — 08/12/2026

**Prompt (nguyên văn):**
> OK nhé, giờ sẽ tiến hành FR01 trước, nhớ tách mỗi FR là 1 folder cho dễ quản lý nhé. Với 4 đợt riêng thì m gửi t câu prompt cho từng đợt đi, làm từng cái r t sẽ review lại từng cái nhé.

**Output (tóm tắt):**
- Tách thư mục test case theo FR: `testcases/FR01-register/`, `testcases/FR10-cancel/`, `testcases/FR14-category/`.
- Đưa prompt đợt 1 (Domain Partitioning) cho `POST /api/register` và sinh 15 case, lưu `testcases/FR01-register/P1-partition.csv`.
- Kiểm tra schema `users` trong `backend/database.js`: không có `UNIQUE`/`NOT NULL` → email trùng, field rỗng/thiếu có thể vẫn trả `200`; ghi nhận để đối chiếu khi audit.

**Human review:** chờ review 15 case đợt 1 trước khi sinh đợt 2 (state).

---

## AI-HW06-014 — 08/12/2026

**Prompt (nguyên văn):**
> Bạn là QA engineer đang thực hiện API Testing theo từng phase và đây là phase 1. Sinh test case cho API POST /api/register của EShop
> (base http://localhost:3000).
>
> Ngữ cảnh:
> - Body JSON: { name, email, password }
> - Spec: thành công 200 + {"message":"User registered successfully","id":<number>}
> - Hãy ghi rõ mỗi expected là "theo chuẩn thông thường", không phải theo code.
>
> Yêu cầu: CHỈ dùng kỹ thuật DOMAIN PARTITIONING
> (không xét state, không xét security, không xét schema response).
> - Phân hoạch từng field name/email/password thành: hợp lệ, rỗng, chỉ khoảng trắng,
>   biên độ dài (255/256), thiếu field, sai kiểu dữ liệu.
> - Mỗi case gồm: TC-ID, Field, Partition, Input JSON, Expected status, Expected body, Lý do.
> - 12–15 case, không trùng ý.

**Output (tóm tắt):**
- Sinh 15 case domain partitioning (5 name, 4 email, 6 password), đúng 7 cột yêu cầu, lưu `testcases/FR01-register/P1-partition.csv`.
- Expected đặt theo chuẩn thông thường (200 cho hợp lệ, 400 cho lỗi validate), không theo code.

**Human review:** chờ người dùng review 15 case trước khi sang phase 2 (state).

---

## AI-HW06-015 — 08/12/2026

**Prompt (nguyên văn):**
> Bạn là QA engineer đang thực hiện API Testing theo từng phase và đây là phase 2. Sinh test case cho API POST /api/register của EShop
> (base http://localhost:3000).
>
> Ngữ cảnh:
> - Body JSON: { name, email, password }
> - Spec: thành công 200 + {"message":"User registered successfully","id":<number>}
> - Hãy ghi rõ mỗi expected là "theo chuẩn thông thường", không phải theo code.
>
> Yêu cầu: CHỈ dùng kỹ thuật STATE TRANSITION
> (không xét partition đơn field, không xét security, không xét schema response).
> - Xét trạng thái tài khoản/email trước và sau mỗi lần đăng ký:
>   email chưa tồn tại → đăng ký lần 1; email đã tồn tại → đăng ký lần 2;
>   đăng ký lặp 2 lần liên tiếp; đăng ký lại sau khi user cùng email đã bị xoá.
> - Mỗi case nêu rõ: trạng thái trước, hành động, trạng thái sau mong đợi.
> - Mỗi case gồm: TC-ID, State before, Action, Input JSON, Expected status, Expected body, Lý do.
> - 3–5 case, không trùng ý.

**Output (tóm tắt):**
- Sinh 5 case state transition cho register (lần 1, trùng email, ghi đè thông tin, gửi lặp 2 lần, đăng ký lại sau khi user bị xoá), lưu `testcases/FR01-register/P2-state.csv`.
- Expected trùng email đặt 409 theo chuẩn thông thường; ghi chú state sau mỗi case.

**Human review:** chờ người dùng review 5 case trước khi sang phase 3 (security).

---

## AI-HW06-016 — 08/12/2026

**Prompt (nguyên văn):**
> Trước khi sang phase 3 thì commit cho HW06 cái nha, để xíu t còn lấy git commit log ấy

**Output (tóm tắt):**
- Stage toàn bộ `homework/hw06` (docs + ncuong) và commit trên nhánh `ncuong` với message `feat(hw06): scaffold workspace, spec notes, AI audit log, FR-01 P1/P2 cases`.
- Không đụng các thay đổi khác ngoài `homework/hw06` (hw03/hw04, database.sqlite…).

**Human review:** chờ người dùng lấy `git log` làm commit log nộp bài.

---

## AI-HW06-017 — 08/12/2026

**Prompt (nguyên văn):**
> OK qua phase 3 đi

**Output (tóm tắt):**
- Gửi prompt phase 3 — Security (SQLi/XSS/JSON injection, mass assignment role, email người khác, lộ thông tin qua error) để người dùng dán lại; chưa sinh case.

**Human review:** chưa có.

---

## AI-HW06-018 — 08/12/2026

**Prompt (nguyên văn):**
> Bạn là QA engineer đang thực hiện API Testing theo từng phase và đây là phase 3. Sinh test case cho API POST /api/register của EShop
> (base http://localhost:3000).
>
> Ngữ cảnh:
> - Body JSON: { name, email, password }
> - Spec: thành công 200 + {"message":"User registered successfully","id":<number>}
> - Hãy ghi rõ mỗi expected là "theo chuẩn thông thường", không phải theo code.
>
> Yêu cầu: CHỈ dùng kỹ thuật SECURITY
> (không xét partition đơn field, không xét state, không xét schema response).
> - Tấn công qua 3 field: SQL injection, XSS/script, JSON/NoSQL injection, ký tự điều khiển.
> - Lạm dụng logic: đăng ký trùng email để chiếm tài khoản, tự gửi thêm field role/role_id
>   (mass assignment), đăng ký bằng email của người khác.
> - Kiểm tra lộ thông tin: thông báo lỗi có lộ SQL/schema/stack trace không;
>   response có phân biệt được email đã tồn tại hay không.
> - Mỗi case gồm: TC-ID, Attack type, Input JSON, Expected status, Expected body, Lý do.
> - 8–10 case, không trùng ý.

**Output (tóm tắt):**
- Sinh 10 case security: SQLi email/name, XSS name, mass assignment `role`/`is_admin`, chiếm tài khoản qua email người khác, gây lỗi DB để dò lộ thông tin, email enumeration, null byte, JSON/NoSQL injection; lưu `testcases/FR01-register/P3-security.csv`.

**Human review:** chờ người dùng review 10 case trước khi sang phase 4 (schema).

---

## AI-HW06-019 — 08/12/2026

**Prompt (nguyên văn):**
> 1. **Generate with AI.** Provide the SUT's API specification to an AI tool and drive it — step by step, not with a single generic prompt — to generate test cases for the API (target **≥ 35 per API**). The cases must cover: **domain partitions** on every parameter (e.g., email format, password complexity, price > 0), **state transitions** (FR-10: pending → confirmed → shipping → delivered, plus cancelation rules), **security** (SEC-01–SEC-07, e.g., SQL injection, IDOR, role escalation), and **schema validation** (the response shape exactly matches the spec).
>
> Ủa cái này có nhất thiết phải tạo ra file csv ko v m

**Output (tóm tắt):**
- Đối chiếu đề: mục 9 (Generate) không bắt CSV; mục 14 (Submission) bắt "Excel test cases and test summary" → bản nộp cuối phải có `.xlsx`.
- Giải thích CSV hiện tại chỉ là file trung gian (dễ diff/git, feed Newman Runner), cuối cùng gộp thành workbook Excel 4 sheet: RawAI / Audit / Extended / Summary.
- Kiểm tra số case FR-01 hiện tại: 15 + 5 + 10 = 30, cần phase 4 thêm ≥5 để đạt ≥35.

**Human review:** chờ người dùng chốt có tiếp tục CSV rồi xuất Excel hay đổi cách lưu.

---

## AI-HW06-020 — 08/12/2026

**Prompt (nguyên văn):**
> Thôi v để đi, qua phase 4 nhé

**Output (tóm tắt):**
- Gửi prompt phase 4 — Schema/Response validation (status, Content-Type, field `message`/`id`, kiểu dữ liệu, cấu trúc lỗi nhất quán) để người dùng dán lại; chưa sinh case.

**Human review:** chưa có.

---

## AI-HW06-021 — 08/12/2026

**Prompt (nguyên văn):**
> Bạn là QA engineer đang thực hiện API Testing theo từng phase và đây là phase 4. Sinh test case cho API POST /api/register của EShop
> (base http://localhost:3000).
>
> Ngữ cảnh:
> - Body JSON: { name, email, password }
> - Spec: thành công 200 + {"message":"User registered successfully","id":<number>}
> - Hãy ghi rõ mỗi expected là "theo chuẩn thông thường" và đối chiếu đúng spec.
>
> Yêu cầu: CHỈ dùng kỹ thuật SCHEMA / RESPONSE VALIDATION
> (không xét partition đơn field, không xét state, không xét security).
> - Response thành công: status 200, Content-Type application/json,
>   đúng 2 field message (string) + id (number), không thừa field lạ,
>   message khớp đúng chuỗi spec.
> - Response lỗi: status 4xx đúng loại (400/409/422), body lỗi có cấu trúc JSON nhất quán,
>   Content-Type application/json (không trả HTML/text).
> - Body JSON sai cú pháp (malformed) cũng phải trả lỗi JSON nhất quán.
> - id trả về phải tương ứng user vừa tạo (đối chiếu được qua API đọc user).
> - Mỗi case gồm: TC-ID, Aspect, Request, Expected status, Expected schema/body, Lý do.
> - 6–8 case, không trùng ý.

**Output (tóm tắt):**
- Sinh 8 case schema/response, lưu `testcases/FR01-register/P4-schema.csv`.
- Tổng FR-01: 15 + 5 + 10 + 8 = **38 case**, đạt mốc ≥35.

**Human review:** chờ review 8 case; nếu ok chuyển sang Audit (chấm VALID/INVALID/INCOMPLETE cho cả 38 case).

---

## AI-HW06-022 — 08/12/2026

**Prompt (nguyên văn):**
> ok commit

**Output (tóm tắt):**
- Commit mốc hoàn tất generate FR-01: thêm `P3-security.csv` (10) + `P4-schema.csv` (8) và cập nhật `ai-audit.md` (AI-HW06-017..022).

**Human review:** chờ người dùng chuyển sang bước Audit.

---

## AI-HW06-023 — 08/12/2026

**Prompt (nguyên văn):**
> Khoan, phần nào xong thì tick + note vô check list dùm t đi

**Output (tóm tắt):**
- Cập nhật `docs/HW06_TASK_CHECKLIST.md`: bảng tiến độ (0 🔄, 1 ✅, 2 ✅, 6 🔄), ghi chú 38 case FR-01.
- Sửa mục 1.2 còn sót nội dung 3 API cũ → đúng FR-01/10/14.
- Tick `header-console.png` + Postman features đã dùng; tách riêng mục còn thiếu (Newman, Runner, mock, monitor).

**Human review:** chờ người dùng kiểm tra checklist rồi sang Audit.

---

## AI-HW06-024 — 08/12/2026

**Prompt (nguyên văn):**
> OK Commit + setup những việc cần làm cho Pool B cho t xem sơ qua thử nhé

**Output (tóm tắt):**
- Commit `ba01da0` — FR-01 audit 38 case + 5 extended case.
- Setup Pool B: `testcases/FR10-cancel/PLAN.md` (bảng dữ liệu seed, 10 probe hành vi thật, phân bổ 12/10/10/8 = 40 case, prompt 4 phase), `scripts/seed-fr10-orders.mjs`, `postman/cancel-data.csv`, thêm biến `orderPending..orderOtherUser` + `userTokenB` vào environment.
- Cập nhật checklist phase 4 → 🔄.

**Human review:** chờ review bản setup trước khi chạy P1.

---

## Ghi chú bổ sung (cần làm trước khi nộp)

- [ ] Điền **giờ chính xác** (HH:MM) cho từng lượt nếu có thể lấy từ lịch sử chat.
- [ ] Append các lượt sắp tới: prompt generate FR-01/10/14, prompt audit, prompt extend, prompt viết report.
- [ ] Xuất PDF: `pandoc reports/ai-audit.md -o reports/ai-audit.pdf`.
