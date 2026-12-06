# AI Audit Report — HW06

I use AI tools for the following tasks,

---

## Interaction 001 — Khảo sát đặc tả hộp đen, khởi tạo cấu trúc thư mục và sinh 20 test cases Bước 1A cho FR-02 (`POST /api/login`)

- **AI Tool:** Antigravity IDE (Gemini 4 Carbon)
- **Date & Time:** 2026-12-06 23:12:22

### User Prompt

> Tôi bắt đầu thực hiện bài tập HW06 (API Testing) trên hệ thống EShop với 3 API: FR-02 (`POST /api/login`), FR-08 (`POST /api/checkout`), và FR-15 (`POST/PUT/DELETE /api/products`).
>
> Hãy thực hiện theo đúng quy trình kiểm thử hộp đen từng bước (KHÔNG đọc mã nguồn `backend/server.js` hay `backend/database.js` trong bước này — chỉ sử dụng tài liệu đặc tả):
>
> 1. Tìm trong toàn bộ repository các file đặc tả yêu cầu chức năng và bảo mật (`api_specification.md`, các file chứa định nghĩa `FR-02`, `FR-08`, `FR-15` và `SEC-01` đến `SEC-07`). Tóm tắt ngắn gọn nội dung của `FR-02`, `FR-08`, `FR-15` và danh sách `SEC-01`–`SEC-07` tìm thấy (nếu file nào không có trong repo, báo rõ).
> 2. Tạo cấu trúc thư mục làm việc gọn gàng tại `api_testing/` gồm: `testcases/`, `postman/`, `reports/`, `ci/` và khởi tạo tệp `docs/AI_Audit_Report_HW06.md` với dòng khai báo bắt buộc ở đầu file:
>    `I use AI tools for the following tasks,`
> 3. Thực hiện **Bước 1A — Sinh test case phần 1 cho API 1 (`FR-02: POST /api/login`)** dựa thuần trên đặc tả, lưu vào `api_testing/testcases/FR02_login_ai_draft.md`:
>    - Tạo **20 test cases** (đánh mã `FR02-TC01` đến `FR02-TC20`) tập trung vào 2 nhóm kỹ thuật:
>      * **Domain Partitions & Boundary Values** (~15 cases): phân hoạch hợp lệ/không hợp lệ cho `email` (định dạng, hoa/thường, khoảng trắng, rỗng, thiếu trường, kiểu số/null, quá dài), `password` (đúng, sai, rỗng, thiếu trường, sai kiểu dữ liệu), và cấu trúc request (body rỗng, JSON lỗi cú pháp, thiếu `Content-Type`, dư trường lạ).
>      * **Schema Validation** (~5 cases): kiểm tra chính xác cấu trúc JSON trả về khi `200 OK` (kiểu dữ liệu `token` chuẩn JWT 3 phần, cấu trúc object `user`, các trường bắt buộc/cấm lộ) và cấu trúc JSON lỗi (`400`/`401`).
>    - Trình bày dạng bảng Markdown gồm đủ các cột: `TC_ID`, `Category`, `Test_Title`, `Precondition`, `Request_Method_URL`, `Headers`, `Request_Body`, `Expected_Status`, `Expected_Response_Schema_Or_Rule`.

### AI Output

1. **Kết quả rà soát tài liệu đặc tả trong repository (tuân thủ hộp đen, không đọc `backend/server.js` và `backend/database.js`):**
   - **Trên cây thư mục hiện tại (`HEAD`):**
     - Có `api_specification.md` (đặc tả endpoint, request body mẫu và phản hồi cơ bản cho các API của EShop tại `http://localhost:3000`), `setup_guide.md`, và đề bài `2026.HW06.API Testing_En.pdf`.
     - **Lưu ý thiếu/ghi đè trên `HEAD`:** File `api_specification.md` **không** chứa bảng `SEC-01`–`SEC-07` hay chi tiết ràng buộc nghiệp vụ `FR-xx`; còn file `README.md` gốc chứa *Đặc tả Yêu cầu Hệ thống (SRS v2.0)* đã bị ghi đè ở commit `3759180` bởi báo cáo tổng kết HW05.
   - **Trong lịch sử Git của chính repository (`git show 85af3ba:README.md`):** Tìm thấy đầy đủ nguyên bản *Đặc tả Yêu cầu Hệ thống (SRS v2.0)* định nghĩa toàn bộ `FR-01`–`FR-24` và `SEC-01`–`SEC-07`:
     - **`FR-02` (`POST /api/login` — Đăng nhập & Khóa tài khoản):** Nhập `email` (định dạng hợp lệ `user@domain.com`) và `password`; mỗi lần sai tăng bộ đếm đúng `+1`; sai liên tiếp từ **3 lần trở lên** tạm khóa tài khoản **30 giây** và trả thông báo lỗi chung không lộ chi tiết nguyên nhân; đăng nhập đúng trả `200 OK` gồm chuỗi JWT `token` và object `user`.
     - **`FR-08` (`POST /api/checkout` — Thanh toán, liên đới `FR-10`):** Yêu cầu người dùng đã đăng nhập (`Authorization: Bearer <token>`); backend phải tự tính lại tổng tiền từ giỏ hàng và **không chấp nhận** `total_amount` do client gửi lên; sau khi đặt hàng thành công (đơn khởi tạo ở `pending` theo `FR-10`), giỏ hàng được xóa.
     - **`FR-15` (`POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` — Quản lý Sản phẩm CRUD, liên đới `FR-12`):** Yêu cầu JWT hợp lệ có `role = 'admin'`; ràng buộc `name` bắt buộc (tối đa 255 ký tự), `price` bắt buộc > 0, `category_id` bắt buộc thuộc danh mục sẵn có; khi `PUT` sửa 1 sản phẩm không làm ảnh hưởng sản phẩm khác.
     - **Danh sách `SEC-01` – `SEC-07`:** `SEC-01` (không lưu/lộ mật khẩu plaintext), `SEC-02` (API bảo mật bắt buộc JWT hợp lệ), `SEC-03` (API Admin bắt buộc kiểm tra `role = 'admin'` trong token), `SEC-04` (escape dữ liệu user hiển thị UI, chống XSS), `SEC-05` (truy vấn CSDL dùng Parameterized Query, chống SQLi), `SEC-06` (cập nhật hồ sơ không cho client đổi `role`), `SEC-07` (OTP reset mật khẩu tối thiểu 6 chữ số, có hạn dùng và vô hiệu hóa sau khi dùng).
2. **Khởi tạo cấu trúc thư mục & Audit Report:**
   - Đã tạo các thư mục: `api_testing/testcases/`, `api_testing/postman/`, `api_testing/reports/`, `api_testing/ci/`.
   - Đã khởi tạo `docs/AI_Audit_Report_HW06.md` với dòng khai báo bắt buộc `I use AI tools for the following tasks,`.
3. **Sinh bản nháp Bước 1A (`api_testing/testcases/FR02_login_ai_draft.md`):**
   - Đã tạo bảng Markdown **20 test cases (`FR02-TC01` – `FR02-TC20`)** đủ 9 cột yêu cầu:
     - **Domain Partitions & Boundary Values (`FR02-TC01` – `FR02-TC16`, 16 cases):** Bao phủ đăng nhập chuẩn hợp lệ (`TC01`), `email` sai định dạng (`TC02`), hoa/thường (`TC03`), khoảng trắng đầu/cuối (`TC04`), rỗng (`TC05`), thiếu trường (`TC06`), kiểu `null`/số (`TC07`), vượt biên > 254 ký tự (`TC08`), `password` sai lần 1 (`TC09`), rỗng (`TC10`), thiếu trường (`TC11`), kiểu số (`TC12`), body rỗng `{}` (`TC13`), JSON lỗi cú pháp (`TC14`), thiếu header `Content-Type` (`TC15`), dư trường lạ trong body (`TC16`).
     - **Schema Validation (`FR02-TC17` – `FR02-TC20`, 4 cases):** Kiểm tra cấu trúc JWT 3 phần `header.payload.signature` (`TC17`), cấu trúc object `user` và các trường bắt buộc/cấm lộ như `password`, `login_attempts`, `locked_until` (`TC18`), schema JSON lỗi `400 Bad Request` (`TC19`), và schema JSON lỗi `401 Unauthorized` kèm quy tắc thông báo đồng nhất chống dò tài khoản (`TC20`).
   - Ghi chú rõ 4 điểm đặc tả chưa quy định tường minh để phục vụ bước Human Audit tiếp theo.

---

## Interaction 002 — Sinh tiếp 20 test cases Bước 1B (`FR02-TC21` – `FR02-TC40`: State Transitions & Security) cho FR-02 (`POST /api/login`)

- **AI Tool:** Antigravity IDE (Gemini 4 Carbon)
- **Date & Time:** 2026-12-06 23:23:12

### User Prompt

> Tiếp tục quy trình kiểm thử hộp đen thuần đặc tả cho API 1 (`FR-02: POST /api/login`). Vẫn TUYỆT ĐỐI KHÔNG đọc mã nguồn `backend/server.js` hay `backend/database.js` ở bước này — chỉ sử dụng `api_specification.md` và SRS gốc (`FR-02`, `SEC-01` đến `SEC-07`).
>
> Thực hiện **Bước 1B — Nối tiếp 20 test cases (`FR02-TC21` đến `FR02-TC40`)** vào cuối file `api_testing/testcases/FR02_login_ai_draft.md` (giữ nguyên định dạng bảng 9 cột của Bước 1A, giữ nguyên header `X-Student-Id: {{StudentID}}`), phủ trọn 2 nhóm kỹ thuật còn lại:
>
> 1. **State Transitions — Vòng đời Account Lockout** (`FR02-TC21` – `FR02-TC28`, 8 test cases):
>    - Chuỗi chuyển trạng thái chi tiết theo đặc tả `FR-02`:
>      * Trạng thái bình thường → sai lần 1 (`401`) → sai lần 2 (`401`) → đăng nhập đúng trước ngưỡng khóa (`200`, kiểm tra reset bộ đếm về 0).
>      * Chuỗi sai liên tiếp đạt ngưỡng khóa (`3 lần sai` theo đặc tả) → tài khoản chuyển sang trạng thái `LOCKED`.
>      * Thử đăng nhập bằng **mật khẩu ĐÚNG** khi tài khoản đang ở trạng thái `LOCKED` (phải bị từ chối `403`/`423`/`429`).
>      * Thử đăng nhập bằng **mật khẩu SAI** khi tài khoản đang ở trạng thái `LOCKED` (xác nhận không làm lỗi server và vẫn giữ trạng thái khóa).
>      * Kiểm tra cô lập trạng thái giữa các tài khoản: Tài khoản A bị khóa nhưng tài khoản B vẫn đăng nhập bình thường (`200 OK`).
>      * Chuyển trạng thái sau khi hết thời gian khóa (ví dụ sau 3 phút / 180s theo SRS): tài khoản tự mở khóa và đăng nhập đúng thành công (`200 OK`).
>      * Đăng nhập thành công với tài khoản có vai trò `admin` (kiểm tra chuyển trạng thái phiên làm việc & `role = admin` trong response).
>
> 2. **Security — Kiểm thử bảo mật bám sát `SEC-01` đến `SEC-07`** (`FR02-TC29` – `FR02-TC40`, 12 test cases):
>    - Phải ghi rõ mã `SEC-0x` tương ứng vào cột `Category` hoặc `Test_Title`:
>      * **SQL Injection (`SEC-04`):** Payload cổ điển `' OR '1'='1' --` trong `email`, `' OR 1=1 --` trong `password`, payload `admin@eshop.com' --`, và payload `UNION SELECT` / stacked query `'; DROP TABLE users; --` (kỳ vọng từ chối an toàn `400`/`401`, không bypass đăng nhập, không lỗi `500` hay lộ lỗi SQLite).
>      * **NoSQL / JSON Object Injection:** Truyền object thay chuỗi như `{"email": {"$ne": null}, "password": {"$ne": null}}`.
>      * **XSS payload lưu trữ/phản chiếu:** Payload `<script>alert(1)</script>` trong `email` (đảm bảo response JSON an toàn, không phản chiếu thô gây thực thi).
>      * **JWT Security (`SEC-02`/`SEC-03`):** Kiểm tra token trả về có claim `exp` (hạn sử dụng hợp lý), không chứa mật khẩu trong payload Base64, và xác minh token trả về thực sự dùng được ở API có bảo vệ (`GET /api/users/me`) nhưng token user thường không gọi được API Admin.
>      * **Password exposure & Brute-force (`SEC-01`/`SEC-06`):** Kiểm tra response lỗi và response `200` không lộ mật khẩu/hash; kiểm tra gửi request sai liên tục tốc độ cao (brute-force) có bị chặn bởi lockout/rate-limit.
>      * **HTTP Method & Header Security:** Gửi sai phương thức `GET /api/login` hoặc `PUT /api/login` (phải trả `404`/`405`, không lọt xử lý); truyền thông tin đăng nhập qua query string `POST /api/login?email=...&password=...` (không được chấp nhận credentials trên URL).
>
> 3. Cuối file, cập nhật thống kê nhanh số lượng test cases theo từng nhóm (tổng đúng 40 cases).

### AI Output

1. **Tuân thủ hộp đen thuần đặc tả:** Tiếp tục không đọc `backend/server.js` hay `backend/database.js`; đối chiếu trực tiếp `api_specification.md` (Mục 1.2) và SRS gốc `85af3ba:README.md` (`FR-02`, `FR-12`, Mục 9 `SEC-01`–`SEC-07`).
2. **Nối tiếp 20 test cases (`FR02-TC21` – `FR02-TC40`) vào bảng 9 cột trong `api_testing/testcases/FR02_login_ai_draft.md`:**
   - **State Transitions — Vòng đời Account Lockout (`FR02-TC21` – `FR02-TC28`, 8 cases):**
     - `FR02-TC21`: `ACTIVE (0)` → sai lần 1 (`401`) → sai lần 2 (`401`), bộ đếm tăng đúng `+1` mỗi lần và chưa bị khóa ở lần thứ 2.
     - `FR02-TC22`: Đăng nhập đúng sau 2 lần sai (`attempts = 2 → 0`), trả `200 OK` và xác minh bộ đếm được reset về `0`.
     - `FR02-TC23`: Chuỗi sai liên tiếp 3 lần (`0 → 1 → 2 → 3`), tài khoản chuyển sang trạng thái `LOCKED` theo `FR-02`.
     - `FR02-TC24`: Thử đăng nhập bằng **mật khẩu ĐÚNG** khi đang `LOCKED` → bắt buộc từ chối (`403`/`423`/`429`), không cấp JWT.
     - `FR02-TC25`: Thử đăng nhập bằng **mật khẩu SAI** khi đang `LOCKED` → tiếp tục từ chối an toàn, giữ nguyên trạng thái khóa, không lỗi `500`.
     - `FR02-TC26`: Cô lập trạng thái giữa các tài khoản (Tài khoản A `LOCKED`, Tài khoản B `ACTIVE` vẫn đăng nhập `200 OK`).
     - `FR02-TC27`: Tự động mở khóa (`LOCKED` → `ACTIVE`) sau khi hết thời gian tạm khóa theo SRS (`> 30 giây` ở môi trường demo trong SRS `FR-02`), đăng nhập đúng trả `200 OK`.
     - `FR02-TC28`: Đăng nhập tài khoản `admin@eshop.com`, khởi tạo phiên quản trị với `user.role = "admin"` và claim `role = "admin"` trong JWT.
   - **Security — Kiểm thử bảo mật theo `SEC-01` – `SEC-07` (`FR02-TC29` – `FR02-TC40`, 12 cases):**
     - *Lưu ý đối chiếu mã `SEC` chuẩn theo SRS Mục 9:* Trong SRS gốc, chống SQL Injection (Parameterized Query) là **`SEC-05`** và chống XSS (escape dữ liệu hiển thị) là **`SEC-04`** — đã gắn đúng nhãn chuẩn SRS trong bảng.
     - `FR02-TC29` – `FR02-TC32` (`SEC-05`): 4 kịch bản SQL Injection (`' OR '1'='1' --` trong `email`, `' OR 1=1 --` trong `password`, `admin@eshop.com' --`, và `UNION SELECT` + Stacked Query `'; DROP TABLE users; --`).
     - `FR02-TC33` (`SEC-05`): NoSQL / JSON Object Injection với `{"email": {"$ne": null}, "password": {"$ne": null}}`.
     - `FR02-TC34` (`SEC-04`): XSS lưu trữ/phản chiếu với `<script>alert(1)</script>` trong `email` (đảm bảo `Content-Type: application/json`, không phản chiếu thô).
     - `FR02-TC35` – `FR02-TC37` (`SEC-01`, `SEC-02`, `SEC-03`, `SEC-06`): Kiểm tra JWT có `exp` hợp lý & không chứa mật khẩu trong Base64 payload (`TC35`); xác minh token dùng được trên `GET /api/users/me` và bị chặn nếu sửa chữ ký (`TC36`); xác minh token user thường bị chặn `403` khi gọi API Admin `GET /api/admin/users` (`TC37`).
     - `FR02-TC38` (`SEC-01`, `FR-02`): Chống lộ mật khẩu/hash trên mọi phản hồi `200`/`4xx` và chặn tấn công Brute-force tốc độ cao.
     - `FR02-TC39` – `FR02-TC40` (`SEC-02`, `SEC-01`): Từ chối sai HTTP method `GET`/`PUT /api/login` (`404`/`405`) (`TC39`) và từ chối truyền `email`/`password` qua URL query string (`TC40`).
3. **Cập nhật bảng thống kê cuối file `FR02_login_ai_draft.md`:** Tổng cộng **40 test cases** (`16` Domain Partitions & Boundary Values + `4` Schema Validation + `8` State Transitions + `12` Security = `40` cases, vượt mốc yêu cầu `≥ 35 cases/API`).

---

## Interaction 003 — Thực hiện Bước 2: Audit (Human Review) và hiệu chỉnh 40 test cases FR-02 (`POST /api/login`)

- **AI Tool:** Antigravity IDE (Gemini 4 Carbon)
- **Date & Time:** 2026-12-06 23:37:08

### User Prompt

> Thực hiện **Bước 2 — Audit (Human Review)** cho toàn bộ 40 test cases trong `api_testing/testcases/FR02_login_ai_draft.md`.
>
> Bây giờ bạn ĐƯỢC PHÉP đọc mã nguồn `backend/server.js` (phần `POST /api/login`, `POST /api/register`, JWT middleware) và `backend/database.js` để xác minh:
> - Danh sách tài khoản seed mặc định (đặc biệt mật khẩu thực tế của `admin@eshop.com` và `test@eshop.com`).
> - Tên khóa JSON trả về khi thành công (`token`, các trường trong `user`) và khi lỗi (`error` hay `message`).
> - Quy tắc xử lý thực tế của `POST /api/login` (cách kiểm tra đầu vào, so sánh mật khẩu, logic khóa tài khoản `login_attempts` / `locked_until`, mã HTTP trả về, cấu trúc JWT).
>
> Yêu cầu tạo tệp `api_testing/testcases/FR02_login_audited.md` với quy tắc nghiêm ngặt sau:
> 1. **Tóm tắt đối chiếu Spec vs. Implementation** (1 bảng ngắn 5–7 dòng ở đầu file): chỉ rõ đâu là chi tiết đặc tả không quy định cần chốt theo Implementation (ví dụ tên key `error` vs `message`, mật khẩu seed), và đâu là **sai lệch/lỗi thật của SUT so với SRS/Security** (ví dụ: khóa sớm sau 2 lần sai thay vì 3 lần, thời gian khóa 180s vs 30s, JWT thiếu `exp`, mật khẩu lưu plaintext...).
> 2. **Bảng Audit đầy đủ cho từng test case từ `FR02-TC01` đến `FR02-TC40`:**
>    - Gắn đúng 1 nhãn: **`VALID`** | **`INVALID`** | **`INCOMPLETE`** cho **từng** test case kèm cột `Audit_Reasoning` (giải thích cụ thể bằng tiếng Việt) và cột `Corrected_Spec` (cách sửa dứt khoát cho mọi case `INVALID` hoặc `INCOMPLETE`).
>    - Phải phản ánh đúng các lỗi phát hiện qua Human Review:
>      * Gắn `INVALID` cho các case giả định sai công nghệ/dữ liệu hoặc thiết kế sai mục tiêu (như `FR02-TC03`, `FR02-TC12`, `FR02-TC16`, `FR02-TC28`, `FR02-TC38` — kiểm tra kỹ và gắn chuẩn xác cho các case tương tự).
>      * Gắn `INCOMPLETE` cho các case có kỳ vọng nước đôi (`400/401`, `400/200`, `403/423/429`), thiếu bước đăng ký tài khoản test (`POST /api/register`) ở Precondition, thiếu payload cụ thể (`TC08`), hoặc gộp nhiều request/giá trị vào một dòng (`TC07`, `TC20`, `TC27`, `TC32`, `TC36`, `TC37`, `TC39`...).
>    - **Nguyên tắc vàng khi hiệu chỉnh (`Corrected_Spec`):**
>      * Chốt mã HTTP và khóa JSON lỗi đơn trị để viết script Postman/Newman chạy được.
>      * Bổ sung Precondition dùng tài khoản có sẵn hoặc tạo mới bằng `POST /api/register` trước khi test lockout/wrong-pass để bộ test tự chạy độc lập (self-contained).
>      * **KHÔNG bẻ cong Expected Result theo lỗi của SUT:** những điểm SUT sai SRS/bảo mật (ví dụ `TC22` nhập đúng sau 2 lần sai phải trả `200 OK`, `TC35` JWT phải có `exp`, `TC02`/`TC05`/`TC10`/`TC12` validation đầu vào...) giữ nguyên kỳ vọng chuẩn theo SRS/bảo mật và ghi chú `[Expected FAIL on current SUT -> Potential Bug]` để đối chiếu khi chạy Newman.
> 3. Cuối file, thêm **Bảng thống kê kết quả Audit** (số lượng và tỷ lệ `VALID`, `INVALID`, `INCOMPLETE` trên tổng 40 cases).

### AI Output

1. **Đối chiếu mã nguồn thực tế (`backend/database.js`, `backend/server.js`, `backend/package.json`) với Spec:**
   - **Chi tiết đặc tả bỏ ngỏ được chốt theo Implementation:**
     - Seed users (`database.js:92–93`): `admin@eshop.com` / `Admin123!` (`role = 'admin'`) và `test@eshop.com` / `Test1234!` (`role = 'user'`; xác nhận `admin123` trong `setup_guide.md` là sai lệch tài liệu).
     - Phản hồi `200 OK` (`server.js:52`): `{ message: "Login successful", token, user }`.
     - Phản hồi lỗi (`server.js:36,38,43,63,103,106`): dùng thống nhất khóa **`error`**; mã HTTP khi đang khóa là **`403 Forbidden`** (`{"error": "Tài khoản đã bị khóa. Vui lòng thử lại sau."}`), sai chữ ký JWT trả `403`, sai method `GET /api/login` trả `404`.
   - **Các lỗi thật của SUT phát hiện so với SRS/Security (giữ nguyên kỳ vọng chuẩn trong test cases):**
     - **Thiếu hoàn toàn Input Validation (`server.js:33–38`):** Rỗng/thiếu trường/sai định dạng/sai kiểu số đều lọt xuống SQL trả `401` thay vì `400`; truyền Object `{"$ne": null}` vào `sqlite3` trả **`500`**; bỏ `Content-Type` trên `express@5.2.1` để `req.body === undefined` làm `server.js:33` văng `TypeError` trả **`500`**.
     - **Sai logic Account Lockout (`server.js:54–58` vs `FR-02`):** Cộng `user.login_attempts + 2` (khóa sớm ngay sau **2 lần sai** thay vì 3 lần) và khóa **180 giây** (`180000ms`) thay vì **30 giây** theo SRS.
     - **Vi phạm `SEC-01` (`database.js:54`, `server.js:35,46,52`):** Lưu mật khẩu plaintext, so sánh `===`, và trả nguyên `SELECT * FROM users` làm lộ `password` rõ cùng `login_attempts`, `locked_until`, `reset_token` trong JSON `200 OK`.
     - **Vi phạm `SEC-02` & `SEC-03` (`server.js:51,494`):** `jwt.sign` thiếu `expiresIn` (`exp`), khóa bí mật cứng yếu; `GET /api/admin/users` thiếu kiểm tra `req.user.role === 'admin'`.
2. **Kết quả Audit 40 test cases lưu tại `api_testing/testcases/FR02_login_audited.md`:**
   - **`VALID`: 11 cases (`27.5%`)** — `TC01`, `TC02`, `TC05`, `TC06`, `TC13`, `TC14`, `TC17`, `TC18`, `TC33`, `TC35`, `TC40`.
   - **`INVALID`: 5 cases (`12.5%`)** — `TC03` (suy diễn chuẩn hóa hoa/thường không có trong SRS), `TC12` (ảo giác công nghệ `bcrypt.compare` + dùng chung `test@eshop.com`), `TC16` (kỳ vọng tự mâu thuẫn `200` vs `400` + sai giá trị `role = 'customer'`), `TC28` (phân loại nhầm vào `State Transitions` + chưa chốt seed password), `TC38` (trộn lẫn kiểm tra lộ mật khẩu trùng `TC18` với kịch bản brute-force dùng chuỗi giả không chạy được).
   - **`INCOMPLETE`: 24 cases (`60.0%`)** — `TC04`, `TC07`–`TC11`, `TC15`, `TC19`–`TC27`, `TC29`–`TC32`, `TC34`, `TC36`, `TC37`, `TC39` (kỳ vọng nước đôi, thiếu bước tạo/cô lập tài khoản test qua `POST /api/register` làm khóa dây chuyền `test@eshop.com` ở `TC10`–`TC11`, dùng placeholder ở `TC08`, gộp nhiều requests trong 1 dòng, và câu `UNION SELECT` ở `TC32` chỉ có 6 cột thay vì 10 cột của bảng `users`).
   - Toàn bộ 29 cases `INVALID` + `INCOMPLETE` đã được hiệu chỉnh dứt khoát tại cột `Corrected_Spec` (đơn trị mã HTTP & key `error`, tự lập dữ liệu bằng `POST /api/register`, không bẻ cong kỳ vọng theo lỗi của SUT).

---

## Interaction 004 — Thực hiện Bước 3: Mở rộng 6 test cases chuyên sâu (`FR02-TC41` – `FR02-TC46`) và hợp nhất bộ 46 test cases hoàn chỉnh cho FR-02

- **AI Tool:** Antigravity IDE (Gemini 4 Carbon)
- **Date & Time:** 2026-12-06 23:47:49

### User Prompt

> Thực hiện **Bước 3 — Extend (Mở rộng test cases do sinh viên tự thiết kế mà AI bỏ sót)** cho API 1 (`FR-02: POST /api/login`), dựa trên kết quả Audit tại `api_testing/testcases/FR02_login_audited.md` và đối chiếu `backend/server.js` / `backend/database.js`.
>
> 1. Tạo tệp `api_testing/testcases/FR02_login_extended.md` chứa **6 test cases mở rộng (`FR02-TC41` đến `FR02-TC46`)** tập trung vào Security và State Transitions mà bản nháp AI hoàn toàn bỏ sót:
>    - **`FR02-TC41` [Security — `SEC-02` JWT Algorithm `none` & Forged Role]:** Dùng token giả mạo tự tạo trong Pre-request với header `{"alg":"none","typ":"JWT"}` và payload `{"id":1,"role":"admin"}` (phần chữ ký rỗng) gọi `GET /api/users/me` hoặc `POST /api/products` — xác minh server từ chối `403 Forbidden`, không chấp nhận token không chữ ký.
>    - **`FR02-TC42` [Security — `SEC-05` Schema-Matched 10-Column `UNION SELECT` SQLi]:** Khắc phục lỗi bản nháp AI (`TC32` chỉ truyền 6 cột) bằng payload `UNION SELECT` khớp chính xác 10 cột của bảng `users` trong `database.js` (`id, name, email, password, role, shipping_address, phone, login_attempts, locked_until, reset_token`) vào trường `email` — kỳ vọng `401 Unauthorized`, không bypass và không lỗi `500`.
>    - **`FR02-TC43` [State Transitions — Cross-Feature `FR-02` ↔ `FR-03` (Lockout + Reset Password)]:** Tự đăng ký tài khoản mới → làm sai 3 lần để đưa vào trạng thái `LOCKED` → thực hiện `POST /api/forgot-password` lấy `resetToken` → gọi `POST /api/reset-password` đổi mật khẩu mới → thử `POST /api/login` bằng mật khẩu mới ngay lập tức. Xác minh trạng thái chuyển đổi giữa Reset Password và Account Lockout (đối chiếu thực tế trong `server.js` xem `reset-password` có reset `login_attempts`/`locked_until` hay vẫn bị kẹt khóa `403`, giữ kỳ vọng rõ ràng theo nghiệp vụ và ghi chú nếu là Potential Bug).
>    - **`FR02-TC44` [State Transitions & Concurrency — TOCTOU Race Condition dưới yêu cầu song song]:** Tự đăng ký tài khoản mới → dùng `pm.sendRequest` bắn đồng thời 5 request `POST /api/login` sai mật khẩu song song rồi kiểm tra tổng số phản hồi `401` so với ngưỡng khóa tối đa (`<= 3` theo SRS hoặc `<= 2` theo logic hiện tại) — chứng minh lỗ hổng `SELECT` rồi `UPDATE` không nguyên tử cho phép nhiều request vượt ngưỡng trước khi `locked_until` kịp ghi.
>    - **`FR02-TC45` [State Transitions & Security — `SEC-02` Hiệu lực JWT cũ sau khi tài khoản bị `LOCKED`]:** Tự đăng ký tài khoản mới → đăng nhập thành công lấy `active_token` → cố ý đăng nhập sai 3 lần để khóa tài khoản (`LOCKED`) → dùng lại `active_token` cũ gọi `GET /api/users/me`. Kiểm tra rủi ro bảo mật: vì JWT là stateless không có cơ chế kiểm tra trạng thái `locked_until` trong `authenticateToken`, token cũ vẫn truy cập được tài nguyên dù tài khoản đã bị khóa (ghi chú rõ `[Expected FAIL / Security Design Gap]` nếu đặt chuẩn bảo mật yêu cầu thu hồi quyền truy cập khi tài khoản bị khóa).
>    - **`FR02-TC46` [Security — Null-Byte Injection & JSON Prototype Pollution (`__proto__`)]:** Gửi payload chứa khóa đặc biệt của Node.js/Express `{"__proto__": {"role": "admin"}, "email": "test@eshop.com\u0000", "password": "Test1234!"}` — kỳ vọng từ chối an toàn (`400`/`401` đơn trị), không làm ô nhiễm prototype của tiến trình Node.js và không trả `500`.
>
> 2. Định dạng bảng cho 6 test cases gồm đầy đủ các cột: `TC_ID`, `Category`, `Test_Title`, `Precondition`, `Request_Method_URL`, `Headers`, `Request_Body`, `Expected_Status`, `Expected_Response_Schema_Or_Rule`, **`Why_AI_Missed_It`** (phân loại rõ nguyên nhân: *Prompt Quality*, *Model Limitations*, hay *API/Implementation Characteristics* và giải thích cụ thể).
>
> 3. Tạo thêm file tổng hợp **`api_testing/testcases/FR02_login_final.md`** hợp nhất toàn bộ **46 test cases sẵn sàng thực thi** (40 cases đã hiệu chỉnh từ `FR02_login_audited.md` + 6 cases mở rộng `FR02-TC41`–`TC46`, bổ sung cột `Source`: `AI-Generated` / `Human-Extended` và `Audit_Label`) để dùng trực tiếp cho bước tạo Postman Collection và xuất Excel sau này.

### AI Output

1. **Tạo tệp `api_testing/testcases/FR02_login_extended.md` (6 test cases `FR02-TC41` – `FR02-TC46` kèm cột `Why_AI_Missed_It`):**
   - `FR02-TC41` (`Security — SEC-02/SEC-03`): Token giả mạo `alg: "none"` với chữ ký rỗng và `{"id":1,"role":"admin"}` gọi `GET /api/users/me` → kỳ vọng `403 Forbidden` (*Prompt Quality & Model Limitations*).
   - `FR02-TC42` (`Security — SEC-05`): `UNION SELECT` khớp chính xác thứ tự **10 cột** của bảng `users` trong `database.js:50–61` `(id, name, email, password, role, login_attempts, locked_until, reset_token, shipping_address, phone)` → kỳ vọng `401 Unauthorized` (*API/Implementation Characteristics*).
   - `FR02-TC43` (`State Transitions — FR-02 ↔ FR-03`): Tài khoản đang `LOCKED` thực hiện `POST /api/forgot-password` + `POST /api/reset-password` thành công rồi đăng nhập bằng mật khẩu mới → kỳ vọng chuẩn nghiệp vụ `200 OK`, phát hiện lỗi thật tại `server.js:90` quên xóa `login_attempts`/`locked_until` khiến user vẫn bị kẹt khóa `403` (*Prompt Quality & Model Limitations*).
   - `FR02-TC44` (`State Transitions & Concurrency — FR-02`): Bắn đồng thời 5 requests sai mật khẩu qua `Promise.all` (`pm.sendRequest`) → kiểm tra `count_401 <= 3`, phát hiện lỗ hổng TOCTOU Race Condition do `SELECT` tách rời `UPDATE` tại `server.js:35–62` (*API/Implementation Characteristics & Model Limitations*).
   - `FR02-TC45` (`State Transitions & Security — SEC-02`): Kiểm tra thu hồi phiên đối với `active_token` đã cấp trước khi tài khoản chuyển sang `LOCKED` khi gọi `GET /api/users/me` → kỳ vọng `403 Forbidden`, phát hiện lỗ hổng thiết kế tại `authenticateToken` (`server.js:100–110`) vẫn trả `200 OK` (*API/Implementation Characteristics & Model Limitations*).
   - `FR02-TC46` (`Security — SEC-05 & Node.js Runtime`): Gửi `{"__proto__": {"role": "admin"}, "email": "test@eshop.com\u0000", "password": "Test1234!"}` → kỳ vọng đơn trị `400 Bad Request` và không làm ô nhiễm `Object.prototype.role` (*Prompt Quality & API/Implementation Characteristics*).
2. **Tạo tệp hợp nhất `api_testing/testcases/FR02_login_final.md` (46 test cases sẵn sàng thực thi):**
   - Hợp nhất 40 cases `AI-Generated` đã chuẩn hóa từ `FR02_login_audited.md` (`11 VALID`, `5 INVALID (Fixed)`, `24 INCOMPLETE (Fixed)`) cùng 6 cases `Human-Extended` (`FR02-TC41` – `FR02-TC46`) trong một bảng thống nhất 11 cột (`TC_ID`, `Source`, `Audit_Label`, `Category`, `Test_Title`, `Precondition`, `Request_Method_URL`, `Headers`, `Request_Body`, `Expected_Status`, `Expected_Response_Schema_Or_Rule`).
