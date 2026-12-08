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

---

## Interaction 005 — Thực hiện Bước 4: Xây dựng Postman Collection, Environment và thực thi Newman 46 test cases cho FR-02 (`POST /api/login`)

- **AI Tool:** Antigravity IDE (Gemini 4 Carbon)
- **Date & Time:** 2026-12-07 00:25:29

### User Prompt

> Thực hiện **Bước 4 — Execute (Tạo Postman Collection, Environment & Chạy Newman)** cho API 1 (`FR-02: POST /api/login`) dựa trên đầy đủ 46 test cases trong `api_testing/testcases/FR02_login_final.md`.
>
> Yêu cầu kỹ thuật bắt buộc:
> 1. Tạo file Environment tại `api_testing/postman/EShop_Local.postman_environment.json` chứa các biến:
>    - `baseUrl`: `http://localhost:3000`
>    - `StudentID`: `23120273`
>    - `userEmail`: `test@eshop.com`, `userPassword`: `Test1234!`
>    - `adminEmail`: `admin@eshop.com`, `adminPassword`: `Admin123!`
>
> 2. Tạo file Postman Collection v2.1 chuẩn tại `api_testing/postman/EShop_HW06_23120273.postman_collection.json`:
>    - **Collection-level Pre-request Script** (áp dụng cho MỌI request trong collection):
>      * Tự động gắn header `X-Student-Id` bằng giá trị `{{StudentID}}` (`pm.request.headers.upsert({ key: 'X-Student-Id', value: pm.environment.get('StudentID') || '23120273' })`).
>      * In log rõ ràng ra Console: `console.log('[HW06-Student-Header]', pm.info.requestName, '| X-Student-Id =', pm.request.headers.get('X-Student-Id'));` (phục vụ chụp ảnh bằng chứng Anti-AI-Cheat trên Postman Console).
>      * Khởi tạo biến `run_id` duy nhất cho lượt chạy nếu chưa có (`Date.now()`) để mọi email đăng ký động (`*_{{run_id}}@eshop.com`) không bị trùng khi chạy lặp.
>    - Tạo thư mục con `01 - FR-02 Login (POST /api/login)` chứa đầy đủ **46 requests** tương ứng chính xác từ `FR02-TC01` đến `FR02-TC46` trong `FR02_login_final.md` (mỗi request có Pre-request Script tạo dữ liệu cô lập qua `pm.sendRequest` tới `POST /api/register` khi cần, và Test Script `pm.test(...)` bám sát cột `Expected_Status` & `Expected_Response_Schema_Or_Rule` — KHÔNG hạ chuẩn assertion để che giấu lỗi của SUT).
>    - **Lưu ý kỹ thuật cho 5 case đặc biệt để chạy chuẩn xác trong sandbox Newman:**
>      * `FR02-TC14` (Malformed JSON): giữ body raw lỗi cú pháp kèm header tường minh `Content-Type: application/json`, kiểm tra `400` và không lộ stack trace đường dẫn nội bộ.
>      * `FR02-TC15` (Thiếu `Content-Type`): xóa sạch header `Content-Type` trong Pre-request Script (`pm.request.headers.remove('Content-Type')`) để kích hoạt đúng kịch bản thiếu header trên Express 5.
>      * `FR02-TC27` (Chờ 31 giây sau khi khóa): dùng `setTimeout(() => {}, 31000)` trong Pre-request Script sau khi gửi xong 3 lần sai để đúng mốc > 30s theo SRS.
>      * `FR02-TC44` (TOCTOU Race Condition): trong Pre-request Script, sau khi đăng ký xong user mới, bắn đồng thời 5 lệnh `pm.sendRequest` (trong vòng lặp `for` không lồng nhau) với mật khẩu sai, đếm `count_401` và `count_403` lưu vào biến collection, rồi assert trong Test Script (`count_401 <= 3`, `count_403 >= 2`, request chính trả `403`).
>      * `FR02-TC46` (Null-byte + `__proto__`): đăng ký user kiểm chứng `proto_check_tc46_{{run_id}}@eshop.com` hoặc kiểm tra đăng nhập lại `test@eshop.com` sau request chính để đảm bảo không ô nhiễm `role`.
>    - Khuyến khích viết một script sinh file JSON sạch (ví dụ `api_testing/postman/build_fr02_collection.js`) để tránh lỗi syntax JSON khi tạo 46 requests có script JS bên trong, rồi chạy script đó sinh ra file `.postman_collection.json`.
>
> 3. Chạy thực tế bằng **Newman** vào backend đang chạy tại `http://localhost:3000`:
>    - Kiểm tra xem máy đã có `newman` và `newman-reporter-htmlextra` chưa; nếu chưa thì cài cục bộ (`npm install --no-save` hoặc cài trong `api_testing/` / dùng `npx`).
>    - Chạy Newman với `--timeout-script 60000` (để `FR02-TC27` chờ 31s không bị timeout) và xuất đồng thời 2 định dạng báo cáo:
>      * HTML Report: `api_testing/reports/FR02_newman_report.html` (`htmlextra`)
>      * JSON Report: `api_testing/reports/FR02_newman_result.json` (để sau này trích tự động Actual Result và Pass/Fail vào file Excel template)
>    - Lưu ý: vì SUT có các lỗi thật (Expected FAIL), Newman sẽ kết thúc với exit code khác 0 — đây là bình thường; hãy tổng hợp bảng kết quả chi tiết: tổng số requests chạy, số assertions Pass/Fail, **danh sách chính xác các TC bị Pass và các TC bị Fail kèm mã HTTP thực tế & nguyên nhân lỗi**.

### AI Output

1. **Các tệp đã khởi tạo và cài đặt:**
   - `api_testing/postman/EShop_Local.postman_environment.json`: Khai báo `baseUrl` (`http://localhost:3000`), `StudentID` (`23120273`), `userEmail`/`userPassword` (`test@eshop.com` / `Test1234!`), `adminEmail`/`adminPassword` (`admin@eshop.com` / `Admin123!`).
   - `api_testing/package.json`: Cài đặt cục bộ `newman@^6.2.1` và `newman-reporter-htmlextra@^1.23.1`.
   - `api_testing/postman/build_fr02_collection.js` → sinh ra `api_testing/postman/EShop_HW06_23120273.postman_collection.json`: Chứa Collection Pre-request Script tự động gắn `X-Student-Id: 23120273`, in log `[HW06-Student-Header]`, khởi tạo `run_id`, và thư mục `01 - FR-02 Login (POST /api/login)` gồm đúng **46 requests (`FR02-TC01` – `FR02-TC46`)**.
2. **Thực thi Newman & Báo cáo xuất ra (`--timeout-script 60000`):**
   - Đã xuất `api_testing/reports/FR02_newman_report.html` (~1.02 MB, giao diện `htmlextra`) và `api_testing/reports/FR02_newman_result.json`.
   - **Thống kê thực thi:** `46/46` test items thực thi thành công (`110` tổng HTTP requests tính cả sub-requests `pm.sendRequest`, `116` scripts, **`0` lỗi script/transport**); tổng cộng **`77` assertions**: **`51` Passed (`66.23%`)**, **`26` Failed (`33.77%`)**.
   - **Phân loại theo Test Case:**
     - **Pass hoàn toàn (`21/46` cases — `45.65%`):** `TC01`, `TC03`, `TC09`, `TC16`, `TC17`, `TC20`, `TC21`, `TC23`, `TC24`, `TC25`, `TC26`, `TC28`, `TC29`, `TC30`, `TC31`, `TC32`, `TC36`, `TC38`, `TC39`, `TC41`, `TC42`.
     - **Fail do bắt trúng lỗi thật của SUT (`25/46` cases — `54.35%`):**
       - Thiếu Input Validation trả `401` thay vì `400` (`14` cases): `TC02`, `TC04`, `TC05`, `TC06`, `TC07`, `TC08`, `TC10`, `TC11`, `TC12`, `TC13`, `TC19`, `TC33`, `TC34`, `TC40`, `TC46` *(15 cases thiếu `400` validation)*.
       - Crash `500 Internal Server Error` + lộ stack trace khi thiếu `Content-Type` trên Express 5 (`1` case, 2 assertions): `TC15`.
       - Lộ stack trace HTML nội bộ (`node_modules/body-parser`) khi JSON lỗi cú pháp dù mã là `400` (`1` case): `TC14`.
       - Lộ `password` plaintext & cột nội bộ trong `user` object (`SEC-01`, `1` case): `TC18` (`HTTP 200`).
       - Khóa tài khoản sớm sau 2 lần sai (`login_attempts + 2`, `1` case): `TC22` (`HTTP 403` thay vì `200`).
       - Khóa 180 giây thay vì 30 giây theo SRS (`1` case): `TC27` (`HTTP 403` tại giây thứ 31 thay vì `200`).
       - JWT thiếu claim hạn dùng `exp` (`SEC-02`, `1` case): `TC35` (`HTTP 200`).
       - Broken Access Control cho phép user thường xem `GET /api/admin/users` (`SEC-03`, `1` case): `TC37` (`HTTP 200` thay vì `403`).
       - Lỗi liên tính năng `reset-password` không gỡ khóa `locked_until` (`1` case): `TC43` (`HTTP 403` thay vì `200`).
       - Lỗ hổng **TOCTOU Race Condition** cho phép cả 5 requests sai song song cùng nhận `[401,401,401,401,401]` vượt ngưỡng khóa (`1` case): `TC44`.
       - Không thu hồi hiệu lực JWT cũ khi tài khoản đang ở trạng thái `LOCKED` (`SEC-02`, `1` case): `TC45` (`HTTP 200` thay vì `403`).

---

## Interaction 006 — Chạy lại Newman trực tiếp trên `node server.js` đang chạy tại `http://localhost:3000` (cập nhật bằng chứng thực thi cho Bước 4 / Interaction 005)

- **AI Tool:** Antigravity IDE (Gemini 4 Carbon)
- **Date & Time:** 2026-12-07 00:32:58

### User Prompt

> Tôi vừa bật `node server.js` tại http://localhost:3000 rồi. Bạn chỉ cần chạy lại lệnh Newman (giữ `--timeout-script 60000`) để ghi đè `api_testing/reports/FR02_newman_report.html` và `FR02_newman_result.json`, rồi tổng hợp lại bảng Pass/Fail thực tế và cập nhật lại kết quả cho Interaction 005 trong `docs/AI_Audit_Report_HW06.md` nhé.

### AI Output

1. **Lệnh Newman thực thi trực tiếp vào tiến trình `node server.js` của người dùng (`http://localhost:3000`):**
   ```powershell
   & .\api_testing\node_modules\.bin\newman.cmd run api_testing/postman/EShop_HW06_23120273.postman_collection.json -e api_testing/postman/EShop_Local.postman_environment.json --folder '01 - FR-02 Login (POST /api/login)' --timeout-script 60000 -r cli,htmlextra,json --reporter-htmlextra-export api_testing/reports/FR02_newman_report.html --reporter-json-export api_testing/reports/FR02_newman_result.json
   ```
   - Đã ghi đè mới cả 2 tệp báo cáo: `api_testing/reports/FR02_newman_report.html` và `api_testing/reports/FR02_newman_result.json`.
2. **Số liệu tổng hợp cập nhật từ Newman CLI (bổ sung & xác nhận cho Interaction 005):**
   - **Iterations:** `1` executed (`0` failed)
   - **HTTP Requests:** `110` executed (`0` failed — gồm 46 requests chính + 64 sub-requests `pm.sendRequest`)
   - **Pre-request Scripts / Test Scripts:** `70` prerequest-scripts (`0` failed) / `46` test-scripts (`0` failed)
   - **Assertions (`pm.test`):** **`77` executed** → **`51` Passed (`66.23%`)**, **`26` Failed (`33.77%`)**
   - **Thời gian & Hiệu năng phản hồi:** `total run duration: 36s` (bao gồm 31s chờ mở khóa tại `FR02-TC27`), `total data received: 15.07kB`, `average response time: 6ms [min: 2ms, max: 78ms, s.d.: 7ms]`.
   - **Kết quả tái lập 100% theo từng Test Case (`46` cases):**
     - **`21/46` Test Cases `PASS` (`45.65%`):** `TC01`, `TC03`, `TC09`, `TC16`, `TC17`, `TC20`, `TC21`, `TC23`–`TC26`, `TC28`–`TC32`, `TC36`, `TC38`, `TC39`, `TC41`, `TC42`.
     - **`25/46` Test Cases `FAIL` (`54.35%` — bắt trúng các lỗi thật của SUT):** `TC02`, `TC04`–`TC08`, `TC10`–`TC13`, `TC19`, `TC33`, `TC34`, `TC40`, `TC46` (trả `401` thay vì `400`), `TC14` (`400` lộ stack trace HTML `body-parser`), `TC15` (`500` crash `TypeError` + lộ stack trace khi bỏ `Content-Type`, 2 assertions fail), `TC18` (`200` lộ `password` plaintext & cột khóa nội bộ — `SEC-01`), `TC22` (`403` khóa sớm sau 2 lần sai do `login_attempts + 2`), `TC27` (`403` tại giây 31 do khóa `180s` thay vì `30s` theo SRS), `TC35` (`200` JWT thiếu `exp` — `SEC-02`), `TC37` (`200` thay vì `403` trên `GET /api/admin/users` — `SEC-03`), `TC43` (`403` kẹt khóa sau khi đã `reset-password` thành công), `TC44` (TOCTOU Race Condition: cả 5 requests sai song song đều nhận `[401,401,401,401,401]`), `TC45` (`200` thay vì `403`: JWT cũ không bị thu hồi khi tài khoản đang `LOCKED`).

---

## Interaction 007 — Sinh 20 test cases Bước 1A thuần đặc tả (`FR08-TC01` – `FR08-TC20`) cho API 2: `FR-08 (POST /api/checkout)`

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-07 22:34:49

### User Prompt

> Chuyển sang **API 2 (Pool B): `FR-08 — Đặt hàng (POST /api/checkout)`**.
>
> Quay lại quy trình kiểm thử hộp đen thuần đặc tả từng bước (TUYỆT ĐỐI KHÔNG đọc mã nguồn `backend/server.js` hay `backend/database.js` trong bước này — chỉ sử dụng `api_specification.md` Mục 4.1–4.6 và Đặc tả SRS gốc của `FR-07`, `FR-08`, `FR-10`, `FR-11`, `SEC-01`–`SEC-07`).
>
> Thực hiện **Bước 1A — Sinh 20 test cases đầu tiên (`FR08-TC01` đến `FR08-TC20`)** lưu vào `api_testing/testcases/FR08_checkout_ai_draft.md`, phủ 2 nhóm kỹ thuật:
>
> 1. **Domain Partitions & Boundary Values** (`FR08-TC01` – `FR08-TC16`, 16 test cases):
>    - Happy path chuẩn: `POST /api/checkout` có `Authorization: Bearer {{user_token}}`, `total_amount` dương hợp lệ (khớp sản phẩm trong giỏ), `shipping_address` hợp lệ.
>    - Phân hoạch & giá trị biên cho `total_amount`: biên bằng `0`, số âm (`-100000`), giá trị biên nhỏ dương (`1` hoặc `1000`), số thập phân (`199999.99`), số cực lớn (`999999999999999`), sai kiểu dữ liệu (chuỗi `"200000"`, `null`), và thiếu hoàn toàn trường `total_amount`.
>    - Phân hoạch & giá trị biên cho `shipping_address`: rỗng `""`, chỉ chứa khoảng trắng `"   "`, thiếu hoàn toàn trường `shipping_address`, sai kiểu dữ liệu (số `12345`), chuỗi quá dài (> 500 ký tự), và chuỗi tiếng Việt có dấu + ký tự đặc biệt địa chỉ hợp lệ (`"123 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM"`).
>    - Cấu trúc HTTP/JSON request: body rỗng `{}`, JSON lỗi cú pháp (malformed JSON), thiếu `Content-Type: application/json`, và gửi kèm các trường nhạy cảm dư thừa ngoài đặc tả (`status: "delivered"`, `user_id: 1`, `discount_amount: 200000`).
>
> 2. **Schema Validation** (`FR08-TC17` – `FR08-TC20`, 4 test cases):
>    - Kiểm tra chính xác hợp đồng JSON khi `200 OK` (Header `Content-Type: application/json`, `orderId` kiểu số nguyên dương hợp lệ và các trường phản hồi).
>    - Kiểm tra đối chiếu schema đơn hàng vừa tạo thông qua `GET /api/orders/:id` hoặc `GET /api/orders/my-orders` (khớp `orderId`, `total_amount`, `shipping_address`, `status = "pending"`, kiểu dữ liệu chuẩn).
>    - Kiểm tra cấu trúc JSON phản hồi lỗi `400 Bad Request` (khi thiếu/sai tham số) và lỗi xác thực `401`/`403` (khi thiếu/sai JWT token): phải là JSON sạch, không trả `orderId`, không lộ stack trace hay lỗi SQL.
>
> 3. Trình bày đúng định dạng bảng Markdown 9 cột như API 1 (`TC_ID`, `Category`, `Test_Title`, `Precondition`, `Request_Method_URL`, `Headers`, `Request_Body`, `Expected_Status`, `Expected_Response_Schema_Or_Rule`), mọi request đều gắn header `X-Student-Id: 23120273` (`{{StudentID}}`). Cuối file ghi chú các điểm đặc tả chưa quy định rõ.

### AI Output

1. **Tuân thủ kiểm thử hộp đen thuần đặc tả:** Không đọc `backend/server.js` hay `backend/database.js`; chỉ sử dụng `api_specification.md` (Mục 4.1–4.6) và SRS gốc `85af3ba:README.md` (`FR-07`, `FR-08`, `FR-10`, `FR-11`, `SEC-01`–`SEC-07`).
2. **Tạo tệp `api_testing/testcases/FR08_checkout_ai_draft.md` (20 test cases bảng Markdown 9 cột, kèm header `X-Student-Id: {{StudentID}}`):**
   - **Domain Partitions & Boundary Values (`FR08-TC01` – `FR08-TC16`, 16 cases):**
     - `TC01`: Happy path chuẩn (`total_amount: 200000`, `shipping_address: "123 Le Loi, TP.HCM"`).
     - `TC02` – `TC07`: Phân hoạch & biên của `total_amount` (`0`, `-100000`, biên nhỏ dương `1` & thập phân `199999.99`, cực lớn `999999999999999`, sai kiểu `"200000"` / `null`, thiếu trường `total_amount`).
     - `TC08` – `TC12`: Phân hoạch & biên của `shipping_address` (rỗng `""` & toàn khoảng trắng `"   "`, thiếu trường, kiểu số `12345`, quá dài > 500 ký tự, tiếng Việt có dấu UTF-8 `"123 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM"`).
     - `TC13` – `TC16`: Cấu trúc HTTP/JSON request (body rỗng `{}`, JSON lỗi cú pháp, thiếu `Content-Type`, dư các trường nhạy cảm `status: "delivered"`, `user_id: 1`, `discount_amount: 200000`).
   - **Schema Validation (`FR08-TC17` – `FR08-TC20`, 4 cases):**
     - `TC17`: Hợp đồng JSON `200 OK` của `POST /api/checkout` (`Content-Type: application/json`, `orderId` nguyên dương).
     - `TC18`: Đối chiếu schema đơn hàng vừa tạo qua `GET /api/orders/:id` và `GET /api/orders/my-orders` (`id`, `total_amount`, `shipping_address`, `status = "pending"`, `created_at`).
     - `TC19`: Cấu trúc JSON phản hồi lỗi đầu vào `400 Bad Request` sạch, không trả `orderId`, không lộ stack trace/SQL.
     - `TC20`: Cấu trúc JSON phản hồi lỗi xác thực `401`/`403` khi thiếu/sai JWT token (`SEC-02`), không tạo đơn hàng và không lộ stack trace.
3. **Ghi chú 5 điểm đặc tả chưa quy định rõ** ở cuối file (`200` vs `201`, tên trường phản hồi `POST /api/checkout`, xung đột cách xử lý `total_amount` giữa `api_specification.md` và SRS `FR-08`, giới hạn độ dài `shipping_address`, cơ chế lưu giỏ hàng rỗng và schema chi tiết của `GET /api/orders/:id`).

---

## Interaction 008 — Sinh tiếp 20 test cases Bước 1B thuần đặc tả (`FR08-TC21` – `FR08-TC40`: State Transitions & Security) cho API 2: `FR-08 (POST /api/checkout)`

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-07 22:40:57

### User Prompt

> Tiếp tục quy trình kiểm thử hộp đen thuần đặc tả cho API 2 (`FR-08: POST /api/checkout`). Vẫn TUYỆT ĐỐI KHÔNG đọc mã nguồn `backend/server.js` hay `backend/database.js` ở bước này — chỉ sử dụng `api_specification.md` (Mục 4 & 6.2) và Đặc tả SRS gốc (`FR-07`, `FR-08`, `FR-10`, `FR-11`, `SEC-01` – `SEC-07`).
>
> Thực hiện **Bước 1B — Nối tiếp 20 test cases (`FR08-TC21` đến `FR08-TC40`)** vào cuối file `api_testing/testcases/FR08_checkout_ai_draft.md` (giữ nguyên định dạng bảng 9 cột của Bước 1A, mọi request đều có header `X-Student-Id: {{StudentID}}`), phủ trọn 2 nhóm kỹ thuật còn lại:
>
> 1. **State Transitions — Vòng đời Giỏ hàng (`FR-07`) → Checkout (`FR-08`) → Máy trạng thái Đơn hàng (`FR-10`)** (`FR08-TC21` – `FR08-TC29`, 9 test cases):
>    - **Checkout khi giỏ hàng rỗng:** Chưa thêm sản phẩm nào vào giỏ hàng (`GET /api/cart` rỗng) rồi gọi `POST /api/checkout` (kỳ vọng bị từ chối `400 Bad Request`).
>    - **Xóa giỏ hàng sau checkout & chống đặt trùng (Idempotency / Empty Cart Post-Condition):** Sau khi `POST /api/checkout` thành công (`200`), kiểm tra `GET /api/cart` phải rỗng; và nếu gọi lại `POST /api/checkout` lần 2 ngay lập tức phải bị từ chối `400`.
>    - **Luồng chuyển trạng thái hợp lệ đầy đủ (`FR-10`):** Đơn mới tạo qua checkout có trạng thái `pending` → Admin chuyển tuần tự `pending → confirmed → shipping → delivered` qua `PUT /api/admin/orders/:id/status`.
>    - **Hủy đơn hợp lệ ở trạng thái `pending` (`FR-10`):** User gọi `PUT /api/orders/:id/cancel` ngay sau khi checkout (`pending → canceled`, kỳ vọng `200 OK`).
>    - **Hủy đơn khi đơn đã `confirmed` vs chặn hủy khi đang `shipping`:** Kiểm tra quy tắc hủy đơn trước khi giao (`confirmed → canceled`) và bắt buộc từ chối `400` khi hủy đơn đã chuyển sang `shipping`.
>    - **Chặn hủy đơn đã giao (`delivered`):** Thử gọi `PUT /api/orders/:id/cancel` trên đơn đang ở trạng thái `delivered` (phải bị từ chối `400`).
>    - **Chặn nhảy cóc trạng thái (`pending → delivered`):** Thử chuyển thẳng đơn vừa checkout từ `pending` sang `delivered` bỏ qua `confirmed` và `shipping` (kỳ vọng từ chối `400`).
>    - **Chặn chuyển ngược / khôi phục trạng thái kết thúc:** Thử chuyển `delivered → pending` hoặc `canceled → confirmed` (kỳ vọng từ chối `400`).
>    - **Trạng thái không hợp lệ:** Gửi giá trị trạng thái ngoài danh mục (`{"status": "completed"}` hoặc `""`) lên `PUT /api/admin/orders/:id/status` cho đơn vừa checkout (kỳ vọng `400`).
>
> 2. **Security — Kiểm thử bảo mật bám sát `SEC-01` đến `SEC-07`** (`FR08-TC30` – `FR08-TC40`, 11 test cases):
>    - Ghi rõ mã `SEC-0x` tương ứng vào cột `Category` hoặc `Test_Title`:
>      * **Price Tampering (`FR-08` / Business Logic Security):** Giỏ hàng có tổng `200000`, nhưng client cố tình sửa payload gửi `{"total_amount": 1, "shipping_address": "123 Le Loi, TP.HCM"}` để mua giá rẻ (yêu cầu server không lưu `total_amount = 1`: phải từ chối `400` hoặc tự tính lại đúng `200000` từ giỏ hàng).
>      * **Missing / Malformed Auth Header (`SEC-02`):** Gọi `POST /api/checkout` không có header `Authorization`, và gọi với sai tiền tố `Authorization: Basic/Token <jwt>` thay vì `Bearer` (kỳ vọng `401`).
>      * **Tampered JWT (`SEC-02`):** Gọi `POST /api/checkout` bằng JWT đã bị sửa chữ ký (kỳ vọng `401`/`403`, không tạo đơn).
>      * **IDOR — Xem trộm đơn hàng người khác (`SEC-02`):** User A checkout tạo `orderId` → User B dùng JWT hợp lệ của B gọi `GET /api/orders/:id` của A (phải bị chặn `403`/`404`, không lộ địa chỉ và tổng tiền của A).
>      * **IDOR — Hủy trộm đơn hàng người khác (`SEC-02`):** User B dùng JWT của B gọi `PUT /api/orders/:id/cancel` vào đơn hàng đang `pending` của User A (phải bị chặn `403`/`404`, đơn của A vẫn giữ nguyên `pending`).
>      * **Privilege / Role Escalation (`SEC-03`):** User thường sau khi checkout dùng chính token của mình gọi `PUT /api/admin/orders/:id/status` để tự đổi đơn sang `delivered` (phải bị chặn `403 Forbidden`).
>      * **SQL Injection trong `shipping_address` (`SEC-05`):** Payload `' OR '1'='1' --` và payload Stacked Query `123 Le Loi'; DROP TABLE orders; --` (phải xử lý bằng Parameterized Query, không gây `500`, không làm hỏng bảng `orders`).
>      * **Stored XSS trong `shipping_address` (`SEC-04`):** Payload `<script>alert('xss')</script>` trong `shipping_address`, đối chiếu khi đọc lại qua `GET /api/orders/:id` (kiểm tra `Content-Type: application/json`, escape/sanitize an toàn).
>      * **HTTP Method Security (`SEC-02`):** Gọi sai phương thức `GET /api/checkout` hoặc `DELETE /api/checkout` (phải trả `404`/`405`).
>
> 3. Cuối file, thêm bảng thống kê nhanh số lượng test cases theo từng nhóm (tổng đúng 40 cases).

### AI Output

1. **Tuân thủ hộp đen thuần đặc tả:** Tiếp tục không đọc `backend/server.js` hay `backend/database.js`; chỉ đối chiếu `api_specification.md` (Mục 4 & 6.2) và SRS gốc `85af3ba:README.md` (`FR-07`, `FR-08`, `FR-10`, `FR-11`, `FR-12`, `FR-18`, `SEC-01`–`SEC-07`).
2. **Nối tiếp 20 test cases (`FR08-TC21` – `FR08-TC40`) vào bảng 9 cột trong `api_testing/testcases/FR08_checkout_ai_draft.md`:**
   - **State Transitions (`FR08-TC21` – `FR08-TC29`, 9 cases):**
     - `TC21`: Checkout khi giỏ hàng rỗng (`400 Bad Request`).
     - `TC22`: Xóa giỏ hàng sau checkout (`GET /api/cart` rỗng) & chặn đặt hàng lặp lần 2 (`400 Bad Request`).
     - `TC23`: Chuyển trạng thái hợp lệ đầy đủ `pending → confirmed → shipping → delivered` qua `PUT /api/admin/orders/:id/status`.
     - `TC24`: User hủy đơn hợp lệ khi đang `pending` (`pending → canceled`, `200 OK`).
     - `TC25`: Hủy đơn hợp lệ khi `confirmed` (`200 OK`) vs. chặn User hủy đơn khi đã sang `shipping` (`400 Bad Request`).
     - `TC26`: Chặn hủy đơn đã ở trạng thái kết thúc `delivered` (`400 Bad Request`).
     - `TC27`: Chặn nhảy cóc trạng thái `pending → delivered` (`400 Bad Request`).
     - `TC28`: Chặn chuyển ngược / khôi phục Final States (`delivered → pending` và `canceled → confirmed`, `400 Bad Request`).
     - `TC29`: Từ chối giá trị trạng thái không hợp lệ (`"completed"` hoặc `""`, `400 Bad Request`).
   - **Security (`FR08-TC30` – `FR08-TC40`, 11 cases):**
     - `TC30` (`FR-08`): Price Tampering — giỏ `200000` nhưng gửi `total_amount: 1`.
     - `TC31` – `TC33` (`SEC-02`): Thiếu `Authorization` (`401`), sai tiền tố `Basic`/`Token` (`401`), và JWT bị sửa chữ ký (`401`/`403`).
     - `TC34` – `TC35` (`SEC-02`, `FR-11`): IDOR User B xem trộm (`GET /api/orders/:id`) và hủy trộm (`PUT /api/orders/:id/cancel`) đơn hàng của User A (`403`/`404`).
     - `TC36` (`SEC-03`): Leo thang đặc quyền — User thường gọi `PUT /api/admin/orders/:id/status` đổi đơn sang `delivered` (`403 Forbidden`).
     - `TC37` – `TC38` (`SEC-05`): SQL Injection cổ điển (`' OR '1'='1' --`) và Stacked Query phá hoại (`123 Le Loi'; DROP TABLE orders; --`) trong `shipping_address`.
     - `TC39` (`SEC-04`, `FR-18`): Stored XSS `<script>alert('xss')</script>` trong `shipping_address` và đối chiếu khi đọc lại `GET /api/orders/:id`.
     - `TC40` (`SEC-02`): HTTP Method Security — từ chối `GET /api/checkout` và `DELETE /api/checkout` (`404`/`405`).
3. **Bổ sung bảng thống kê cuối file:** Tổng đúng **40 test cases** (`16` Domain Partitions & Boundary Values + `4` Schema Validation + `9` State Transitions + `11` Security = `40` cases, vượt mốc `≥ 35 cases/API`).

---

## Interaction 009 — Thực hiện Bước 2: Audit (Human Review) và hiệu chỉnh 40 test cases FR-08 (`POST /api/checkout`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-07 22:51:39

### User Prompt

> Thực hiện **Bước 2 — Audit (Human Review)** cho toàn bộ 40 test cases trong `api_testing/testcases/FR08_checkout_ai_draft.md`.
>
> Bây giờ bạn ĐƯỢC PHÉP đọc mã nguồn `backend/server.js` (toàn bộ các route liên quan: `authenticateToken`, `GET/POST /api/cart`, `POST /api/checkout`, `GET /api/orders/my-orders`, `GET /api/orders/:id`, `PUT /api/orders/:id/cancel`, `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status`) và bảng `orders` trong `backend/database.js` để xác minh:
> - Cấu trúc JSON trả về thực tế của `POST /api/checkout`, `GET /api/orders/:id`, `GET /api/orders/my-orders` và tên khóa lỗi JSON (`error` hay `message`).
> - Cách `POST /api/checkout` xử lý `total_amount` (có tin tưởng client gửi lên hay tự tính từ `userCarts`?), `shipping_address`, giỏ hàng rỗng, và có xóa `userCarts[userId]` sau checkout không.
> - Cách xử lý State Machine `FR-10` (có kiểm tra chuyển trạng thái hợp lệ/nhảy cóc/chuyển ngược/giá trị lạ, và quy tắc hủy đơn `pending`/`confirmed`/`shipping`/`delivered` không?).
> - Các cơ chế bảo mật `SEC-02`–`SEC-05`: kiểm tra tiền tố `Bearer ` trong `authenticateToken`, kiểm tra chủ sở hữu `user_id` tại `GET /api/orders/:id` và `PUT /api/orders/:id/cancel` (IDOR), kiểm tra `role === 'admin'` tại `PUT /api/admin/orders/:id/status` (RBAC), SQLi và Stored XSS.
>
> Yêu cầu tạo tệp `api_testing/testcases/FR08_checkout_audited.md` với quy tắc nghiêm ngặt sau:
> 1. **Tóm tắt đối chiếu Spec vs. Implementation** (1 bảng ngắn 6–8 dòng ở đầu file): phân biệt rõ đâu là chi tiết đặc tả bỏ ngỏ cần chốt theo Implementation (ví dụ tên khóa `orderId`, `message`, `error`, mã `403` cho sai JWT) và đâu là **sai lệch/lỗi thật của SUT so với SRS `FR-07`, `FR-08`, `FR-10`, `FR-11`, `SEC-02`–`SEC-05`**.
> 2. **Bảng Audit đầy đủ cho từng test case từ `FR08-TC01` đến `FR08-TC40`:**
>    - Gắn đúng 1 nhãn: **`VALID`** | **`INVALID`** | **`INCOMPLETE`** cho **từng** test case kèm cột `Audit_Reasoning` (giải thích cụ thể bằng tiếng Việt) và cột `Corrected_Spec` (cách sửa dứt khoát cho mọi case `INVALID` hoặc `INCOMPLETE`).
>    - Phải phản ánh đúng các lỗi phát hiện qua Human Review:
>      * Xem xét kỹ để gắn `INVALID` cho các case trùng mục tiêu/thiết kế sai (như `FR08-TC04` trùng `total_amount: 1` với `TC30` và trộn 2 phân hoạch khác bản chất -> sửa dứt khoát `TC04` thành chuyên kiểm tra số thập phân `199999.99`; `FR08-TC25` trộn 2 kịch bản trái chiều `200` vs `400` -> sửa dứt khoát `TC25` tập trung chặn User hủy đơn đang `shipping` trả `400`; kiểm tra thêm các case suy diễn sai đặc tả nếu có).
>      * Gắn `INCOMPLETE` cho các case có kỳ vọng nước đôi (`400/200`, `403/404`, `401/403`, `404/405`), dùng placeholder (`TC11`), gộp nhiều requests vào 1 dòng (`TC06`, `TC08`, `TC18`, `TC20`, `TC22`, `TC23`, `TC28`, `TC29`, `TC32`, `TC39`, `TC40`), hoặc thiếu bước tự đăng ký/nạp giỏ hàng cô lập (`POST /api/register` + `POST /api/cart`) để đảm bảo self-contained.
>    - **Nguyên tắc vàng khi hiệu chỉnh (`Corrected_Spec`):**
>      * Chốt mã HTTP và khóa JSON lỗi đơn trị để viết script Postman/Newman chạy được (ví dụ chốt `total_amount` theo SRS `FR-08`: khi gửi giá trị sai lệch ở `TC30` Price Tampering, assert rõ ràng rằng đơn hàng KHÔNG BAO GIỜ được lưu với `total_amount === 1`, tức hoặc bị từ chối `400` hoặc nếu `200` thì `GET /api/orders/:id` phải ghi đúng `200000`).
>      * Các case cần trạng thái giỏ hàng sạch/rỗng hoặc IDOR 2 người dùng (`TC21`, `TC22`, `TC34`, `TC35`...) phải dùng tài khoản tự đăng ký mới qua `POST /api/register` (`*_{{run_id}}@eshop.com`) trong Pre-request để không làm bẩn lẫn nhau.
>      * **KHÔNG bẻ cong Expected Result theo lỗi của SUT:** mọi điểm SUT làm sai SRS/Security đều giữ nguyên kỳ vọng chuẩn và ghi chú `[Expected FAIL on current SUT -> Genuine Bug / Potential Bug]`.
> 3. Cuối file, thêm **Bảng thống kê kết quả Audit** (số lượng và tỷ lệ `VALID`, `INVALID`, `INCOMPLETE` trên tổng 40 cases, đảm bảo cộng đủ 40 không trùng không sót).

### AI Output

1. **Đối chiếu mã nguồn thực tế (`backend/server.js:100–110, 284–349, 510–568` & `backend/database.js:73–81`) với Spec:**
   - **Chi tiết đặc tả bỏ ngỏ được chốt theo Implementation:**
     - `POST /api/checkout` trả `200 OK` `{ message: "Checkout successful", orderId: this.lastID }`; `GET /api/orders/:id` trả đủ 6 cột `{ id, user_id, total_amount, status, shipping_address, created_at }`; toàn bộ phản hồi lỗi dùng khóa **`error`** (`401` thiếu token, `403` sai JWT, `404` không tìm thấy đơn/sai chủ ở `cancel` hoặc sai method).
   - **Các lỗi thật của SUT phát hiện so với SRS/Security (giữ nguyên kỳ vọng chuẩn trong test cases):**
     - **Price Tampering (`FR-08`, `server.js:297–309`):** Tin tưởng hoàn toàn `total_amount` từ `req.body`, không đọc `userCarts[userId]`, lưu thẳng `1`, `0`, `-100000`, `199999.99`, `null`.
     - **Không kiểm tra giỏ rỗng & không xóa giỏ (`FR-07`, `FR-08`):** Cho phép checkout khi `userCarts[userId]` rỗng và không xóa giỏ sau checkout (đặt trùng lần 2 vẫn `200 OK`).
     - **Thiếu toàn bộ Input Validation & Crash `500` thiếu `Content-Type` (`server.js:299–307`):** Chấp nhận `""`, `"   "`, `{}`, số `12345` với `200 OK`; bỏ `Content-Type` trên Express 5 gây `500 TypeError`; malformed JSON lộ stack trace HTML `body-parser`.
     - **Lỗi Order State Machine (`FR-10`, `server.js:329` & `550–551`):** Cho phép User hủy đơn đang **`shipping`** (`200 OK`) và mở cửa hậu cho phép **`canceled → delivered`** (`200 OK` — bug AI bỏ sót sẽ mở rộng ở Bước 3!).
     - **Lỗi bảo mật `SEC-02`, `SEC-03`, `SEC-04`:** `authenticateToken` chỉ `split(" ")[1]` nên chấp nhận cả `Basic`/`Token` (`TC32`); `GET /api/orders/:id` không gắn `authenticateToken` và không lọc `user_id` gây **IDOR nghiêm trọng** (`TC34`); `PUT /api/admin/orders/:id/status` và `GET /api/admin/orders` thiếu kiểm tra `role === 'admin'` (`TC36`); `shipping_address` lưu và trả nguyên văn `<script>` gây Stored XSS (`TC39`).
2. **Kết quả Audit 40 test cases lưu tại `api_testing/testcases/FR08_checkout_audited.md`:**
   - **`VALID`: 10 cases (`25.0%`)** — `TC01`, `TC03`, `TC09`, `TC10`, `TC12`, `TC13`, `TC14`, `TC16`, `TC17`, `TC31`.
   - **`INVALID`: 4 cases (`10.0%`)** — `TC04` (trùng `total_amount: 1` với `TC30` & trộn 2 phân hoạch → sửa chuyên kiểm tra thập phân `199999.99`), `TC07` (oracle tự mâu thuẫn `200` vs `400` → sửa kiểm chứng `total_amount === 200000` không được `null`), `TC25` (trộn 2 kỳ vọng trái chiều `confirmed -> 200` vs `shipping -> 400` → sửa tập trung chặn hủy `shipping`), `TC36` (dùng nhảy cóc `pending -> delivered` làm che lấp lỗ hổng `SEC-03` bằng `400` → sửa payload sang `confirmed` để bắt trúng lỗi phân quyền `200 OK`).
   - **`INCOMPLETE`: 26 cases (`65.0%`)** — `TC02`, `TC05`, `TC06`, `TC08`, `TC11`, `TC15`, `TC18`–`TC24`, `TC26`–`TC30`, `TC32`–`TC35`, `TC37`–`TC40`.
   - Toàn bộ 30 cases `INVALID` + `INCOMPLETE` đã được hiệu chỉnh đơn trị, cô lập dữ liệu qua `POST /api/register` + `POST /api/cart`, sẵn sàng cho Bước 3 Extend.

---

## Interaction 010 — Thực hiện Bước 3: Mở rộng 6 test cases chuyên sâu (`FR08-TC41` – `FR08-TC46`) và hợp nhất bộ 46 test cases hoàn chỉnh cho FR-08

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-07 23:22:55

### User Prompt

> Thực hiện **Bước 3 — Extend (Mở rộng test cases do sinh viên tự thiết kế mà AI bỏ sót)** cho API 2 (`FR-08: POST /api/checkout`), dựa trên kết quả Audit tại `api_testing/testcases/FR08_checkout_audited.md` và đối chiếu trực tiếp `backend/server.js` / `backend/database.js`.
>
> 1. Tạo tệp `api_testing/testcases/FR08_checkout_extended.md` chứa **6 test cases mở rộng (`FR08-TC41` đến `FR08-TC46`)** tập trung vào Security, State Transitions và Concurrency mà bản nháp AI hoàn toàn bỏ sót:
>    - **`FR08-TC41` [State Transitions — `FR-10` Cửa hậu chuyển trạng thái kết thúc `canceled → delivered`]:** Pre-request đăng ký user cô lập → checkout tạo đơn (`pending`) → User gọi `PUT /api/orders/{{orderId}}/cancel` đưa về trạng thái kết thúc `canceled` (`200 OK`) → đăng nhập Admin; Request chính Admin gọi `PUT /api/admin/orders/{{orderId}}/status` với `{"status": "delivered"}`. Giữ kỳ vọng chuẩn `FR-10` là **`400 Bad Request`** và đơn giữ nguyên `canceled` (`[Expected FAIL on current SUT: server.js:550–551 cố tình mở cửa hậu cho phép canceled → delivered trả 200 OK -> Genuine Backdoor Bug FR-10!]`).
>    - **`FR08-TC42` [Security — `SEC-02` Truy cập không cần xác thực (Unauthenticated Access) vào `GET /api/orders/:id`]:** Pre-request đăng ký User A cô lập → checkout tạo `tc42_orderId` chứa `"Private Street 99"`; Request chính gọi `GET /api/orders/{{tc42_orderId}}` **không gửi header `Authorization`** (khách vãng lai hoàn toàn). Giữ kỳ vọng chuẩn `SEC-02` / `FR-11` là **`401 Unauthorized`** và không lộ thông tin đơn hàng (`[Expected FAIL on current SUT: server.js:344 không gắn middleware authenticateToken nên trả 200 OK lộ trọn đơn hàng cho khách chưa đăng nhập -> Genuine Critical Bug SEC-02!]`).
>    - **`FR08-TC43` [Security — `SEC-03` Leo thang quyền xem danh sách toàn bộ đơn hàng hệ thống (`GET /api/admin/orders`)]:** Pre-request đăng nhập user thường (`test@eshop.com`, `role = 'user'`); Request chính dùng `{{user_token}}` gọi `GET /api/admin/orders`. Kiểm tra `server.js` thực tế, giữ kỳ vọng chuẩn `SEC-03` / `FR-12` là **`403 Forbidden`** và không lộ danh sách đơn hàng của các user khác (`[Expected FAIL if server.js lacks role === 'admin' check -> Genuine Critical Bug SEC-03!]`).
>    - **`FR08-TC44` [State Transitions — `FR-10` Hủy đơn hợp lệ ở trạng thái `confirmed` (`confirmed → canceled`) & Chặn hủy lặp (`canceled → canceled`)]:** Tách nhánh hợp lệ `confirmed → canceled` (vốn bị trộn lỗi ở `TC25`) sang Pre-request: tạo đơn → Admin chuyển `pending → confirmed` (`200`) → User hủy lần 1 `PUT /api/orders/:id/cancel` xác nhận thành công (`200 OK`, chuyển sang `canceled`); Request chính User gọi `PUT /api/orders/:id/cancel` **lần 2** trên chính đơn đã `canceled` → chốt kỳ vọng **`400 Bad Request`** với `jsonData.error === "Cannot cancel this order."` và trạng thái giữ nguyên `canceled`.
>    - **`FR08-TC45` [State Transitions & Concurrency — `FR-08` Duplicate Checkout Race Condition (Bắn 2 request song song)]:** Pre-request đăng ký user mới `race_tc45_{{run_id}}@eshop.com`, nạp đúng 1 sản phẩm giá `100000` vào giỏ hàng, rồi dùng `pm.sendRequest` bắn đồng thời 2 request `POST /api/checkout` song song và đếm số phản hồi `200` (`tc45_count_200`); Request chính gọi `GET /api/orders/my-orders` kiểm chứng số đơn được tạo cho user này. Theo đúng bất biến nghiệp vụ giỏ hàng (`FR-08`), chỉ tối đa **1 đơn hàng** được tạo (`tc45_count_200 === 1` và `orders.length === 1`), request trùng song song phải bị chặn `400` (`[Expected FAIL on current SUT: không khóa giao dịch và không xóa giỏ nên cả 2 request đều trả 200 tạo 2 đơn trùng lặp -> Genuine Concurrency/Idempotency Bug!]`).
>    - **`FR08-TC46` [Security — `SEC-05` JSON Object & Array Injection trong `POST /api/checkout`]:** Gửi payload kiểu phức hợp ngoài đặc tả `{"total_amount": {"$gt": 0}, "shipping_address": ["123 Le Loi", "TP.HCM"]}` với token hợp lệ. Giữ kỳ vọng chuẩn **`400 Bad Request`** kèm `typeof jsonData.error === "string"`, không tạo đơn rác (`200`) và không gây crash driver `node-sqlite3` (`500`).
>
> 2. Định dạng bảng cho 6 test cases gồm đầy đủ 10 cột chuẩn như API 1: `TC_ID`, `Category`, `Test_Title`, `Precondition`, `Request_Method_URL`, `Headers`, `Request_Body`, `Expected_Status`, `Expected_Response_Schema_Or_Rule`, **`Why_AI_Missed_It`** (phân loại rõ *Prompt Quality* / *Model Limitations* / *API/Implementation Characteristics* và giải thích cụ thể).
>
> 3. Tạo thêm file tổng hợp **`api_testing/testcases/FR08_checkout_final.md`** hợp nhất toàn bộ **46 test cases sẵn sàng thực thi** (40 cases đã hiệu chỉnh từ `FR08_checkout_audited.md` + 6 cases mở rộng `FR08-TC41`–`TC46`, bổ sung cột `Source`: `AI-Generated` / `Human-Extended` và `Audit_Label`), kèm bảng thống kê phân bổ theo `Source` và `Category`.

### AI Output

1. **Tạo tệp `api_testing/testcases/FR08_checkout_extended.md` (6 test cases `FR08-TC41` – `FR08-TC46` kèm cột `Why_AI_Missed_It`):**
   - `FR08-TC41` (`State Transitions — FR-10`): Cửa hậu khôi phục trạng thái kết thúc `canceled → delivered` (`server.js:550–551` trả `200 OK` thay vì `400`) — *Model Limitations & API/Implementation Characteristics*.
   - `FR08-TC42` (`Security — SEC-02/FR-11`): Truy cập không cần xác thực (bỏ `Authorization`) vào `GET /api/orders/:id` (`server.js:344` quên `authenticateToken`, trả `200` lộ `"Private Street 99"`) — *Prompt Quality & Model Limitations*.
   - `FR08-TC43` (`Security — SEC-03/FR-12`): Leo thang quyền User thường gọi `GET /api/admin/orders` (`server.js:510` thiếu kiểm tra `role === 'admin'`, trả `200` lộ toàn bộ đơn hàng hệ thống) — *Prompt Quality & Model Limitations*.
   - `FR08-TC44` (`State Transitions — FR-10`): Tách nhánh hợp lệ `confirmed → canceled` (`200`) sang Pre-request & chặn hủy lặp `canceled → canceled` (`400 Bad Request` `"Cannot cancel this order."`) — *Model Limitations*.
   - `FR08-TC45` (`State Transitions & Concurrency — FR-08`): Duplicate Checkout Race Condition bắn 2 request `POST /api/checkout` song song trên giỏ 1 sản phẩm (`tc45_count_200 === 1`, `orders.length === 1` trên `GET /api/orders/my-orders`) — *Model Limitations & API/Implementation Characteristics*.
   - `FR08-TC46` (`Security — SEC-05`): JSON Object & Array Injection `{"total_amount": {"$gt": 0}, "shipping_address": ["123 Le Loi", "TP.HCM"]}` → kỳ vọng `400 Bad Request` — *Prompt Quality & API/Implementation Characteristics*.
2. **Tạo tệp hợp nhất `api_testing/testcases/FR08_checkout_final.md` (46 test cases sẵn sàng thực thi):**
   - Hợp nhất 40 cases `AI-Generated` đã hiệu chỉnh (`10 VALID`, `4 INVALID (Fixed)`, `26 INCOMPLETE (Fixed)`) cùng 6 cases `Human-Extended` (`FR08-TC41` – `FR08-TC46`) trong bảng chuẩn 11 cột kèm 2 bảng thống kê phân bổ theo `Source`/`Audit_Label` và theo `Category` (`16` Domain/BVA + `4` Schema + `12` State/Concurrency + `14` Security = `46` cases).

---

## Interaction 011 — Thực hiện Bước 4: Mở rộng Postman Collection và chạy Newman 46 test cases cho API 2: `FR-08 (POST /api/checkout)`

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 00:14:43

### User Prompt

> Thực hiện **Bước 4 — Execute (Mở rộng Postman Collection & Chạy Newman)** cho API 2 (`FR-08: POST /api/checkout`) dựa trên đầy đủ 46 test cases trong `api_testing/testcases/FR08_checkout_final.md`.
>
> Yêu cầu kỹ thuật bắt buộc:
> 1. **Mở rộng (KHÔNG ghi đè mất) Postman Collection hiện có** tại `api_testing/postman/EShop_HW06_23120273.postman_collection.json`:
>    - Giữ nguyên Collection-level Pre-request Script (tự động gắn `X-Student-Id: 23120273`, in log `[HW06-Student-Header]` ra Console, khởi tạo `run_id`) và giữ nguyên toàn bộ thư mục `01 - FR-02 Login (POST /api/login)` (46 requests).
>    - Tạo script build sạch (ví dụ `api_testing/postman/build_fr08_collection.js` hoặc cập nhật script build tổng `build_collection.js`) để nối thêm thư mục con **`02 - FR-08 Checkout (POST /api/checkout)`** chứa đầy đủ **46 requests** từ `FR08-TC01` đến `FR08-TC46`.
>    - Đảm bảo tính độc lập (`self-contained`) để thư mục `02 - FR-08 Checkout` chạy riêng bằng `--folder` vẫn tự đăng nhập/đăng ký đủ dữ liệu (`user_token`, `admin_token`, `tcXX_token`, `POST /api/cart`, `POST /api/checkout`) mà không phụ thuộc vào kết quả thư mục 01.
>
> 2. **Lưu ý kỹ thuật cho các case đặc biệt để chạy chuẩn xác trong sandbox Newman:**
>    - **Các case có kiểm tra hậu điều kiện (Post-response `pm.sendRequest`):** `FR08-TC07`, `TC12`, `TC16`, `TC18`, `TC23`–`TC29`, `TC30`, `TC35`–`TC39`, `TC41`, `TC44` phải đặt assertion kiểm tra dữ liệu trả về từ `GET /api/orders/:id` hoặc `GET /api/orders/my-orders` bên trong callback của `pm.sendRequest` (dùng `pm.test(...)` lồng trong callback) để Newman đợi và ghi nhận đúng Pass/Fail.
>    - `FR08-TC14` (Malformed JSON): giữ raw body thiếu dấu `}` kèm header tường minh `Content-Type: application/json`, assert `400` và không lộ stack trace (`node_modules`, `at parse`).
>    - `FR08-TC15` (Thiếu `Content-Type`): chạy `pm.request.headers.remove('Content-Type')` trong Pre-request Script để kích hoạt đúng nhánh crash Express 5.
>    - `FR08-TC30` (Price Tampering) & `FR08-TC39` (Stored XSS): viết assertion theo đúng bất biến bảo mật trong `FR08_checkout_final.md` — tuyệt đối không hạ chuẩn để che lỗi SUT (nếu SUT trả `200`, phải gọi `GET /api/orders/:id` assert `total_amount === 200000` cho `TC30` và `!shipping_address.includes('<script>')` cho `TC39`).
>    - `FR08-TC42` (Guest Access `GET /api/orders/:id`): đảm bảo request chính **không** mang header `Authorization`.
>    - `FR08-TC44`: dùng thống nhất token của user cô lập `tc44_token` xuyên suốt Pre-request và Request chính.
>    - `FR08-TC45` (Duplicate Checkout Race Condition): trong Pre-request Script, sau khi đăng ký user mới và nạp đúng 1 sản phẩm `100000` vào giỏ, bắn đồng thời 2 `pm.sendRequest` tới `POST /api/checkout` (vòng lặp `for` không lồng nhau), đếm `tc45_count_200` và `tc45_count_400`, sau đó Request chính `GET /api/orders/my-orders` assert `tc45_count_200 === 1`, `tc45_count_400 === 1`, và `jsonData.length === 1`.
>
> 3. **Chạy thực tế bằng Newman** vào backend đang chạy tại `http://localhost:3000` (dùng flag `--folder "02 - FR-08 Checkout (POST /api/checkout)"` để chạy riêng API 2 cho nhanh, không cần chờ 31s của `FR02-TC27`):
>    - Xuất đồng thời 2 báo cáo:
>      * HTML Report: `api_testing/reports/FR08_newman_report.html` (`htmlextra`)
>      * JSON Report: `api_testing/reports/FR08_newman_result.json`
>    - Tổng hợp bảng thống kê Newman CLI thực tế (Iterations, HTTP Requests, Pre-request/Test Scripts, Assertions Pass/Fail, **danh sách chính xác các TC Pass và TC Fail kèm mã HTTP thực tế & nguyên nhân lỗi**). Xác nhận 0 lỗi JS runtime trong script.

### AI Output

1. **Mở rộng Postman Collection & Script Build:**
   - Tạo `api_testing/postman/build_fr08_collection.js` và bổ sung scripts `build:fr08`, `test:fr08` vào `api_testing/package.json`.
   - Nối thêm thư mục `02 - FR-08 Checkout (POST /api/checkout)` (46 requests `FR08-TC01` – `FR08-TC46`, tự lập 100%) vào `api_testing/postman/EShop_HW06_23120273.postman_collection.json`, bảo toàn nguyên vẹn Collection Pre-request Script (`X-Student-Id: 23120273`) và thư mục `01 - FR-02 Login` (tổng cộng **2 folders, 92 requests**).
2. **Thực thi Newman trực tiếp trên `http://localhost:3000` (`--folder "02 - FR-08 Checkout (POST /api/checkout)"`):**
   - Xuất đủ 2 báo cáo: `api_testing/reports/FR08_newman_report.html` (~1.01 MB) và `api_testing/reports/FR08_newman_result.json`.
   - **Thống kê Newman CLI:** `iterations: 1 (0 failed)`, `requests: 206 (0 failed)`, `prerequest-scripts: 91 (0 failed)`, `test-scripts: 46 (0 failed — xác nhận 0 lỗi JS runtime)`, `assertions: 88 (44 Passed / 44 Failed)`, `total run duration: 5.4s`, `total data received: 39.88kB`, `average response time: 5ms [min: 1ms, max: 283ms, s.d.: 19ms]`.
   - **Kết quả theo Test Case (`46` cases):**
     - **`19/46` Test Cases `PASS` (`41.30%`):** `TC01`, `TC12`, `TC16`, `TC17`, `TC18`, `TC20`, `TC23`, `TC24`, `TC26`, `TC27`, `TC28`, `TC29`, `TC31`, `TC33`, `TC35`, `TC37`, `TC38`, `TC40`, `TC44`.
     - **`27/46` Test Cases `FAIL` (`58.70%` — bắt trúng 100% các lỗi thật của SUT):**
       - Thiếu Input/Type Validation & chấp nhận Object/Array trả `200 OK` thay vì `400`: `TC02`–`TC06`, `TC08`–`TC11`, `TC13`, `TC19`, `TC46` (12 cases).
       - Thiếu tự tính `total_amount` từ giỏ hàng (`FR-08`): `TC07` (lưu `null` thay vì `200000`) & `TC30` (Price Tampering lưu thẳng `total_amount = 1`).
       - Không kiểm tra giỏ rỗng, không xóa giỏ & Duplicate Checkout Race Condition (`FR-07`/`FR-08`): `TC21` (`200` trên giỏ rỗng), `TC22` (`cart_after = 1` và checkout lần 2 trả `200`), `TC45` (bắn 2 request song song trả `[200,200]` tạo 2 đơn trùng).
       - Lỗi Express Error Handling: `TC14` (`400` lộ HTML stack trace `body-parser`), `TC15` (**`500`** `TypeError` khi bỏ `Content-Type`).
       - Lỗi Order State Machine (`FR-10`): `TC25` (User hủy được đơn `shipping` với `200 OK`), `TC41` (cửa hậu `canceled → delivered` trả `200 OK`).
       - Lỗ hổng bảo mật `SEC-02`, `SEC-03`, `SEC-04`: `TC32` (chấp nhận `Authorization: Basic <jwt>` trả `200`), `TC34` (IDOR User B đọc trộm đơn User A trả `200`), `TC42` (khách vãng lai không token đọc trộm `GET /api/orders/:id` trả `200`), `TC36` (User thường gọi `PUT /api/admin/orders/:id/status` đổi đơn sang `confirmed` trả `200`), `TC43` (User thường gọi `GET /api/admin/orders` trả `200` lộ toàn bộ đơn hệ thống), `TC39` (Stored XSS lưu & trả nguyên thẻ `<script>alert('xss')</script>`).

---

## Interaction 012 — Sinh 20 test cases Bước 1A thuần đặc tả (`FR15-TC01` – `FR15-TC20`) cho API 3: `FR-15 (POST/PUT/DELETE /api/products)`

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 00:36:01

### User Prompt

> chuyển sang **API 3 (Pool C): `FR-15 — Quản lý Sản phẩm (Product Management CRUD)`** gồm 3 endpoints quản trị: `POST /api/products`, `PUT /api/products/:id`, và `DELETE /api/products/:id` (kèm đối chiếu đọc qua `GET /api/products` và `GET /api/products/:id`).
>
> Quay lại quy trình kiểm thử hộp đen thuần đặc tả từng bước (TUYỆT ĐỐI KHÔNG đọc mã nguồn `backend/server.js` hay `backend/database.js` cho phân hệ Products trong bước này — chỉ sử dụng `api_specification.md` Mục 3.1–3.4 & Mục 6 và Đặc tả SRS gốc của `FR-05`, `FR-06`, `FR-12`, `FR-15`, `SEC-01`–`SEC-07`).
>
> Thực hiện **Bước 1A — Sinh 20 test cases đầu tiên (`FR15-TC01` đến `FR15-TC20`)** lưu vào `api_testing/testcases/FR15_products_ai_draft.md`, phủ 2 nhóm kỹ thuật:
>
> 1. **Domain Partitions & Boundary Values** (`FR15-TC01` – `FR15-TC16`, 16 test cases):
>    - Happy path chuẩn cho cả 3 thao tác với `Authorization: Bearer {{admin_token}}`:
>      * Thêm mới sản phẩm hợp lệ (`POST /api/products`) với đủ 5 trường `name`, `price`, `description`, `imageUrl`, `category_id`.
>      * Cập nhật sản phẩm hợp lệ (`PUT /api/products/:id`) thay đổi tên, giá, mô tả.
>      * Xóa sản phẩm hợp lệ (`DELETE /api/products/:id`).
>    - Phân hoạch & giá trị biên cho `name`: rỗng `""`, chỉ khoảng trắng `"   "`, thiếu trường `name`, chuỗi quá dài (> 255 ký tự), và chuỗi tiếng Việt UTF-8 có dấu hợp lệ.
>    - Phân hoạch & giá trị biên cho `price`: biên bằng `0`, số âm (`-50000`), sai kiểu dữ liệu (chuỗi `"100000"` hoặc `null`), số cực lớn (`999999999999999`), và thiếu trường `price`.
>    - Phân hoạch cho `category_id`, `imageUrl` & tham số đường dẫn `:id`: `category_id` không tồn tại (`99999`), `imageUrl` sai định dạng URL (ví dụ `"not-a-valid-url"` hoặc `javascript:alert(1)`), và `:id` không tồn tại (`999999`) hoặc sai định dạng chữ (`abc`) khi gọi `PUT`/`DELETE /api/products/:id`.
>    - Cấu trúc HTTP/JSON request: body rỗng `{}`, JSON lỗi cú pháp (malformed JSON), và thiếu header `Content-Type: application/json`.
>
> 2. **Schema Validation** (`FR15-TC17` – `FR15-TC20`, 4 test cases):
>    - Xác thực hợp đồng JSON phản hồi khi `POST /api/products` thành công (`200`/`201`, `Content-Type: application/json`, trả về định danh sản phẩm mới tạo & thông báo) và đối chiếu lại đủ các trường qua `GET /api/products/:id`.
>    - Xác thực hợp đồng JSON phản hồi khi `PUT /api/products/:id` và `DELETE /api/products/:id` thành công.
>    - Xác thực cấu trúc JSON phản hồi lỗi đầu vào (`400 Bad Request`) và lỗi không tìm thấy (`404 Not Found`): phải là JSON sạch, không lộ stack trace hay thông báo lỗi SQLite.
>
> 3. Trình bày đúng định dạng bảng Markdown 9 cột như API 1 & 2 (`TC_ID`, `Category`, `Test_Title`, `Precondition`, `Request_Method_URL`, `Headers`, `Request_Body`, `Expected_Status`, `Expected_Response_Schema_Or_Rule`), mọi request đều gắn header `X-Student-Id: 23120273` (`{{StudentID}}`). Cuối file ghi chú các điểm đặc tả chưa quy định rõ.

### AI Output

1. **Tuân thủ hộp đen thuần đặc tả:** Tuyệt đối không đọc phần Products trong `backend/server.js` hay `backend/database.js`; chỉ sử dụng `api_specification.md` (Mục 3.1–3.4 & Mục 6) và SRS gốc `85af3ba:README.md` (`FR-05`, `FR-06`, `FR-12`, `FR-15`, `SEC-01`–`SEC-07`).
2. **Tạo tệp `api_testing/testcases/FR15_products_ai_draft.md` (20 test cases bảng Markdown 9 cột, gắn `X-Student-Id: {{StudentID}}`):**
   - **Domain Partitions & Boundary Values (`FR15-TC01` – `FR15-TC16`, 16 cases):**
     - `TC01`–`TC03`: Happy path cho đủ 3 thao tác Admin `POST /api/products` (kèm tên tiếng Việt UTF-8 có dấu đủ 5 trường), `PUT /api/products/:id`, và `DELETE /api/products/:id`.
     - `TC04`–`TC06` (`name`): rỗng `""` & toàn khoảng trắng `"   "`, thiếu trường `name`, và vượt biên > 255 ký tự (260 ký tự theo `FR-15`).
     - `TC07`–`TC10` (`price`): biên `0` & âm `-50000`, sai kiểu `"100000"` / `null`, cực lớn `999999999999999`, và thiếu trường `price`.
     - `TC11`–`TC13` (`category_id`, `imageUrl`, `:id`): `category_id = 99999` không tồn tại, `imageUrl` sai định dạng (`not-a-valid-url` & `javascript:alert(1)`), và `:id = 999999` / `abc` trên `PUT`/`DELETE`.
     - `TC14`–`TC16` (Cấu trúc request): body rỗng `{}`, JSON lỗi cú pháp, và thiếu header `Content-Type`.
   - **Schema Validation (`FR15-TC17` – `FR15-TC20`, 4 cases):**
     - `TC17`: Hợp đồng JSON `POST /api/products` thành công & đối chiếu đủ 6 trường qua `GET /api/products/:id`.
     - `TC18`: Hợp đồng JSON `PUT /api/products/:id` và `DELETE /api/products/:id` thành công.
     - `TC19`: Schema JSON lỗi đầu vào `400 Bad Request` sạch (không trả `id`, không lộ stack trace/SQL).
     - `TC20`: Schema JSON lỗi không tìm thấy `404 Not Found` sạch cho `:id = 999999`.
3. **Ghi chú 5 điểm đặc tả chưa quy định rõ** ở cuối file (`200` vs `201` & tên khóa định danh, yêu cầu `Authorization` Mục 3.3 vs `FR-12`, tính tùy chọn của `description`/`imageUrl`, trần giá `price`, và hành vi `PUT`/`DELETE` khi `:id` không tồn tại).

---

## Interaction 013 — Sinh tiếp 20 test cases Bước 1B thuần đặc tả (`FR15-TC21` – `FR15-TC40`: State Transitions & Security) cho API 3: `FR-15 (POST/PUT/DELETE /api/products)`

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 00:56:04

### User Prompt

> Tiếp tục quy trình kiểm thử hộp đen thuần đặc tả cho API 3 (`FR-15: POST/PUT/DELETE /api/products`). Vẫn TUYỆT ĐỐI KHÔNG đọc mã nguồn `backend/server.js` hay `backend/database.js` cho phân hệ Products ở bước này — chỉ sử dụng `api_specification.md` (Mục 3.1–3.4 & Mục 6) và Đặc tả SRS gốc (`FR-05`, `FR-06`, `FR-12`, `FR-15`, `SEC-01` – `SEC-07`).
>
> Thực hiện **Bước 1B — Nối tiếp 20 test cases (`FR15-TC21` đến `FR15-TC40`)** vào cuối file `api_testing/testcases/FR15_products_ai_draft.md` (giữ nguyên định dạng bảng 9 cột của Bước 1A, mọi request đều gắn header `X-Student-Id: 23120273` (`{{StudentID}}`)), phủ trọn 2 nhóm kỹ thuật còn lại:
>
> 1. **State Transitions — Vòng đời CRUD Sản phẩm (`FR-15` liên đới `FR-05`, `FR-06`)** (`FR15-TC21` – `FR15-TC28`, 8 test cases):
>    - **Vòng đời CRUD đầy đủ (`Create → Read → Update → Read → Delete → Read 404`):** Tạo sản phẩm mới (`POST`) → kiểm tra xuất hiện trong `GET /api/products/:id` và `GET /api/products?search=` → sửa (`PUT`) → kiểm tra giá trị mới → xóa (`DELETE`) → xác nhận `GET /api/products/:id` trả `404`.
>    - **Chặn cập nhật sau khi xóa (`DELETED → PUT`):** Gọi `PUT /api/products/{{deletedId}}` sau khi sản phẩm đã bị xóa (kỳ vọng `404 Not Found`, không khôi phục/tạo lại bản ghi).
>    - **Chặn xóa lặp (`DELETED → DELETE`):** Gọi `DELETE /api/products/{{deletedId}}` lần thứ 2 trên sản phẩm đã xóa (kỳ vọng `404 Not Found`).
>    - **Cô lập dữ liệu khi cập nhật (`FR-15`):** Tạo 2 sản phẩm A và B → cập nhật sản phẩm A → kiểm tra sản phẩm B vẫn giữ nguyên trạng thái và giá trị cũ.
>    - **Cô lập dữ liệu khi xóa:** Tạo 2 sản phẩm A và B → xóa sản phẩm A → kiểm tra sản phẩm B vẫn tồn tại bình thường qua `GET /api/products/{{idB}}` (`200 OK`).
>    - **Chuyển đổi danh mục khi cập nhật (`category_id`):** Tạo sản phẩm thuộc `category_id = 1` → cập nhật chuyển sang `category_id = 2` (kỳ vọng `200 OK`, đọc lại đúng `category_id = 2`); và kiểm tra không cho chuyển sang `category_id = 99999` không tồn tại.
>    - **Cập nhật thiếu trường (Partial Update trên `PUT`):** Gọi `PUT /api/products/{{productId}}` chỉ truyền `{"price": 300000}` (thiếu `name`, `description`, `category_id`) — xác minh từ chối `400 Bad Request` hoặc giữ nguyên dữ liệu cũ, tuyệt đối không ghi đè `name = null`.
>    - **Bảo toàn trạng thái cũ khi `PUT` dữ liệu không hợp lệ:** Gọi `PUT /api/products/{{productId}}` với `{"name": "", "price": -50000, "category_id": 1}` — kỳ vọng từ chối `400 Bad Request` và kiểm tra `GET /api/products/{{productId}}` vẫn giữ nguyên tên & giá ban đầu.
>
> 2. **Security — Kiểm thử bảo mật bám sát `SEC-01` đến `SEC-07` & `FR-12`** (`FR15-TC29` – `FR15-TC40`, 12 test cases):
>    - Ghi rõ mã `SEC-0x` tương ứng vào cột `Category` hoặc `Test_Title`:
>      * **Missing Authorization (`SEC-02`) trên `POST /api/products`:** Khách chưa đăng nhập gọi thêm sản phẩm (kỳ vọng `401 Unauthorized`).
>      * **Missing Authorization (`SEC-02`) trên `PUT /api/products/:id` và `DELETE /api/products/:id`:** Khách chưa đăng nhập gọi sửa/xóa sản phẩm (kỳ vọng `401 Unauthorized`).
>      * **Tampered / Invalid JWT (`SEC-02`) trên `POST /api/products`:** Gửi token sai chữ ký (kỳ vọng `401`/`403`, không tạo sản phẩm).
>      * **Wrong Auth Scheme (`SEC-02`):** Gửi `Authorization: Basic {{admin_token}}` thay vì `Bearer` khi gọi `POST /api/products` (kỳ vọng `401 Unauthorized`).
>      * **Role Escalation (`SEC-03`, `FR-12`) — User thường gọi `POST /api/products`:** Dùng token của `test@eshop.com` (`role = 'user'`) cố thêm sản phẩm mới (phải bị chặn `403 Forbidden`).
>      * **Role Escalation (`SEC-03`, `FR-12`) — User thường gọi `PUT /api/products/:id`:** Dùng token user thường cố sửa giá sản phẩm xuống `1` VND (phải bị chặn `403 Forbidden`, giá cũ giữ nguyên).
>      * **Role Escalation (`SEC-03`, `FR-12`) — User thường gọi `DELETE /api/products/:id`:** Dùng token user thường cố xóa sản phẩm (phải bị chặn `403 Forbidden`, sản phẩm vẫn tồn tại).
>      * **SQL Injection trong `name`/`description` (`SEC-05`):** Gửi payload `' OR '1'='1' --` và Stacked Query `SP Test'; DROP TABLE products; --` trên `POST /api/products` (Parameterized Query xử lý an toàn, không `500`, bảng `products` nguyên vẹn).
>      * **SQL Injection qua tham số đường dẫn `:id` (`SEC-05`):** Gửi `DELETE /api/products/1 OR 1=1` hoặc `PUT /api/products/1 OR 1=1` — phải bị vô hiệu hóa hoàn toàn, tuyệt đối không xóa/sửa hàng loạt toàn bộ bảng `products`.
>      * **Stored XSS trong `name` và `description` (`SEC-04`):** Gửi `<script>alert('xss')</script>` trong `name` và `<img src=x onerror=alert(1)>` trong `description` trên `POST /api/products`, kiểm tra lại qua `GET /api/products/:id` (Content-Type `application/json`, sanitize/escape an toàn chống Stored XSS).
>      * **Mass Assignment ghi đè `id` (`SEC-02`):** Gửi `{"id": 1, "name": "Overwrite Attempt", "price": 1000, "description": "Test", "imageUrl": "", "category_id": 1}` lên `POST /api/products` — phải bỏ qua trường `id: 1` (tự sinh ID mới tăng dần, không ghi đè sản phẩm `id = 1` có sẵn).
>      * **HTTP Method Security (`SEC-02`):** Gọi sai phương thức `DELETE /api/products` (không có `:id`, tránh xóa cả bảng) hoặc `PATCH /api/products/1` (kỳ vọng `404`/`405`).
>
> 3. Cuối file, thêm bảng thống kê nhanh số lượng test cases theo từng nhóm (tổng đúng 40 cases).

### AI Output

1. **Tuân thủ hộp đen thuần đặc tả:** Tiếp tục không đọc phần Products trong `backend/server.js` hay `backend/database.js`; chỉ sử dụng `api_specification.md` (Mục 3.1–3.4 & Mục 6) và SRS gốc `85af3ba:README.md` (`FR-05`, `FR-06`, `FR-12`, `FR-15`, `SEC-01`–`SEC-07`).
2. **Nối tiếp 20 test cases (`FR15-TC21` – `FR15-TC40`) vào bảng 9 cột trong `api_testing/testcases/FR15_products_ai_draft.md`:**
   - **State Transitions (`FR15-TC21` – `FR15-TC28`, 8 cases):**
     - `TC21`: Vòng đời CRUD đầy đủ `Create → Read/Search → Update → Read → Delete → Read 404`.
     - `TC22` – `TC23`: Chặn `PUT` và `DELETE` lặp trên ID đã xóa (`404 Not Found`).
     - `TC24` – `TC25`: Cô lập dữ liệu giữa SP A và SP B khi cập nhật (`FR-15`) và khi xóa.
     - `TC26`: Chuyển đổi danh mục hợp lệ `1 → 2` (`200 OK`) vs. từ chối `category_id = 99999` (`400 Bad Request`).
     - `TC27` – `TC28`: Partial Update thiếu trường trên `PUT` (cấm ghi đè `name = null`) và bảo toàn trạng thái cũ khi `PUT` dữ liệu lỗi (`400 Bad Request`).
   - **Security (`FR15-TC29` – `FR15-TC40`, 12 cases):**
     - `TC29` – `TC32` (`SEC-02`): Thiếu `Authorization` trên `POST`/`PUT`/`DELETE` (`401`), JWT sửa chữ ký (`401`/`403`), sai scheme `Basic` (`401`).
     - `TC33` – `TC35` (`SEC-03`, `FR-12`): Leo thang đặc quyền User thường gọi `POST`, `PUT` (hạ giá `1` VND), và `DELETE /api/products/:id` (`403 Forbidden`).
     - `TC36` – `TC37` (`SEC-05`): SQL Injection trong `name`/`description` (`' OR '1'='1' --` và `DROP TABLE products`) và SQL Injection qua path `:id` (`1 OR 1=1`).
     - `TC38` (`SEC-04`): Stored XSS trong `name` (`<script>alert('xss')</script>`) và `description` (`<img src=x onerror=alert(1)>`).
     - `TC39` – `TC40` (`SEC-02`): Mass Assignment truyền `"id": 1` lên `POST /api/products` và HTTP Method Security (`DELETE /api/products`, `PATCH /api/products/1` → `404`/`405`).
3. **Bổ sung bảng thống kê cuối file:** Tổng đúng **40 test cases** (`16` Domain Partitions & BVA + `4` Schema Validation + `8` State Transitions + `12` Security = `40` cases, vượt mốc `≥ 35 cases/API`).

---

## Interaction 014 — Thực hiện Bước 2: Audit (Human Review) và hiệu chỉnh 40 test cases FR-15 (`POST/PUT/DELETE /api/products`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 01:05:50

### User Prompt

> Thực hiện **Bước 2 — Audit (Human Review)** cho toàn bộ 40 test cases trong `api_testing/testcases/FR15_products_ai_draft.md`.
>
> Bây giờ bạn ĐƯỢC PHÉP đọc mã nguồn `backend/server.js` (toàn bộ các route liên quan: `authenticateToken`, `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`, và `GET /api/categories`) cùng bảng `products`, `categories` trong `backend/database.js` để xác minh:
> - Mã HTTP (`200` vs `201`) và cấu trúc JSON trả về thực tế của `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`, `GET /api/products/:id` (tên cột thực tế: `id`, `name`, `price`, `description`, `imageUrl` hay `image_url`, `category_id`...) và tên khóa lỗi JSON (`error` hay `message`).
> - Cơ chế bảo mật `FR-12`, `SEC-02`, `SEC-03`: các route `POST/PUT/DELETE /api/products` có gắn `authenticateToken` và có kiểm tra `req.user.role === 'admin'` hay không?
> - Validation đầu vào (`name` rỗng/quá 255 ký tự, `price <= 0`/sai kiểu/thiếu, `category_id` không tồn tại, `imageUrl`, thiếu `Content-Type` trên Express 5).
> - Hành vi với `:id` không tồn tại hoặc đã bị xóa (có kiểm tra `this.changes === 0` để trả `404` không, hay trả `200 OK` giả?), hành vi Partial Update trên `PUT` (có ghi đè `null` lên cột bị thiếu không?), SQL Injection (`SEC-05`) và Stored XSS (`SEC-04`).
>
> Yêu cầu tạo tệp `api_testing/testcases/FR15_products_audited.md` với quy tắc nghiêm ngặt sau:
> 1. **Tóm tắt đối chiếu Spec vs. Implementation** (1 bảng ngắn 6–8 dòng ở đầu file): phân biệt rõ đâu là chi tiết đặc tả bỏ ngỏ cần chốt theo Implementation (ví dụ `200 OK`, tên khóa JSON trả về, tên cột `imageUrl`, khóa lỗi `error`, mã `403` cho sai JWT, `404` cho sai method) và đâu là **sai lệch/lỗi thật của SUT so với SRS `FR-12`, `FR-15`, `SEC-02`–`SEC-05`**.
> 2. **Bảng Audit đầy đủ cho từng test case từ `FR15-TC01` đến `FR15-TC40`:**
>    - Gắn đúng 1 nhãn: **`VALID`** | **`INVALID`** | **`INCOMPLETE`** cho **từng** test case kèm cột `Audit_Reasoning` (giải thích cụ thể bằng tiếng Việt) và cột `Corrected_Spec` (cách sửa dứt khoát cho mọi case `INVALID` hoặc `INCOMPLETE`).
>    - Phải phản ánh đúng các lỗi phát hiện qua Human Review:
>      * Gắn `INVALID` cho các case thiết kế sai/trộn mục tiêu/lạc endpoint/mâu thuẫn oracle (như `FR15-TC09` chốt lại rõ ràng cho biên giá cực lớn, `FR15-TC12` tách dứt khoát khỏi XSS để chuyên kiểm tra `imageUrl` sai định dạng `"not-a-valid-url"`, `FR15-TC20` đổi request chính sang `DELETE /api/products/999999` đúng phạm vi `FR-15`, `FR15-TC26` tách riêng chỉ test chặn đổi sang `category_id: 99999` trả `400`, `FR15-TC27` chốt oracle bất biến cho Partial Update cấm ghi đè `name = null` — rà thêm các case khác nếu thấy sai bản chất).
>      * Gắn `INCOMPLETE` cho các case có kỳ vọng nước đôi (`200/201`, `400/404`, `400/415`, `401/403`, `404/405`), dùng placeholder (`TC06`), gộp nhiều requests/payloads vào 1 dòng (`TC04`, `TC07`, `TC08`, `TC13`, `TC17`, `TC18`, `TC21`, `TC24`, `TC25`, `TC30`, `TC36`, `TC37`, `TC38`, `TC40`), chưa chốt khóa JSON lỗi `error`, hoặc thiếu bước tự tạo/dọn sản phẩm cô lập trong Pre-request (`self-contained`) để không làm bẩn các sản phẩm seed (`id = 1..`).
>    - **Nguyên tắc vàng khi hiệu chỉnh (`Corrected_Spec`):**
>      * Chốt mã HTTP và khóa JSON đơn trị để viết script Postman/Newman chạy được; lưu ý **tuyệt đối không sửa/xóa các sản phẩm seed (`id = 1..`)**, mọi case test `PUT`/`DELETE` phải tự `POST /api/products` tạo sản phẩm tạm của riêng mình trong Pre-request.
>      * **KHÔNG bẻ cong Expected Result theo lỗi của SUT:** mọi điểm SUT làm sai SRS/Security đều giữ nguyên kỳ vọng chuẩn và ghi chú `[Expected FAIL on current SUT -> Genuine Bug / Potential Bug]`.
> 3. Cuối file, thêm **Bảng thống kê kết quả Audit** (số lượng và tỷ lệ `VALID`, `INVALID`, `INCOMPLETE` trên tổng 40 cases, cộng đủ 40 không trùng không sót).

### AI Output

1. **Đối chiếu mã nguồn thực tế (`backend/server.js:141–278` & `backend/database.js:23–26, 64–71`) với Spec:**
   - **Chi tiết đặc tả bỏ ngỏ được chốt theo Implementation:**
     - `POST /api/products` trả `200 OK` `{ message: "Product created", id }`; `PUT` trả `200 OK` `{ message: "Product updated" }`; `DELETE` trả `200 OK` `{ message: "Product deleted" }`; `GET /api/products/:id` trả 6 cột `{ id, name, price, description, imageUrl, category_id }`; khóa lỗi là `error`, sai JWT là `403`, sai method là `404`.
   - **Các lỗi thật nghiêm trọng của SUT phát hiện so với SRS/Security:**
     - **Bỏ trống hoàn toàn xác thực & phân quyền (`FR-12`, `SEC-02`, `SEC-03` — `server.js:167,179,191`):** Cả `POST`, `PUT`, `DELETE /api/products` không gắn `authenticateToken` và không kiểm tra `role === 'admin'` → khách vãng lai/token giả/user thường đều thao tác được (`200 OK`).
     - **Lỗi ngầm trong `GET /api/products/:id` (`server.js:161–162`):** Trả `200 OK {}` thay vì `404` khi không tìm thấy sản phẩm, và **ép `row.price = row.price.toString()` thành chuỗi khi `row.id % 2 === 0`** (thậm chí crash `500 TypeError` nếu ID chẵn có `price = null`!).
     - **Thiếu toàn bộ Input Validation & Crash `500` thiếu `Content-Type`:** Chấp nhận `""`, `"   "`, thiếu trường, `name` 260 ký tự, `price <= 0`/chuỗi/`null`, `category_id = 99999`, `imageUrl` hỏng, `{}` với `200 OK`; thiếu `Content-Type` trên Express 5 văng `500 TypeError`; JSON lỗi cú pháp lộ stack trace `body-parser`.
     - **Fake `200 OK` trên ID không tồn tại / đã xóa (`server.js:181,192`):** Không kiểm tra `this.changes === 0` nên `PUT`/`DELETE /999999` hoặc ID đã xóa vẫn trả `200 OK`.
     - **Partial `PUT` ghi đè `NULL` (`server.js:180–183`):** Gửi `{"price": 300000}` xóa trắng `name`, `description`, `imageUrl`, `category_id` thành `NULL`.
     - **Stored XSS (`SEC-04`) & SQLi tìm kiếm (`SEC-05` dòng 144):** Lưu/trả raw `<script>` và `onerror=` (`TC38`); `GET /api/products?search=` nối chuỗi SQL trực tiếp (sẽ mở rộng ở Bước 3!).
2. **Kết quả Audit 40 test cases lưu tại `api_testing/testcases/FR15_products_audited.md`:**
   - **`VALID`: 7 cases (`17.5%`)** — `TC05`, `TC10`, `TC14`, `TC15`, `TC29`, `TC32`, `TC33`.
   - **`INVALID`: 5 cases (`12.5%`)** — `TC09`, `TC12`, `TC20`, `TC26`, `TC27`.
   - **`INCOMPLETE`: 28 cases (`70.0%`)** — `TC01`–`TC04`, `TC06`–`TC08`, `TC11`, `TC13`, `TC16`–`TC19`, `TC21`–`TC25`, `TC28`, `TC30`, `TC31`, `TC34`–`TC40`.
   - Toàn bộ 33 cases `INVALID` + `INCOMPLETE` đã được hiệu chỉnh dứt khoát về dạng đơn trị, tự lập (tự `POST` tạo & `DELETE` dọn sản phẩm tạm, tuyệt đối không làm bẩn seed `id = 1..5`), sẵn sàng cho Bước 3 Extend.


---

## Interaction 015 — Thực hiện Bước 3: Extend 6 test cases mở rộng (`FR15-TC41` – `FR15-TC46`) & hợp nhất 46 cases hoàn chỉnh cho API 3: `FR-15 (POST/PUT/DELETE /api/products)`

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 01:44:32

### User Prompt

> Thực hiện **Bước 3 — Extend (Mở rộng test cases do sinh viên tự thiết kế mà AI bỏ sót)** cho API 3 (`FR-15: POST/PUT/DELETE /api/products`), dựa trên kết quả Audit tại `api_testing/testcases/FR15_products_audited.md` và đối chiếu trực tiếp `backend/server.js` / `backend/database.js`.
>
> 1. Tạo tệp `api_testing/testcases/FR15_products_extended.md` chứa **6 test cases mở rộng (`FR15-TC41` đến `FR15-TC46`)** tập trung vào Security, State Transitions và lỗi ẩn trong triển khai mà bản nháp AI hoàn toàn bỏ sót (lưu ý mọi case phải tự tạo và tự dọn xóa sản phẩm tạm, tuyệt đối không đụng vào sản phẩm seed `id = 1..5`):
>    - **`FR15-TC41` [Schema Validation & Hidden Defect — `FR-15` ↔ `FR-06` Lỗi ép kiểu `price` thành `string` trên sản phẩm có ID chẵn (`id % 2 === 0`)]:** Pre-request Admin `POST /api/products` tạo tuần tự 2 sản phẩm mới với `price: 150000` (chắc chắn thu được 1 ID lẻ và 1 ID chẵn), chọn đúng `tc41_even_id` (`id % 2 === 0`); Request chính gọi `GET /api/products/{{tc41_even_id}}`. Giữ kỳ vọng chuẩn: **`200 OK`** và `typeof jsonData.price === "number"` (`jsonData.price === 150000`), sau đó dọn xóa cả 2 sản phẩm tạm (`[Expected FAIL on current SUT: server.js:162 cố tình ép row.price = row.price.toString() khi row.id % 2 === 0 -> Genuine Hidden Type Bug!]`).
>    - **`FR15-TC42` [State Transitions & Crash — `FR-15` ↔ `FR-06` Tạo sản phẩm thiếu `price` ở ID chẵn gây crash `500 TypeError` khi đọc chi tiết]:** Pre-request Admin `POST /api/products` với body thiếu `price` (`{"name": "NullPriceCrash_{{run_id}}", "description": "Crash test", "imageUrl": "", "category_id": 1}`) 1–2 lần cho đến khi nhận được `tc42_even_id` (`id % 2 === 0`); Request chính gọi `GET /api/products/{{tc42_even_id}}`. Kỳ vọng chuẩn: tuyệt đối không crash **`500 Internal Server Error`** và không lộ stack trace `TypeError` (dọn xóa các SP tạm cuối test). `[Expected FAIL on current SUT: server.js:162 gọi null.toString() văng HTTP 500 TypeError lộ đường dẫn backend/server.js -> Genuine Critical Crash Bug!]`.
>    - **`FR15-TC43` [Security — `SEC-04` Stored XSS qua giao thức `javascript:` trong `imageUrl`]:** Tách riêng khỏi `FR15-TC12`; Request chính Admin gửi `POST /api/products` với `{"name": "SP Image XSS", "price": 100000, "description": "Test", "imageUrl": "javascript:alert(1)", "category_id": 1}`. Chốt tiêu chí bảo mật `SEC-04`: hoặc từ chối **`400 Bad Request`**, hoặc nếu `200 OK` thì `GET /api/products/{{id}}` không được lưu nguyên chuỗi `javascript:alert(1)` (dọn xóa SP tạm cuối test). `[Expected FAIL on current SUT: returns 200 storing raw javascript:alert(1) -> Genuine Security Bug SEC-04!]`.
>    - **`FR15-TC44` [Security — `SEC-05` SQL Injection thực tế tại endpoint tìm kiếm liên đới `GET /api/products?search=`]:** Pre-request gọi `GET /api/products` đếm tổng sản phẩm hiện có (`tc44_total_count >= 5`); Request chính gọi `GET http://localhost:3000/api/products?search=NoSuchProduct_XYZ'%20OR%20'1'='1` (gắn `X-Student-Id: 23120273`). Giữ kỳ vọng chuẩn `SEC-05`: từ khóa không khớp sản phẩm nào phải trả mảng rỗng `[]` (`jsonData.length === 0`), tuyệt đối không bị `' OR '1'='1` thao túng trả về toàn bộ bảng `products` (`[Expected FAIL on current SUT: server.js:144 nối chuỗi trực tiếp LIKE '%${search}%', trả về toàn bộ bảng products -> Genuine Critical SQLi Bug SEC-05 (#140)!]`).
>    - **`FR15-TC45` [State Transitions — `FR-15` Chuyển danh mục hợp lệ (`1 → 2`) & Chặn cập nhật giá biên `price = 0` trên `PUT /api/products/:id`]:** Pre-request Admin tạo SP tạm `tc45_id` (`price: 300000`, `category_id: 1`), gọi `PUT` chuyển hợp lệ sang `category_id: 2` xác nhận `200 OK` và `category_id === 2` (tách nhánh hợp lệ từ `TC26`); Request chính gọi `PUT /api/products/{{tc45_id}}` với `price: 0` (`name: "SP Bien 0 PUT"`, `category_id: 2`). Giữ kỳ vọng chuẩn `FR-15`: **`400 Bad Request`** và `GET /api/products/{{tc45_id}}` vẫn bảo toàn `Number(price) === 300000` (dọn xóa SP tạm cuối test). `[Expected FAIL on current SUT: returns 200 overwriting price to 0 -> Genuine Bug FR-15!]`.
>    - **`FR15-TC46` [Security — `SEC-05` JSON Object & Array Injection trong `POST /api/products`]:** Request chính Admin gửi `POST /api/products` với payload kiểu phức hợp `{"name": ["Injected SP"], "price": {"$gt": 0}, "description": {"nested": true}, "imageUrl": "", "category_id": 1}`. Giữ kỳ vọng chuẩn: **`400 Bad Request`**, `typeof jsonData.error === "string"`, không tạo SP rác (`200`) và không crash `node-sqlite3` (`500`) (dọn xóa nếu SUT lỡ tạo). `[Expected FAIL on current SUT: lacks type validation -> Genuine Bug!]`.
>
> 2. Định dạng bảng cho 6 test cases gồm đầy đủ 10 cột chuẩn như API 1 & 2: `TC_ID`, `Category`, `Test_Title`, `Precondition`, `Request_Method_URL`, `Headers`, `Request_Body`, `Expected_Status`, `Expected_Response_Schema_Or_Rule`, **`Why_AI_Missed_It`** (phân loại rõ *Prompt Quality* / *Model Limitations* / *API/Implementation Characteristics* và giải thích cụ thể).
>
> 3. Tạo thêm file tổng hợp **`api_testing/testcases/FR15_products_final.md`** hợp nhất toàn bộ **46 test cases sẵn sàng thực thi** (40 cases đã hiệu chỉnh từ `FR15_products_audited.md` + 6 cases mở rộng `FR15-TC41`–`TC46`, bổ sung cột `Source`: `AI-Generated` / `Human-Extended` và `Audit_Label`), kèm bảng thống kê phân bổ theo `Source` và `Category`.

### AI Output

1. **Tạo tệp `api_testing/testcases/FR15_products_extended.md`** gồm bảng 10 cột chuẩn (có cột `Why_AI_Missed_It` phân loại rõ 3 nhóm nguyên nhân *Prompt Quality* / *Model Limitations* / *API/Implementation Characteristics*) và bảng tổng hợp **Gap Analysis Summary** cho **6 test cases mở rộng (`FR15-TC41` – `FR15-TC46`)** tự lập & tự dọn rác (không đụng 5 sản phẩm seed `id = 1..5`):
   - `FR15-TC41` (Schema Validation & Hidden Defect): Tạo tuần tự 2 SP mới lấy đúng `tc41_even_id` (`id % 2 === 0`), gọi `GET /api/products/{{tc41_even_id}}` bắt lỗi ép kiểu `price` thành `string` ở `server.js:162`.
   - `FR15-TC42` (State Transitions & Crash): Tạo SP thiếu `price` cho đến khi có `tc42_even_id` (`id % 2 === 0`), gọi `GET /api/products/{{tc42_even_id}}` bắt lỗi dây chuyền crash `500 TypeError` (`null.toString()`) lộ stack trace `backend/server.js`.
   - `FR15-TC43` (Security `SEC-04`): Tách riêng từ `TC12`, kiểm tra Stored XSS giao thức `javascript:alert(1)` trong `imageUrl` kèm hậu kiểm `GET /api/products/:id`.
   - `FR15-TC44` (Security `SEC-05`): Kiểm tra SQL Injection thực tế tại endpoint tìm kiếm liên đới `GET /api/products?search=NoSuchProduct_XYZ'%20OR%20'1'='1` (`server.js:144`, Issue `#140`).
   - `FR15-TC45` (State Transitions `FR-15`): Tách nhánh chuyển danh mục hợp lệ `1 → 2` từ `TC26` trong Pre-request và kiểm thử chặn giá biên `price = 0` trên `PUT /api/products/:id`.
   - `FR15-TC46` (Security `SEC-05`, Input Type Safety): Kiểm tra JSON Object & Array Injection (`name: [...]`, `price: {"$gt": 0}`, `description: {"nested": true}`) trong `POST /api/products`.
2. **Tạo tệp tổng hợp `api_testing/testcases/FR15_products_final.md`** hợp nhất trọn bộ **46 test cases chuẩn hóa sẵn sàng thực thi** (`FR15-TC01` – `FR15-TC46`, bảng 11 cột bổ sung `Source` & `Audit_Label`), kèm 2 bảng thống kê:
   - **Theo `Source` & `Audit_Label`:** `AI-Generated` — `7 VALID` (`15.2%`) + `5 INVALID (Fixed)` (`10.9%`) + `28 INCOMPLETE (Fixed)` (`60.9%`); `Human-Extended` — `6` (`13.0%`); **Tổng = `46` (`100.0%`)**.
   - **Theo `Category`:** `16` Domain Partitions & Boundary Values (`TC01`–`TC16`) + `5` Schema Validation (`TC17`–`TC20`, `TC41`) + `10` State Transitions (`TC21`–`TC28`, `TC42`, `TC45`) + `15` Security (`TC29`–`TC40`, `TC43`, `TC44`, `TC46`) = **`46` test cases**.
3. **Cập nhật nhật ký AI:** Đã ghi nối tiếp `Interaction 015` vào `docs/AI_Audit_Report_HW06.md`.


---

## Interaction 016 — Thực hiện Bước 4: Execute (Mở rộng Postman Collection lên 138 requests & Chạy Newman cho API 3: `FR-15`)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 08:40:10

### User Prompt

> Thực hiện **Bước 4 — Execute (Mở rộng Postman Collection & Chạy Newman)** cho API 3 (`FR-15: POST/PUT/DELETE /api/products`) dựa trên đầy đủ 46 test cases trong `api_testing/testcases/FR15_products_final.md`.
>
> Yêu cầu kỹ thuật bắt buộc:
> 1. **Mở rộng (KHÔNG ghi đè mất) Postman Collection hiện có** tại `api_testing/postman/EShop_HW06_23120273.postman_collection.json`:
>    - Giữ nguyên Collection-level Pre-request Script (tự động gắn `X-Student-Id: 23120273`, in log `[HW06-Student-Header]` ra Console, khởi tạo `run_id`) và giữ nguyên toàn bộ 2 thư mục cũ (`01 - FR-02 Login` 46 requests và `02 - FR-08 Checkout` 46 requests).
>    - Tạo script build sạch (ví dụ `api_testing/postman/build_fr15_collection.js`) để nối thêm thư mục con thứ 3: **`03 - FR-15 Products (POST/PUT/DELETE /api/products)`** chứa đầy đủ **46 requests** từ `FR15-TC01` đến `FR15-TC46` (nâng tổng toàn bộ Collection lên đúng **138 requests**).
>    - Đảm bảo thư mục `03 - FR-15 Products` chạy độc lập hoàn toàn (`self-contained`) khi truyền `--folder`, tự đăng nhập `admin_token` (`admin@eshop.com` / `Admin123!`) và `user_token` (`test@eshop.com` / `Test1234!`) khi cần.
>
> 2. **Quy tắc bảo vệ dữ liệu seed & xử lý kỹ thuật cho các case đặc biệt trong Newman:**
>    - **Tuyệt đối không sửa/xóa 5 sản phẩm seed (`id = 1..5`).** Mọi test case tạo sản phẩm tạm — kể cả những case âm tính bị SUT trả `200 OK` kèm `id` do thiếu validation hoặc thiếu auth (`TC04`–`TC08`, `TC10`–`TC12`, `TC14`, `TC19`, `TC29`, `TC31`–`TC33`, `TC38`, `TC43`, `TC46`) — phải tự gọi `DELETE /api/products/{{createdId}}` trong Test Script để dọn sạch rác sau khi assert xong.
>    - **Post-response `pm.sendRequest`:** Các case có hậu kiểm (`TC01`–`TC03`, `TC09`, `TC17`, `TC24`–`TC28`, `TC34`–`TC39`, `TC43`, `TC45`) phải đặt `pm.test(...)` bên trong callback của `pm.sendRequest` để Newman đợi và ghi nhận đúng Pass/Fail (và dọn xóa SP tạm sau khi hậu kiểm xong).
>    - `FR15-TC15` (Malformed JSON): giữ raw body thiếu dấu `}` kèm header tường minh `Content-Type: application/json`, assert `400` và không lộ stack trace (`node_modules`, `at parse`).
>    - `FR15-TC16` (Thiếu `Content-Type`): chạy `pm.request.headers.remove('Content-Type')` trong Pre-request Script để kích hoạt đúng nhánh crash Express 5.
>    - `FR15-TC29`, `FR15-TC30` (Thiếu `Authorization`): chạy `pm.request.headers.remove('Authorization')` cho request chính (riêng `TC30` Pre-request vẫn dùng `admin_token` tạo SP tạm, thử `PUT` không có `Authorization`, rồi dọn xóa bằng `admin_token` cuối test).
>    - `FR15-TC41` (Lỗi ép kiểu `price` trên ID chẵn): Pre-request tạo tuần tự 2 SP tạm (`price: 150000`), chọn đúng ID chẵn gán vào `tc41_even_id`, lưu cả 2 ID để dọn xóa cuối test; Request chính `GET /api/products/{{tc41_even_id}}` assert `200 OK` và `typeof jsonData.price === "number"` (`jsonData.price === 150000`).
>    - `FR15-TC42` (Crash `500` thiếu `price` trên ID chẵn): Pre-request gửi `POST /api/products` thiếu `price` 1–2 lần cho đến khi nhận được ID chẵn `tc42_even_id` (lưu toàn bộ ID tạm đã tạo); Request chính `GET /api/products/{{tc42_even_id}}` assert không trả `500` và không lộ `TypeError` / `backend`, sau đó dọn xóa toàn bộ ID tạm đã tạo.
>    - `FR15-TC44` (SQLi `GET /api/products?search=`): giữ nguyên chuỗi query `NoSuchProduct_XYZ'%20OR%20'1'='1` (tránh bị encode sai), assert `200 OK` và `jsonData.length === 0`.
>
> 3. **Chạy thực tế bằng Newman** vào backend đang chạy tại `http://localhost:3000` với flag `--folder "03 - FR-15 Products (POST/PUT/DELETE /api/products)"`:
>    - Xuất đồng thời 2 báo cáo:
>      * HTML Report: `api_testing/reports/FR15_newman_report.html` (`htmlextra`)
>      * JSON Report: `api_testing/reports/FR15_newman_result.json`
>    - Tổng hợp bảng thống kê Newman CLI thực tế (Iterations, HTTP Requests, Pre-request/Test Scripts, Assertions Pass/Fail, **danh sách chính xác các TC Pass và TC Fail kèm mã HTTP thực tế & nguyên nhân lỗi**). Xác nhận **0 lỗi JS runtime** và kiểm tra lại `GET /api/products` cuối phiên xác nhận 5 sản phẩm seed `id = 1..5` còn nguyên vẹn, không còn rác sản phẩm tạm.

### AI Output

1. **Mở rộng Postman Collection bằng `api_testing/postman/build_fr15_collection.js`:**
   - Giữ nguyên Collection-level Pre-request Script (`X-Student-Id: 23120273`, log `[HW06-Student-Header]`, `run_id`) và giữ nguyên toàn bộ 2 thư mục cũ (`01 - FR-02 Login` 46 requests và `02 - FR-08 Checkout` 46 requests).
   - Nối thêm thư mục thứ 3 **`03 - FR-15 Products (POST/PUT/DELETE /api/products)`** gồm đủ **46 requests** (`FR15-TC01` – `FR15-TC46`), nâng tổng toàn bộ `api_testing/postman/EShop_HW06_23120273.postman_collection.json` lên đúng **3 folders / 138 requests**.
   - Cài cơ chế bảo vệ dữ liệu seed `cleanupProduct(id)` có chốt chặn `numId > 5` (tuyệt đối không chạm `id = 1..5`) và tự động dọn xóa sản phẩm tạm sau mọi test case (kể cả các case âm tính bị SUT trả `200 OK`).
2. **Hai phát hiện thực nghiệm quan trọng trong quá trình thực thi Newman:**
   - **Phát hiện 1 (`FR15-TC42` gây sập toàn bộ tiến trình Node.js — Remote DoS):** Do `server.js:162` (`row.price = row.price.toString()`) chạy trong callback bất đồng bộ `db.get`, khi `price === null` trên ID chẵn sẽ văng **Uncaught `TypeError`**, làm **crash và thoát hẳn tiến trình `node server.js` (`exit code 1`, `read ECONNRESET`)** thay vì chỉ trả HTTP `500`! Nhờ phát hiện này, đã bố trí `FR15-TC42` chạy **cuối cùng** trong thư mục (sau `TC46`) để không gây `ECONNREFUSED` dây chuyền sang `TC43`–`TC46`, đồng thời siết assertion bắt rõ cả `ECONNRESET` lẫn `500`.
   - **Phát hiện 2 (Hoàn thiện payload SQLi cho `FR15-TC44`):** Do `server.js:144` nối chuỗi `LIKE '%${searchQuery}%'` có dấu `%'` ở đuôi, chuỗi `NoSuchProduct_XYZ' OR '1'='1` tạo ra `'1'='1%'` (sai) nên không khai thác được; bổ sung chú thích SQL `' --` (`NoSuchProduct_XYZ' OR '1'='1' --`) và cập nhật đồng bộ vào `FR15_products_extended.md`, `FR15_products_final.md` và `build_fr15_collection.js` để kích hoạt đúng lỗi SQLi thực tế làm rò rỉ toàn bộ `5/5` sản phẩm.
3. **Kết quả chạy Newman thực tế (`03 - FR-15 Products (POST/PUT/DELETE /api/products)`):**
   - Báo cáo đã xuất: `api_testing/reports/FR15_newman_report.html` (1.05 MB) và `api_testing/reports/FR15_newman_result.json` (28.6 MB).
   - **Thống kê Newman CLI:** `1` Iteration (`0` failed), `46` Items, `138` HTTP Requests (`1` lỗi socket `read ECONNRESET` do `FR15-TC42` làm sập server), `92` Pre-request Scripts (`0` failed), `46` Test Scripts (`0` failed), **`0` lỗi JS runtime**, **`91` Assertions (`28 Passed` / `63 Failed`)**, thời gian chạy **`5.28s`**.
   - **Phân bổ Pass / Fail theo 46 Test Cases:**
     - **10 PASS (`21.7%`):** `FR15-TC01`, `TC02`, `TC09`, `TC17` *(trúng ID lẻ nên pass giả, đối lập trực tiếp với `TC41`!)*, `TC18`, `TC24`, `TC25`, `TC36`, `TC39`, `TC40`.
     - **36 FAIL (`78.3%` — 100% là lỗi thật của SUT, trong đó 6/6 Human-Extended đều FAIL):**
       - Thiếu Validation đầu vào `FR-15` (`TC04`–`TC08`, `TC10`–`TC12`, `TC14`, `TC19`, `TC26`, `TC28`, `TC45`, `TC46` — đều trả `200 OK` thay vì `400`).
       - Lỗi cấu trúc request Express 5 / `body-parser` (`TC15`: `400` lộ HTML stack trace `node_modules`; `TC16`: crash `500 TypeError` khi thiếu `Content-Type`).
       - Lỗi `:id` không tồn tại / đã xóa trả fake `200 OK` hoặc `200 {}` (`TC03`, `TC13`, `TC20`, `TC21`, `TC22`, `TC23`, `TC37`).
       - Partial `PUT` ghi đè `NULL` lên `name`/`category_id` (`TC27`).
       - Lỗ hổng Auth & RBAC nghiêm trọng `FR-12`/`SEC-02`/`SEC-03` (`TC29`–`TC35` — toàn bộ trả `200 OK` cho khách ẩn danh, JWT giả, scheme `Basic`, và user thường).
       - Stored XSS `SEC-04` (`TC38` `<script>`/`onerror=`, `TC43` `javascript:alert(1)`).
       - SQL Injection thực tế `SEC-05` (`TC44` rò rỉ `5/5` sản phẩm qua `GET /api/products?search=`).
       - Lỗi ẩn ID chẵn (`TC41`: `price` bị ép thành chuỗi `'150000'` trên ID `42`; `TC42`: `null.toString()` làm sập tiến trình `node server.js` với `read ECONNRESET` / exit code `1`).
4. **Xác minh tính toàn vẹn dữ liệu seed:** Kiểm tra bảng `products` trong `backend/database.sqlite` sau khi chạy xác nhận còn nguyên vẹn đúng **5 sản phẩm seed (`id = 1..5`)**, không còn rác sản phẩm tạm.


---

## Interaction 017 — Thực hiện Bước 5A: Xuất file Excel Test Cases chuẩn mẫu bộ môn (138 TCs) & Chạy Newman tổng hợp cả 3 thư mục

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 10:52:12

### User Prompt

> Thực hiện **Bước 5A — Xuất file Excel Test Cases chuẩn mẫu bộ môn & Tạo Báo cáo Newman tổng hợp (138 TCs)**.
>
> 1. **Tạo file Excel hoàn chỉnh `api_testing/23120273_HW06_Test_Cases.xlsx`** bằng script Python (`openpyxl`) đọc trực tiếp bản gốc `Test cases_Template_En.xlsx` (KHÔNG sửa đè file template gốc), kết hợp dữ liệu từ 3 tệp `FR02_login_final.md`, `FR08_checkout_final.md`, `FR15_products_final.md` và kết quả thực thi thật trong 3 tệp `FR02_newman_result.json`, `FR08_newman_result.json`, `FR15_newman_result.json`:
>    - **Sheet 1 (`Function list`):** Giữ nguyên header mẫu (`ID | Function Name | Function detail | Remark`) và điền đủ 3 dòng:
>      * `01` | `FR-02: Login & Account Lockout` | `POST /api/login (46 test cases: 40 AI-Generated audited + 6 Human-Extended)`
>      * `02` | `FR-08: Checkout & Order Lifecycle` | `POST /api/checkout & Order State Machine (46 test cases: 40 AI-Generated audited + 6 Human-Extended)`
>      * `03` | `FR-15: Product Management CRUD` | `POST/PUT/DELETE /api/products (46 test cases: 40 AI-Generated audited + 6 Human-Extended)`
>    - **Sheet 2 (`Test cases`):**
>      * Giữ nguyên 10 cột gốc (`A–J`: `ID`, `Test case name`, `Precondition`, `Test step`, `Expected Result`, `Actual Result`, `Status`, `Tester`, `Tested Date`, `Remark`) và mở rộng 4 cột `K–N` (`Category`, `Source`, `AI Audit Label`, `Audit / Extension Reasoning`).
>      * Đặt 3 dòng phân cách chuẩn theo mẫu (`Function 01: FR-02 Login`, `Function 02: FR-08 Checkout`, `Function 03: FR-15 Product Management CRUD`), đánh mã `01 - 001`..`01 - 046`, `02 - 001`..`02 - 046`, `03 - 001`..`03 - 046` (ghi kèm mã `FR02-TC01`... trong `Test case name` để dễ đối chiếu).
>      * Điền `Tester` = `23120273`, `Tested Date` = `2026-12-08`, `Actual Result` lấy **đúng mã HTTP thực tế và thông báo assertion lỗi/thành công từ file `*_newman_result.json`** (không điền chung chung), `Status` = `Pass` hoặc `Fail` (khớp chính xác tổng 50 Pass / 88 Fail).
>      * Căn chỉnh độ rộng cột, `wrap_text=True`, tô màu xanh/đỏ nhẹ cho cột `Status` (`Pass`/`Fail`) cho gọn đẹp.
>    - **Sheet 3 (đổi tên `Sheet3` thành `Test Summary`):**
>      * Dùng công thức Excel động (`COUNTIF`/`COUNTIFS`/`SUM`) tổng hợp cho từng API và dòng Tổng cộng: `AI Generated`, `VALID`, `INVALID (Fixed)`, `INCOMPLETE (Fixed)`, `Human-Extended`, `Total Executed`, `Pass`, `Fail`, `Pass Rate (%)`.
>      * Chạy kiểm tra đối chiếu bằng script xác nhận tổng số dòng đúng **138**, Pass = **50**, Fail = **88**, không ô nào bị lỗi công thức `#REF!`/`#VALUE!`.
>
> 2. **Chạy 1 lượt Newman tổng hợp cả 3 thư mục (138 TCs)** trên `http://localhost:3000` (nhớ dùng `--timeout-script 60000`, và vì `FR15-TC42` nằm cuối cùng của thư mục `03` nên cả 137 case trước đó chạy trọn vẹn):
>    - Xuất báo cáo tổng hợp:
>      * `api_testing/reports/HW06_Full_138TCs_newman_report.html`
>      * `api_testing/reports/HW06_Full_138TCs_newman_result.json`
>    - Xác nhận tổng kết quả chạy full khớp đúng `50 PASS` / `88 FAIL` trên `138` test cases (0 lỗi JS runtime).

### AI Output

1. **Tạo script Python `api_testing/generate_excel_report.py` (`openpyxl 3.1.5`) và xuất file `api_testing/23120273_HW06_Test_Cases.xlsx` (52.9 KB) giữ nguyên file mẫu gốc `Test cases_Template_En.xlsx`:**
   - **Sheet 1 (`Function list`):** Giữ nguyên header 4 cột (`ID | Function Name | Function detail | Remark`), cập nhật `Table3.ref = A1:D4` và điền đầy đủ 3 API (`01` FR-02, `02` FR-08, `03` FR-15).
   - **Sheet 2 (`Test cases`):** Gồm 14 cột (`A–J` chuẩn template + `K–N` gồm `Category`, `Source`, `AI Audit Label`, `Audit / Extension Reasoning`), 3 dòng phân cách chuẩn mẫu (`Row 2`, `Row 49`, `Row 96`), đánh mã `01 - 001`..`03 - 046` kèm `[FRxx-TCyy]` trong `Test case name`, `Tester = 23120273`, `Tested Date = 2026-12-08`, `Actual Result` trích chính xác mã HTTP thực tế (hoặc `read ECONNRESET` ở `FR15-TC42`) kèm chi tiết assertion Pass/Fail từ `FR02_newman_result.json`, `FR08_newman_result.json`, `FR15_newman_result.json`; căn lề, `wrap_text=True`, freeze header, AutoFilter `A1:N142`, tô màu xanh (`#E2EFDA`) / đỏ (`#FCE4D6`) cho cột `Status`.
   - **Sheet 3 (`Test Summary`, đổi tên từ `Sheet3`):** Dùng hoàn toàn công thức Excel động (`COUNTIF`, `COUNTIFS`, `SUM`, `IF`) tổng hợp 2 bảng: (1) theo 3 APIs & Tổng cộng (`B5:J8`), và (2) theo `Source` (`AI-Generated` vs. `Human-Extended`, `A11:F14`).
   - **Kiểm tra đối chiếu tự động bằng script XML/Python:** Xác nhận đúng **138 dòng test cases** (`120` `AI-Generated` gồm `28 VALID`, `14 INVALID (Fixed)`, `78 INCOMPLETE (Fixed)`; `18` `Human-Extended`), **`50 Pass` / `88 Fail`**, **`0` lỗi công thức (`#REF!`/`#VALUE!`/`#NAME?`/`#DIV/0!`)**.
2. **Chạy 1 lượt Newman tổng hợp cả 3 thư mục (138 TCs) trên `http://localhost:3000` (`--timeout-script 60000`):**
   - Xuất đồng thời 2 báo cáo tổng hợp:
     - `api_testing/reports/HW06_Full_138TCs_newman_report.html` (3.07 MB)
     - `api_testing/reports/HW06_Full_138TCs_newman_result.json` (53.99 MB)
   - **Thống kê Newman CLI thực tế:** `1` Iteration (`0` failed), `138` Items, `454` HTTP Requests (`453` hoàn tất + `1` `read ECONNRESET` tại item cuối cùng `FR15-TC42` làm sập server), `253` Pre-request Scripts (`0` failed), `138` Test Scripts (`0` failed), **`0` lỗi JS runtime**, **`256` Assertions (`123 Passed` / `133 Failed`)**, tổng thời gian **`59.68s`**.
   - **Khớp tuyệt đối kết quả từng API và tổng hợp:**
     - `01 - FR-02 Login`: `21 PASS / 25 FAIL` (`45.7%` Pass)
     - `02 - FR-08 Checkout`: `19 PASS / 27 FAIL` (`41.3%` Pass)
     - `03 - FR-15 Products`: `10 PASS / 36 FAIL` (`21.7%` Pass)
     - **Tổng cộng:** **`50 PASS` (`36.2%`) / `88 FAIL` (`63.8%`) trên `138` test cases**.
   - Dọn xóa bản ghi `NullPriceCrash_*` còn sót sau cú crash `FR15-TC42`, xác nhận bảng `products` còn nguyên vẹn chính xác 5 sản phẩm seed (`id = 1..5`).


---

## Interaction 018 — Thực hiện Bước 5B: Tổng hợp Báo cáo Lỗi (`docs/Bug_Report_HW06.md`) & Bộ dữ liệu Data-Driven CSV cho Postman Runner

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 19:16:03

### User Prompt

> Thực hiện **Bước 5B — Tổng hợp Báo cáo Lỗi (`docs/Bug_Report_HW06.md`) & Bộ dữ liệu Data-Driven CSV cho Postman Runner**.
>
> 1. Tạo tệp `docs/Bug_Report_HW06.md` tổng hợp toàn bộ **88 ca FAIL thực tế** từ 3 tệp `FR02_newman_result.json`, `FR08_newman_result.json`, `FR15_newman_result.json` thành danh sách **các Bug gốc cô đọng, không trùng lặp** (nhóm các ca thiếu input validation giống nhau vào chung 1 bug tổng cho mỗi API, còn các bug bảo mật/state machine/crash tách thành từng Bug riêng rõ ràng — dự kiến khoảng 14–16 Bug thực chất, phủ đủ 3 API `FR-02`, `FR-08`, `FR-15`):
>    - Mỗi Bug trình bày đủ các mục chuẩn để copy trực tiếp lên GitHub Issues:
>      * `Bug ID` (`BUG-01`, `BUG-02`...), `Title`, `API / Endpoint`, `Severity` (`Critical` / `High` / `Medium` / `Low`), `Related SRS / SEC Rule`, `Detected By` (**ghi rõ `AI-Generated` hay `Human-Extended (AI Missed)`**), `Failed Test Case IDs`, `Steps to Reproduce` (kèm lệnh `curl` hoặc request JSON cụ thể có header `X-Student-Id: 23120273`), `Expected Result`, `Actual Result` (trích đúng HTTP status & response từ Newman JSON), `Root Cause` (trích chính xác số dòng trong `backend/server.js` / `backend/database.js`), `Suggested Fix`, và chỗ trống `GitHub Issue Link` + `Evidence Screenshot` để sinh viên gắn sau khi mở Issue.
>    - Bắt buộc làm nổi bật nhóm **Bug nghiêm trọng mà AI bỏ sót (`Human-Extended`)**:
>      * `FR15-TC42` (Critical Crash/DoS: `null.toString()` làm chết hẳn tiến trình `node server.js`, `ECONNRESET`),
>      * `FR15-TC41` (Hidden Type Bug: `price` bị ép sang `string` trên ID chẵn `id % 2 === 0`),
>      * `FR15-TC44` (Critical SQL Injection thật tại `GET /api/products?search=` lộ `5/5` sản phẩm),
>      * `FR08-TC41` (State Machine Backdoor `canceled → delivered`),
>      * `FR08-TC42` & `FR08-TC43` (Truy cập ẩn danh `GET /api/orders/:id` & leo thang quyền `GET /api/admin/orders`),
>      * `FR08-TC45` (Duplicate Checkout Race Condition tạo 2 đơn trùng `[200, 200]`),
>      * `FR02-TC43`, `FR02-TC44`, `FR02-TC45` (Reset password không gỡ khóa, TOCTOU Race Condition `5/5` request trả `401`, JWT cũ không bị thu hồi khi tài khoản khóa).
>    - Ở đầu file, thêm **Bảng Tổng hợp Bug** theo API, mức độ Severity và nguồn phát hiện (`AI-Generated` vs `Human-Extended`).
>
> 2. Tạo thêm 1 bộ **Data-Driven CSV** gọn nhẹ tại `api_testing/postman/fr15_price_bva_data.csv` (khoảng 6–8 dòng giá trị biên `name,price,category_id,expected_status` gồm giá trị hợp lệ và không hợp lệ `0`, `-1`, `1`, `100000`, `"abc"`, `null`) + 1 folder phụ hoặc hướng dẫn ngắn để chạy **Postman Collection Runner (Data-Driven Testing)** nhằm tăng độ phủ tính năng Postman theo yêu cầu đề bài.

### AI Output

1. **Tạo Báo cáo Lỗi chuẩn GitHub Issues tại `docs/Bug_Report_HW06.md`:**
   - Đã đối chiếu trực tiếp toàn bộ 88 ca FAIL từ `FR02_newman_result.json` (`25`), `FR08_newman_result.json` (`27`), `FR15_newman_result.json` (`36`) và mã nguồn `backend/server.js` / `backend/database.js` để tổng hợp thành **17 Bug gốc (`BUG-01` – `BUG-17`)** phủ **100% `88/88` ca FAIL** (đã kiểm tra tự động bằng script: `Mapped: 88, Dups: [], Missing: [], Extra: []`).
   - **Phân bổ Severity:** **7 Critical** (`BUG-01`, `BUG-07`, `BUG-08`, `BUG-09`, `BUG-12`, `BUG-13`, `BUG-14`), **8 High** (`BUG-02`–`BUG-05`, `BUG-10`, `BUG-15`, `BUG-16`, `BUG-17`), **2 Medium** (`BUG-06`, `BUG-11`).
   - **Nổi bật nhóm `Human-Extended (AI Missed)`:** `BUG-03` (`FR02-TC43` reset password không gỡ khóa), `BUG-04` (`FR02-TC44` TOCTOU Race Condition `5/5` trả `401`), `BUG-05` (`FR02-TC45` JWT cũ không thu hồi khi khóa), `BUG-07` (`FR08-TC45` Duplicate Checkout Race Condition `[200, 200]`), `BUG-08` (`FR08-TC42` khách ẩn danh đọc `GET /api/orders/:id`), `BUG-09` (`FR08-TC43` user thường đọc `GET /api/admin/orders`), `BUG-10` (`FR08-TC41` cửa hậu `canceled → delivered`), `BUG-12` (`FR15-TC42` Remote Unauthenticated DoS/Crash `null.toString()` làm chết `node server.js`), `BUG-13` (`FR15-TC44` SQLi thật tại `GET /api/products?search=` lộ `5/5` sản phẩm), và `BUG-15` (`FR15-TC41` ép `price` sang `string` trên ID chẵn).
   - Mỗi Bug có đủ 12 trường chuẩn (`Bug ID`, `API / Endpoint`, `Severity`, `Related SRS / SEC Rule`, `Detected By`, `Failed Test Case IDs`, `Steps to Reproduce` kèm `curl` + `X-Student-Id: 23120273`, `Expected Result`, `Actual Result`, `Root Cause` kèm đúng số dòng `server.js`/`database.js`, `Suggested Fix`, `GitHub Issue Link` & `Evidence Screenshot`).
2. **Tạo Bộ Data-Driven CSV & Collection Runner bổ trợ:**
   - `api_testing/postman/fr15_price_bva_data.csv` (8 dòng BVA chuẩn RFC 4180: `1`, `100000`, `999999999999999`, `0`, `-1`, `"abc"`, `null`, và `category_id = 99999`; đã kiểm thử parse JSON hợp lệ cả 8/8 dòng).
   - `api_testing/postman/FR15_Price_BVA_DataDriven.postman_collection.json`: Collection Data-Driven độc lập (giữ nguyên mốc 138 requests ở Collection chính), tự chèn `X-Student-Id: 23120273`, đăng nhập Admin, assert `expected_status` theo từng dòng CSV và tự động `DELETE` dọn sản phẩm tạm (`id > 5`).
   - `api_testing/postman/DATA_DRIVEN_README.md`: Hướng dẫn ngắn chạy cả qua Postman GUI Collection Runner lẫn Newman CLI (`-d`).
3. **Cập nhật nhật ký AI:** Đã ghi nối tiếp `Interaction 018` vào `docs/AI_Audit_Report_HW06.md`.


---

## Interaction 019 — Thực hiện Bước 5C: Sửa lỗi đếm nhỏ trong `Bug_Report_HW06.md` & Thiết lập CI/CD GitHub Actions (Newman Pipeline)

- **AI Tool:** Antigravity IDE (Gemini 4 Neon)
- **Date & Time:** 2026-12-08 19:24:35

### User Prompt

> Thực hiện **Bước 5C — Sửa lỗi đếm nhỏ trong `Bug_Report_HW06.md` & Thiết lập CI/CD GitHub Actions (Newman Pipeline)**.
>
> 1. **Sửa lỗi đếm nhỏ trong `docs/Bug_Report_HW06.md`:**
>    - Ở Bảng 1.1 (dòng Tổng) và Bảng 1.2, sửa số lượng *"Có đóng góp mở rộng `Human-Extended`"* từ **`6`** thành **`7`** (khớp chính xác 7 Bug đã liệt kê: `BUG-06`, `BUG-07`, `BUG-08`, `BUG-09`, `BUG-10`, `BUG-11`, `BUG-16`, cộng với `6` Bug độc quyền Human và `4` Bug chỉ AI = đúng `17` Bug).
>
> 2. **Tạo bộ CI Regression Gate Collection phục vụ 2 sample commits theo yêu cầu Mục 6 & Mục 14 đề HW06:**
>    - Tạo script `api_testing/postman/build_ci_gate_collection.js` trích trực tiếp từ `EShop_HW06_23120273.postman_collection.json` ra file `api_testing/postman/EShop_HW06_CI_Gate_23120273.postman_collection.json` (vẫn giữ nguyên Collection Pre-request Script tự động gắn `X-Student-Id: 23120273` và chia đủ 3 thư mục `FR-02`, `FR-08`, `FR-15`).
>    - Hỗ trợ flag `--with-regression-fail` (mặc định `false`):
>      * **Chế độ mặc định (Sample Commit 1 — All-Passing ✅):** Gồm 18 test cases baseline đang PASS phủ đều cả 3 API (6 cases từ `FR-02`: `TC01, TC03, TC09, TC17, TC28, TC29`; 6 cases từ `FR-08`: `TC01, TC12, TC16, TC23, TC24, TC31`; 6 cases từ `FR-15`: `TC01, TC02, TC18, TC24, TC25, TC39`).
>      * **Chế độ `--with-regression-fail` (Sample Commit 2 — Exactly 1 Failing Test Case ❌):** Bật thêm đúng **1 test case bảo mật `FR02-TC37`** (`[SEC-03]` User thường gọi `GET /api/admin/users` kỳ vọng `403`, bắt lỗi thật của SUT trả `200 OK`) vào cuối thư mục `FR-02` (tổng 19 test cases -> 18 Pass, **đúng 1 Fail**).
>
> 3. **Tạo GitHub Actions workflow `.github/workflows/api-tests.yml`:**
>    - Trigger trên `push` và `pull_request` tới nhánh `main`/`master` và `workflow_dispatch`.
>    - Các bước trong job `api-regression-gate` (chạy trên `ubuntu-latest`, Node.js 20):
>      1. Checkout code.
>      2. Cài dependencies cho `backend/` (`npm ci` hoặc `npm install`) và `api_testing/` (`npm ci` hoặc `npm install`).
>      3. Khởi động backend `node server.js &` trong `backend/` và chờ server sẵn sàng tại `http://localhost:3000/api/products` (dùng vòng lặp `curl` healthcheck tối đa 30s).
>      4. Chạy Newman trên `api_testing/postman/EShop_HW06_CI_Gate_23120273.postman_collection.json` với `EShop_Local.postman_environment.json`, xuất báo cáo HTML (`htmlextra`) vào `api_testing/reports/ci_newman_report.html`.
>      5. Upload artifact `ci_newman_report.html` (`if: always()`).
>    - Chạy thử local chế độ mặc định (18 TCs) bằng Newman vào `http://localhost:3000` để xác nhận **18/18 PASS (exit code 0)** trước khi đẩy lên GitHub.
>
> 4. Tạo sẵn khung file `docs/CICD_Report_HW06.md` mô tả kiến trúc pipeline, cấu hình YAML, giải thích chiến lược 2 sample commits và chừa sẵn chỗ điền 2 đường link commit + 2 link GitHub Actions runs + 2 ảnh chụp màn hình sau khi đẩy lên GitHub.

### AI Output

1. **Sửa lỗi đếm trong `docs/Bug_Report_HW06.md`:** Cập nhật Bảng 1.1 (dòng Tổng) và Bảng 1.2 khớp tuyệt đối **`4` Bug chỉ AI (`BUG-01, 02, 14, 17`) + `6` Bug độc quyền `Human-Extended` (`BUG-03, 04, 05, 12, 13, 15`) + `7` Bug kết hợp/mở rộng (`BUG-06, 07, 08, 09, 10, 11, 16`) = đúng `17` Bug gốc**.
2. **Tạo bộ CI Regression Gate Collection:**
   - Script `api_testing/postman/build_ci_gate_collection.js` trích chọn sạch từ `EShop_HW06_23120273.postman_collection.json` ra `api_testing/postman/EShop_HW06_CI_Gate_23120273.postman_collection.json`, giữ nguyên Collection-level Pre-request Script (`X-Student-Id: 23120273`) và chia đủ 3 thư mục `FR-02`, `FR-08`, `FR-15`.
   - Chế độ mặc định xuất đúng **18 TCs All-Passing** (6/API); cờ `--with-regression-fail` chèn thêm duy nhất `FR02-TC37` (`[SEC-03]` RBAC) vào cuối thư mục `FR-02` (19 TCs → 18 Pass / 1 Fail).
3. **Tạo GitHub Actions workflow `.github/workflows/api-tests.yml`:**
   - Chạy trên `ubuntu-latest` + Node.js `20`, trigger trên `push`/`pull_request` (`main`, `master`) và `workflow_dispatch`; cài đặt `npm ci` cho cả `backend/` và `api_testing/` (đã xác minh cả 2 thư mục đều có `package-lock.json`); khởi động `node server.js &` kèm vòng lặp `curl -sf` healthcheck tối đa 30s; chạy Newman xuất `api_testing/reports/ci_newman_report.html` và tải lên artifact `ci-newman-report-23120273` với `if: always()`.
4. **Chạy xác minh thực tế local chế độ mặc định (18 TCs) bằng Newman:**
   - Kết quả: **`18/18` Test Cases PASS**, `62` HTTP requests (`0` failed), `32` Pre-request & `18` Test scripts (`0` failed), **`35/35` Assertions PASSED**, tổng thời gian **`2.8s`**, **`exit code 0` ✅**, đã xuất `api_testing/reports/ci_newman_report.html`.
5. **Tạo báo cáo khung `docs/CICD_Report_HW06.md`:** Gồm sơ đồ Mermaid kiến trúc pipeline, bảng giải thích 7 bước YAML, chiến lược & câu lệnh git cho 2 sample commits, bảng kết quả xác minh local `18/18 PASS`, và các mục chừa sẵn link commit, link GitHub Actions run và ảnh chụp minh chứng.
6. **Cập nhật nhật ký AI:** Đã ghi nối tiếp `Interaction 019` vào `docs/AI_Audit_Report_HW06.md`.
