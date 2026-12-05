# Ôn thi Giáo dục chính trị

Trang web tĩnh để luyện thi trắc nghiệm môn Giáo dục chính trị: 576 câu chia thành 20 đề, mỗi đề 30 câu làm trong 15 phút, nộp bài để chấm điểm và xem giải thích.

## Chạy

Mở `index.html` bằng trình duyệt (giữ `data.js` cùng thư mục), hoặc:

```bash
python3 -m http.server 5178
```

## Ghi chú

- `data.js` chứa câu hỏi, đáp án và giải thích. Đáp án được tổng hợp vì file đề gốc không kèm đáp án; câu có `"c":"low"` là độ tin cậy thấp, nên đối chiếu giáo trình.
- Điểm cao nhất và danh sách câu sai lưu trong `localStorage` của trình duyệt.
