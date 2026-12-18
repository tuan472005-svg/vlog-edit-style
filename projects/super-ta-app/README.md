# Super TA – luyện nói phản xạ tiếng Anh / 中文

App web (Claude artifact) quản lý kiến thức học từ workbook "Super TA". App chạy trên claude.ai và dùng các quyền: lưu trữ riêng, Claude (AI), Google Calendar, micro, đọc to, tải file.

## Bản "16 mục" (app16/) — bản đang dùng

Bản gọn chỉ gồm 16 mục giao tiếp: Hôm nay, Ôn tập L1–L4, Kho 16 mục, Hội thoại AI, Đánh giá, Cài đặt. IELTS, HSK, Tour guide và MC được bỏ ra để app nhẹ hơn:
- Lượng JS phải tải khi mở app giảm từ khoảng 266 KB xuống 135 KB.
- Luật tự xếp mục (`rules.json`, 137 KB) chỉ tải khi nạp thẻ mới.

Google Calendar:
- Liên kết bằng nút "Liên kết Google Calendar" ở trang chủ, hoặc tự liên kết ở lần đồng bộ thành công đầu tiên.
- Sau đó app tự đồng bộ khi mở và sau mỗi buổi ôn.
- Mỗi ngày có thẻ đến hạn thì có 1 sự kiện.
- Khi trượt, thẻ mặc định lùi 1 bậc.

Thư mục và lệnh chạy thử:
- `app16/`: các file của app.
- `scripts/build_seed16.py`: tạo file nạp dữ liệu cho bản này.
- `test/run16.js`: kiểm thử bằng Playwright.

```bash
python3 scripts/build_seed16.py
(cd app16 && python3 -m http.server 8766 --bind 127.0.0.1) &
node test/run16.js
```

## Bản đầy đủ (app/): 5 mô-đun

| Mô-đun | Nội dung |
|---|---|
| 16 mục · Kho | Thẻ kiến thức (TA ms, SCDphs, Mono, Cụm từ, Free thôi, NCD, TT, AI conversation…) tự xếp vào 16 mục / 51 tình huống. Có ôn L1–L4 và hội thoại AI theo mục. |
| IELTS | Mục tiêu 7.0–7.5, mỗi ngày khoảng 20 phút. 4 bài đầu vào để xếp giai đoạn → GĐ1 5.5 → GĐ2 6.5 → GĐ3 mục tiêu. Mỗi giai đoạn có cổng: 3 buổi gần nhất của từng kỹ năng phải đạt. |
| HSK | HSK 3.0, cấp 5–6: Nghe / Đọc / Viết / Nói. Cổng 75–80%. |
| Tour guide | Khung 6 phần: mở đầu → thông tin → so sánh → trải nghiệm → tương tác → kết. Có 4 loại tour (city / food / di tích / văn hoá), AI soạn, gợi ý và kiểm chứng có nguồn, chấm từng phần. |
| MC | Kịch bản 7 phần và tình huống xử lý sự cố, chấm phản xạ. |

**Lịch ôn L1–L4** áp dụng cho mọi thẻ và mọi bài nói:
- L1 sau 3 ngày, L2 sau 7 ngày, L3 sau 3 tuần, L4 sau 2 tháng.
- Qua L4 mới tính là "Thuộc".
- Trượt thì phải làm lại trong buổi cho đến khi đúng, rồi quay về L1 hoặc lùi 1 bậc (chọn trong Cài đặt).
- Mỗi ngày ôn tạo 1 sự kiện tổng hợp trên Google Calendar.

## Thư mục

- `app/`: các file được đăng: `index.html`, `rules.json` (luật tự xếp mục) và `js/`:
  - `data.js`: danh mục, khung bài, thông tin đề thi.
  - `core.js`: lưu trữ, SRS, chấm điểm, AI, giọng đọc, Calendar.
  - `ui.js`: Hôm nay, Ôn tập, Kho, Hội thoại, Đánh giá, Cài đặt.
  - `exam.js`: IELTS / HSK.
  - `pro.js`: Tour / MC.
  - `boot.js`: khởi động.
- `scripts/`:
  - `extract.py <workbook.xlsx> build`: tách thẻ, danh mục và luật từ workbook.
  - `classify_check.py` / `classify_py.py`: đối chiếu bộ xếp mục với workbook.
  - `seed_pro.py`: nội dung mẫu Tour/MC đã kiểm chứng nguồn.
  - `build_seed.py`: tạo file nạp kho dữ liệu và `test/seed.js`.
- `test/`: chạy thử toàn bộ app bằng Playwright với `window.claude` giả lập (`mock.js`, `canned.js`, `run.js`).

## Dữ liệu cá nhân không nằm trong repo

`build/`, `xlsx/`, `test/seed.js` và `test/seed16.js` chứa thẻ học cá nhân nên bị `.gitignore` loại ra. Muốn dựng lại thì làm theo thứ tự:

```bash
python3 scripts/extract.py /đường/dẫn/Super_TA.xlsx build
python3 scripts/seed_pro.py
python3 scripts/build_seed.py
(cd app && python3 -m http.server 8765 --bind 127.0.0.1) &
node test/run.js
```
