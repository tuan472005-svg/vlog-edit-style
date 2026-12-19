# Kho content Anh Quân

App một trang (mở trên điện thoại trong Claude) cho kênh TikTok chung của **MC Anh Quân** (“MC năng lượng nhất Việt Nam”) và **tour guide Kai** (“Tour guide chân thành nhất Việt Nam”).

- Link app: https://claude.ai/artifact/W1Qwr29CJzGHDfHPZbVUHT (slug `eae7c734-707a-4a19-a4ae-1c551a718a86`)
- Mã nguồn: `index.html` (một file, không build). Sửa xong thì cập nhật lại artifact từ file này.

## Các mục
- **Hôm nay**: phiếu quay của ngày: 2 hook, câu thương hiệu, dàn ý 3 phần, cách quay, caption + hashtag, nguồn. Chọn hook, đánh dấu Chưa quay / Đã quay / Đã đăng, ghi chú.
- **Lịch**: lịch tuần MC 3 · Kai 2 · Vlog 1 · Bác 1 (T2 bài luyện nói, T3 Kai, T4 shadowing, T5 Kai, T6 dẫn thử, T7 vlog, CN Bác).
- **Kho**: video tham khảo có chấm điểm /100 (Hook 35%, Giữ chân 25%, Hợp thương hiệu 25%, Dễ làm lại 15%), tạo phiếu bằng Claude, kho ý tưởng, săn xu hướng có tìm web.
- **Số liệu**: follower theo tuần, số liệu từng video, so sánh theo mảng, nhận xét tuần của Claude.
- **Thương hiệu**: định vị, câu thương hiệu, quy tắc từng dạng, quy trình 1 giờ/ngày.

## Dữ liệu
- Cố định trong mã: `PLAN` (28 phiếu 19/12/2026 – 15/01/2027), `BANK` (ngân hàng chủ đề), `ROT`, `BRIEF`, `SHAPE`.
- Lưu ở database của artifact (collection → tài liệu):
  - `status/<YYYY-MM-DD>`: `{state: todo|shot|posted, hook, hookText, note, at}`
  - `cards/<YYYY-MM-DD>`: phiếu do app hoặc tác vụ buổi sáng viết (cùng trường với `PLAN`, thêm `by`, `topic`, `at`); ghi đè phiếu trong `PLAN` cùng ngày.
  - `refs/<id>`, `ideas/<id>`, `videos/<YYYY-MM-DD>`, `weeks/<YYYY-MM-DD>`, `trends/<YYYY-MM-DD>`

## Tác vụ buổi sáng
Tác vụ “Phiếu quay mỗi sáng” chạy 5:43 sáng giờ Hà Nội trong phiên Claude Code đã tạo app: viết phiếu cho 3 ngày tới nếu còn trống (theo `ROT`, `BRIEF`, học từ số liệu `videos`) và gửi tóm tắt phiếu hôm nay.
