---
trigger: always_on
---

# Rule: Automatic AI Audit Report Logger (HW05)

## Trigger
Trước khi kết thúc câu trả lời cho **mọi lượt tương tác** liên quan đến bài tập HW05 (đọc/phân tích đề, thiết kế test plan, tạo file `.jmx`/k6, tạo dữ liệu CSV hoặc seed script, chạy/gỡ lỗi kiểm thử, phân tích log `.jtl`, đánh giá khuyến nghị tối ưu hóa, đề xuất CI/CD, xây dựng Agent Skill, viết báo cáo...), tự động ghi nối tiếp (**append**) nhật ký vào file:

- `eshop-sut-homework/docs/AI_Audit_Report_HW05.md` (tương đương `docs/AI_Audit_Report_HW05.md` khi mở workspace tại `eshop-sut-homework`).

## Format bắt buộc
1. Nếu file `docs/AI_Audit_Report_HW05.md` chưa tồn tại, tạo mới với phần mở đầu gồm đúng câu tuyên bố bắt buộc theo Mục 9 đề HW05:
   ```markdown
   # AI Audit Report — HW05

   I use AI tools for the following tasks,
   ```
2. Đánh số tuần tự từng lượt tương tác (`## Interaction 001 — <Tiêu đề ngắn>`, `## Interaction 002 — ...`) và ghi đủ **4 mục bắt buộc** sau:
   - **AI Tool:** `Antigravity IDE (<Tên model đang dùng>)`
   - **Date & Time:** Chạy lệnh PowerShell `Get-Date -Format "yyyy-MM-dd HH:mm:ss"` để lấy thời gian thực của máy, **KHÔNG** tự đoán giờ.
   - **User Prompt:** Ghi **NGUYÊN VĂN** câu lệnh của người dùng (không tóm tắt, không sửa chữ).
   - **AI Output:** Ghi lại đầy đủ câu trả lời hoặc bản tóm tắt chi tiết kèm đường dẫn file, lệnh đã chạy và đoạn code/cấu hình đã sinh ra.
3. **Tuyệt đối KHÔNG ghi đè hoặc xóa** các lượt log cũ trong file (luôn dùng chế độ `Append: true` khi thêm lượt mới).
