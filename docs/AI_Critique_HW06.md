# AI Critique — HW06 (API Testing)

- **Sinh viên thực hiện:** Nguyễn Gia Huy — MSSV: `23120273`
- **Độ dài:** `271` từ *(đạt yêu cầu bắt buộc 200–300 từ theo Mục 10 đề HW06)*

---

Khi kiểm toán độc lập 120 test cases do AI sinh ra cho ba API FR-02 (Đăng nhập), FR-08 (Thanh toán) và FR-15 (Sản phẩm), chất lượng bản nháp ban đầu còn nhiều lỗ hổng: chỉ 28 ca (23,33%) chạy đạt ngay, 14 ca (11,67%) sai lệch với đặc tả SRS và tới 78 ca (65,00%) thiếu dữ liệu cô lập hoặc bước kiểm tra trạng thái sau khi gọi API. AI bộc lộ hai điểm yếu lớn. Thứ nhất, mô hình hay tự suy đoán cơ chế chưa có trong đặc tả, như mặc định hệ thống băm mật khẩu bằng bcrypt ở FR02-TC12, hay chọn luồng chuyển trạng thái pending sang delivered ở FR08-TC36 làm che mất lỗi phân quyền quản trị SEC-03. Thứ hai, AI bỏ lọt toàn bộ sáu lỗi ẩn nghiêm trọng, gồm lỗi đánh sập server khi sản phẩm ID chẵn thiếu giá (FR15-TC42), lỗ hổng SQL Injection ở API tìm kiếm (FR15-TC44), cửa hậu phục hồi đơn đã hủy (FR08-TC41) và lỗi tranh chấp đồng thời TOCTOU khi đăng nhập sai song song (FR02-TC44).

Nguyên nhân chính nằm ở giới hạn của kiểm thử hộp đen thuần đặc tả: AI thường chọn vài mẫu đại diện thay vì đào sâu ma trận trạng thái, luồng song song hay lỗi phụ thuộc mã nguồn. Bài học rút ra là chỉ nên xem kết quả từ AI như bản nháp khởi đầu; người kiểm thử vẫn phải đối chiếu từng kỳ vọng với SRS, tự cô lập dữ liệu và chủ động viết thêm các kịch bản bảo mật, biên sâu cùng kiểm thử đồng thời.
