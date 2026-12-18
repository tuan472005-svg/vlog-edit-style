# Trợ lý 01

Trợ lý cá nhân kiêm huấn luyện viên kỷ luật, chạy như một artifact trên claude.ai
(slug `c05d343b-acf2-41d2-b70e-08994574247f`).

## Chức năng

- **Hôm nay**: dòng thời gian, khóa kỷ luật (việc quá giờ chưa xong hoặc trượt chưa có lịch bù thì không được bắt đầu hay thêm việc tự đặt), check-in sáng, check-out tối, so sánh hôm qua và hôm nay, AI nhận xét thẳng.
- **Kế hoạch**: ngày, tuần (AI lập 3 bản A chính thức, B dự phòng, C rút gọn), tháng, nguồn lịch (sheet ca làm, lịch học lặp tuần, ngày quay → dựng → đăng, việc đột xuất).
- **SD (tự học mỗi ngày)**: 16 mục nghe nói tiếng Anh, luyện MC (30′ tập + 30′ quay), luyện tour guide, IELTS, HSK được tự xếp vào chỗ trống quanh ca làm và lịch học (chừa đi lại, giờ ăn; thiếu chỗ thì rút gọn theo thứ tự; ngày làm ≥ 9 giờ chỉ giữ phần cốt lõi), ghi lên Google Calendar, xếp lại khi lịch đổi nhưng giữ nguyên khối bạn tự dời. Khối gộp cũ kiểu "Gym / SD n" được thay thế (xóa trên Calendar chỉ khi bấm). Giờ dậy dời dần theo lộ trình.
- **Ca làm theo sheet**: sheet là chuẩn; sự kiện "Fro" trên Calendar được sửa theo giờ ca thật.
- **Mục tiêu**: chỉ số định lượng, nhịp so với kỳ vọng, dự phóng cuối kỳ, AI chia nhỏ và đánh giá tổng hợp.
- **Kênh**: TikTok/Facebook, nhập bằng ảnh chụp, văn bản dán hoặc nhập tay; hit/flop theo trung vị; AI phân tích; xu hướng bằng tìm kiếm web.
- **Thu chi**: thu theo nguồn, tiền mỗi giờ, lương ca ước tính, chi theo nhóm, xuất Google Sheet.
- **Sinh học**: rMEQ, nhật ký ngủ, MCTQ (MSFsc, lệch giờ xã hội), nợ ngủ, năng lượng, tỉ lệ hoàn thành theo giờ.
- **Trò chuyện**: Claude có công cụ đọc/ghi lịch, việc, thu chi, nhật ký, ghi nhớ.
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
