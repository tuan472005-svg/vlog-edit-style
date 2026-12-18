# Anh thư ký

(Trước đây là "Trợ lý 01".) Thư ký riêng kiêm huấn luyện viên kỷ luật, xưng anh – em, chạy như một artifact trên claude.ai
(slug `c05d343b-acf2-41d2-b70e-08994574247f`).

## Chức năng

- **Hôm nay**: dòng thời gian, khóa kỷ luật (việc quá giờ chưa xong hoặc trượt chưa có lịch bù thì không được bắt đầu hay thêm việc tự đặt), check-in sáng, check-out tối, so sánh hôm qua và hôm nay, AI nhận xét thẳng.
- **Kế hoạch**: ngày, tuần (AI lập 3 bản A chính thức, B dự phòng, C rút gọn), tháng, nguồn lịch (sheet ca làm, lịch học lặp tuần, ngày quay → dựng → đăng, việc đột xuất).
- **Nhịp mỗi ngày** (thứ tự ưu tiên, thiếu giờ thì cắt từ cuối lên): Job › Học › Quay TikTok (1 video/ngày, 60–90′, quay buổi luyện MC/Tour) › Gym (4 buổi/tuần, 1h45 gồm đi lại: ngày ca tối tập 9–10h, ngày ca sáng tập 20h, nghỉ ngày 2 ca hoặc ngày học + ca) › 16 mục EN 90′ › IELTS 20′ › HSK 20′ › luyện MC 30′ › luyện tour 30′.
  - SD làm được trong ca ở quán (IELTS, HSK, luyện MC/tour ưu tiên trong ca; 16 mục ưu tiên ở nhà); quay và gym thì không.
  - Việc ngoài app đã phủ món nào (vd. "Tiktok" tự đặt, thẻ ôn IELTS) thì tính luôn, không xếp trùng.
  - Ngày hết chỗ (đổi ca, job đột xuất): khối bị gỡ và ghi **nợ bù**, bắt buộc bù trong 3 ngày; ngày rảnh lại thì khối được xếp lại và khối bù thừa bị gỡ.
  - Job có buổi chuẩn bị (MC 90′, tour 60′) 1–3 ngày trước, càng sát càng tốt.
  - Lịch học T5/T7 13:00–17:00 tới hết khóa được tạo sẵn; học online được trùng giờ ca, không tính đi lại.
  - Tất cả ghi lên Google Calendar (có báo thức), xếp lại khi lịch đổi, giữ nguyên khối em tự dời. Giờ dậy dời dần theo lộ trình.
- **Sổ câu hỏi**: app tự quét trùng lịch, nợ bù, job thiếu giờ/phí, job chưa có giờ chuẩn bị, sự kiện lạ, gym dưới 3 buổi/tuần, thiếu sheet ca tháng sau → "Anh cần hỏi em" (3 câu gấp trước) trên Hôm nay và trong trò chuyện.
- **Thẻ xác nhận**: em gõ một câu ("26 có job guide 8–10h 300k", "ca sáng 23 đổi sang 26", "chi 45k ăn trưa") → Anh thư ký đọc lại thành thẻ, em bấm Xác nhận mới áp dụng, rồi nhịp ngày tự xếp lại.
- **Ca làm theo sheet**: sheet là chuẩn; sự kiện "Fro" trên Calendar được sửa theo giờ ca thật; ca đã đổi tay được giữ khi nhập lại sheet; "Fro" ghi chú nằm trong ca không tính là ca thứ hai.
- **Mục tiêu**: chỉ số định lượng, nhịp so với kỳ vọng, dự phóng cuối kỳ, AI chia nhỏ và đánh giá tổng hợp.
- **Kênh**: TikTok/Facebook, nhập bằng ảnh chụp, văn bản dán hoặc nhập tay; hit/flop theo trung vị; AI phân tích; xu hướng bằng tìm kiếm web.
- **Thu chi**: thu theo nguồn, tiền mỗi giờ, lương ca ước tính, chi theo nhóm, xuất Google Sheet.
- **Sinh học**: rMEQ, nhật ký ngủ, MCTQ (MSFsc, lệch giờ xã hội), nợ ngủ, năng lượng, tỉ lệ hoàn thành theo giờ.
- **Trò chuyện**: Anh thư ký đọc lịch, việc, thu chi; đề xuất thay đổi qua thẻ xác nhận; không đoán, thiếu thì hỏi tối đa 3 câu; ghi nhớ điều em dạy.
- **Báo thức**: nhắc trong sự kiện Google Calendar (10 và 0 phút) + chuông, giọng đọc, màn hình báo khi app đang mở.

## Cấu trúc

| File | Vai trò |
| --- | --- |
| `js/util.js` | giờ Việt Nam, định dạng, escape, markdown an toàn |
| `js/store.js` | kho `db` (chỉ chủ sở hữu), ghi tuần tự, ghi lạc quan |
| `js/google.js` | Google Calendar, Drive, Sheets qua connector; đọc lưới ca làm |
| `js/engine.js` | luật: phân loại, khóa, tìm lịch bù, bản B/C, thống kê, mục tiêu, thu chi, kênh, sinh học |
| `js/actions.js` | hành động: xong/trượt/dời, thêm việc, đồng bộ Calendar, ca làm, áp kế hoạch |
| `js/brain.js` | lời nhắc và gọi Claude |
| `js/dialogs.js`, `js/parts.js`, `js/ui.js` | hộp thoại, dòng thời gian, thành phần chung |
| `js/alarm.js` | báo thức trong app |
| `js/v-*.js` | tám màn hình |

Dữ liệu nằm dưới `tl/` trong db của artifact: `tl/profile`, `tl/goals`, `tl/memory`, `tl/bio`,
và các collection `tl/x/tasks|days|posts|money|plans|chat`.

Đăng lại: `publish_files` với cùng slug, giữ nguyên đường dẫn file.
