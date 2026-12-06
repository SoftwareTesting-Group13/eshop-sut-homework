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
> 4. Ghi lại đầy đủ lượt tương tác này thành **Interaction 001** (kèm tên AI tool, ngày giờ thực hệ thống lấy bằng lệnh PowerShell `Get-Date`, nguyên văn prompt và tóm tắt output) vào `docs/AI_Audit_Report_HW06.md`.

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
> 4. Ghi lại đầy đủ lượt tương tác này thành **Interaction 002** (tên AI tool, ngày giờ thực bằng `Get-Date`, nguyên văn prompt và tóm tắt output) vào `docs/AI_Audit_Report_HW06.md`.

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
