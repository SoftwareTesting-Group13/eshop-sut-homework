# AI Critique (HW05)

AI giúp tôi đi nhanh ở khâu khung: từ một workflow duy nhất nó sinh ba plan Load/Stress/Spike, tính percentile từ log thô và dựng pipeline CI chỉ trong vài phút. Nhưng chính tốc độ đó che đi bốn điểm yếu. 

- Thứ nhất, AI viết XML theo trí nhớ mà không chạy thử: TestPlan đặt sai vị trí khiến JMeter báo ClassCastException, plan không load được. 

- Thứ hai, AI thiếu lịch sử SUT: thấy restart xóa dữ liệu là gán nhãn bug, trong khi đó là thiết kế mặc định từ đầu — suýt nữa tôi đã log Issue sai.

- Thứ ba, AI đọc bảng summary mà không mở log thô: nhầm average thành p95, nhầm samples/s thành workflow/s, nhầm CPU% một core thành cả máy. 

- Thứ tư, AI đề xuất tối ưu nghe chuyên nghiệp nhưng sai kỹ thuật: index cho `LIKE '%x%'` không có tác dụng, cluster cho app giữ cart trong RAM sẽ làm sai chức năng.

Nguyên nhân chung là AI chỉ thấy prompt chứ không thấy hệ thống đang chạy. Tôi không đưa code database.js, nó không biết DROP-on-boot; tôi không cho cột elapsed, nó không tính percentile; nó không chạy JMeter nên không bao giờ gặp plan hỏng. Mọi lỗi chỉ lộ ra khi tôi dry-run 1 VU, đọc `.jtl` từng dòng và đối chiếu code nguồn.

Bài học là AI-first không có nghĩa hỏi một câu rồi tin, mà là vòng lặp kỷ luật: prompt nhỏ theo từng bước, chạy thật rồi bắt AI sửa đúng chỗ sai. Giá trị của người học nằm ở khâu review — đặt đúng câu hỏi (đơn vị gì, percentile nào, code nào chứng minh) thay vì nhận output. Trách nhiệm cuối cùng luôn thuộc về con người.
