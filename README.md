# Ôn thi trắc nghiệm

Trang web tĩnh để luyện đề trắc nghiệm, có bấm giờ, chấm điểm, xem giải thích, sửa đáp án và sao lưu dữ liệu.

| Trang | Môn | Ngân hàng | Mỗi đề |
|---|---|---|---|
| `index.html` | Giáo dục chính trị | 576 câu, 20 đề | 30 câu / 15 phút |
| `y-co-so.html` | Y cơ sở | 851 câu, 11 đề | 80 câu / 30 phút |

## Chạy

Mở file `.html` bằng trình duyệt (giữ nguyên cả thư mục), hoặc:

```bash
python3 -m http.server 5178
```

## Cấu trúc

- `app.js`, `style.css`: phần dùng chung. Mỗi trang đặt cấu hình trong `window.CFG` (số câu, số phút, tiền tố lưu trữ).
- `data.js`, `y-co-so-data.js`: câu hỏi, đáp án, giải thích. `"c":"low"` là câu nên đối chiếu giáo trình.
- `y-co-so-learn.js`: 236 thẻ "Hiểu bài" (cơ chế, so sánh, tình huống, nguồn), mỗi thẻ nối với các câu hỏi liên quan.
- `viz.js`: bộ vẽ sơ đồ (dòng chảy, vòng lặp, lớp, cây, so sánh, thang số, cảnh SVG). `y-co-so-viz.js`: sơ đồ và câu chốt của từng thẻ.
- `img/`: hình của các câu giải phẫu; `img/sang/` là bản tăng tương phản để thấy mũi tên. `y-co-so.txt`: bản text của đề Y cơ sở.

## Ghi chú

- Chính trị: file gốc không có đáp án, đáp án do Claude tổng hợp.
- Y cơ sở: lấy theo đáp án khoanh trên đề giấy (347 câu); câu không khoanh do Claude chọn (504 câu). Có 7 câu khoanh được đổi sau khi trả lời lại độc lập và tra tài liệu, trang có ghi chú.
- Điểm, câu sai và đáp án đã sửa lưu trong `localStorage` của trình duyệt, riêng cho từng môn.
