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

## Bản "IELTS" (appielts/)

App riêng chỉ cho IELTS Academic, mục tiêu 7.0 (chỉnh được 6.0–8.0), tối thiểu 20 phút mỗi ngày, học thêm không giới hạn. Có 7 trang: Hôm nay, Lộ trình IELTS, Đủ thi chưa?, Ôn thẻ L1–L4, Sổ lỗi, Sổ tay, Cài đặt.

Lộ trình theo unit (1 unit ≈ 1 tuần, 1 chủ đề), 5 bước:
1. **Học** — khung trả lời, bài mẫu và **bộ công cụ** của unit: 8 cụm từ áp dụng cao kèm công thức dùng đúng (5 cho Nói, 3 cho Viết), 8 collocation kèm cách nói sai người Việt hay dùng (có bài chọn nhanh), 3 cấu trúc câu gắn với điểm ngữ pháp của unit. Tất cả vào thẻ ôn L1.
2. **Luyện có hướng dẫn** — gắn nhãn câu, sửa câu, tự đặt câu với bộ công cụ (AI chấm dùng đúng công thức chưa), nói có gợi ý, nghe ngắn.
3. **Luyện tự do** — nói 4/3/2, viết 1 đoạn, đọc ngắn.
4. **Kiểm tra** (bước chặn tiến độ) — 3 phần: Ngữ pháp (≥ 4/5), Nói, Viết. Mỗi phần Nói/Viết đạt khi đủ 3 điều kiện:
   - đúng format: ≥ 4/5 tiêu chí của khung (Viết còn phải đủ số từ);
   - vận dụng: dùng đúng và tự nhiên ≥ 3 mục của bộ công cụ, trong đó ≥ 1 cấu trúc câu (trích dẫn của AI phải có thật trong bài, nhồi nhét gượng ép không tính);
   - không lặp lỗi đang sửa trong Sổ lỗi từ 2 lần trở lên.
   Cách diễn đạt hay, đúng mà người học tự thêm ngoài bộ công cụ được **điểm cộng** (tối đa 5, lưu thành thẻ), nhưng không bù được điều kiện thiếu. Chưa đạt thì học bù đúng phần thiếu (tiêu chí, mục bộ công cụ, đoạn viết, câu lỗi lặp) rồi kiểm tra lại với đề mới, không giới hạn số lần.
5. **Đánh giá** — so với unit trước, tự đánh giá, chọn chủ đề tiếp. Đạt 2 unit thì lên nấc Speaking tiếp theo (Part 1 → Part 2 → Part 3). Mỗi 2 unit có 1 bài đo band như thi thật để tính cổng giai đoạn (GĐ1 5.5 → GĐ2 6.5 → GĐ3 mục tiêu); bài đo không tạo bài nợ.

Sổ lỗi (`js/errbook.js`):
- Mọi bài nói/viết được chấm đều xếp lỗi vào 1 trong 19 nhóm (chia động từ, câu cụt, mạo từ, số ít/nhiều, collocation…).
- Một nhóm lỗi mắc ở ≥ 2 bài khác nhau → bắt buộc luyện sửa trước bài mới: sửa lại chính câu sai của người học, rồi tự viết 2 câu mới đúng quy tắc (AI chấm). Tối đa 2 nhóm mỗi ngày, ~3 phút mỗi nhóm.
- Tính là đã sửa khi luyện đạt ở 2 ngày khác nhau và 2 bài nói/viết sau đó không mắc lại. Mắc lại thì quay về bắt buộc.
- Khi chấm, AI được báo các nhóm lỗi đang sửa để soi kỹ; trước phần Nói/Viết của bài kiểm tra, app nhắc danh sách lỗi cần tránh.
- Lần đầu mở bản này, lỗi cũ trong unit và thẻ lỗi IELTS được phân loại lại để phát hiện lỗi đã lặp.

Trang "Đủ thi chưa?":
- Ước tính band từng kỹ năng từ 3 bài gần nhất (làm tròn xuống), rồi tính band tổng theo quy tắc làm tròn của IELTS.
- Bài làm ở giai đoạn dễ bị chặn trần điểm.
- Có 6 điều kiện để kết luận "Đủ thi". Trang cũng chỉ ra điểm yếu theo tiêu chí và dạng câu, phần bắt buộc ôn lại, kế hoạch 7 ngày và lời khuyên của AI.

Thẻ ôn:
- Từ mới, lỗi sai và câu nghe sai trong mỗi bài tự thành thẻ, tối đa 6 từ, 4 lỗi và 3 câu nghe mỗi bài.
- Thẻ vào thẳng L1: L1 sau 3 ngày, L2 sau 7 ngày, L3 sau 3 tuần, L4 sau 2 tháng. Trượt thì lùi 1 bậc.
- Google Calendar: mỗi ngày có thẻ đến hạn, bài sửa lỗi lặp hoặc bài kiểm tra lại thì có 1 sự kiện. Có thể tạo thêm nhắc luyện hằng ngày.

Thư mục và lệnh chạy thử:
- `appielts/`: các file của app (`data.js`, `core.js`, `exam.js`, `circuit.js`, `errbook.js`, `course.js`, `ready.js`, `ui.js`, `boot.js`).
- `test/runielts.js`: kiểm thử bằng Playwright (34 bước, AI và Google Calendar được giả lập). App này không cần dữ liệu nạp sẵn.

```bash
(cd appielts && python3 -m http.server 8767 --bind 127.0.0.1) &
node test/runielts.js
```

## Bản "HSK" (apphsk/)

App riêng cho người bắt đầu tiếng Trung từ con số 0, mục tiêu HSK5 theo đề cương HSK 3.0 (bản 2025). Mỗi ngày khoảng 20–30 phút. Có 7 trang: Hôm nay, Lộ trình HSK, Đủ thi chưa?, Ôn thẻ L1–L4, Học mặt chữ, Sổ từ, Cài đặt.

Phiên âm: mọi chữ Hán trong app có pinyin ở trên (ruby), kể cả ngữ pháp, bài đọc, câu hỏi, đáp án và nội dung AI soạn (`js/zhpy.js`, tự gắn vào mọi nội dung mới hiện ra). Không có pinyin ở 3 chỗ: câu hỏi kiểm tra chính cách đọc (chọn pinyin, biến điệu), phần học phát âm (đã ghi pinyin cạnh chữ) và mục Học mặt chữ. Phiên âm lấy theo thứ tự: phiên âm chuẩn của từ HSK trong app (thanh nhẹ, 儿 hoá) → từ có cách đọc riêng trong từ điển (银行 háng, 睡觉 jiào…; tách từ dài nhất theo 2 chiều) → cách đọc thông dụng nhất của từng chữ → quy tắc biến điệu 一/不, lượng từ 只, trợ từ 得/地 → với chữ đa âm, theo pinyin AI ghi nếu đó là cách đọc có thật của chữ. Dữ liệu `js/pydict.js` tạo bằng `scripts/build_pydict.py` từ CVDICT (CC BY-SA 4.0), complete-hsk-vocabulary (MIT) và danh sách từ của app; giấy phép CC BY-SA 4.0. Nút "Pinyin" trên thanh trên cùng bật/tắt nhanh (lưu vào Cài đặt).

Học mặt chữ (kiểu Quizlet, `js/chars.js`): bộ thẻ theo nhóm từ đã học (đúng thứ tự bài), xem trước bài tiếp theo, tất cả, từ hay nhầm. 4 chế độ: Thẻ ghi nhớ (lật thẻ, tự chấm, mẹo nhớ mặt chữ do AI soạn), Học (mỗi từ qua 3 mức: chữ → nghĩa, chữ → cách đọc, nghe/nghĩa → chữ; sai lùi 1 mức, hỏi lại), Ghép thẻ (tính giờ, sai +1 giây, lưu kỷ lục), Kiểm tra (trộn 5 dạng, cần ≥ 90%, từ sai lùi mức và vào bộ "Từ hay nhầm"). Thời gian được cộng vào số phút học trong ngày.

Học theo bộ thủ (`js/rad.js`): mỗi chữ trong HSK1–5 (1527 chữ) có phần **Cấu tạo chữ**: tách thành bộ thủ gợi nghĩa + phần gợi âm (chữ hình thanh), hoặc các phần ghép nghĩa (hội ý), kèm tên Hán Việt và nghĩa của từng phần, và cho biết phần gợi âm còn đọc giống, gần giống hay đã đổi âm. 阝 trái (Phụ: gò đất) và 阝 phải (Ấp: thành ấp), 月 (trăng) và ⺼ (thịt) được tách riêng. Trước khi học 1 bộ thẻ, bộ thủ nào chưa thuộc được dạy trước (tối đa 5 bộ, nhiều chữ nhất trước) rồi hỏi 2 câu mỗi bộ (bộ → nghĩa, chữ → bộ); sai thì hỏi lại đến khi đúng, xong mới học từ. Tab "Theo bộ thủ": các bộ trong từ đã học, mức thuộc (đúng ngay lần đầu ở 2 lần học = đã thuộc), học riêng bộ thủ, học và kiểm tra các từ theo từng bộ.

Lộ trình:
- Phát âm: 8 bài (thanh điệu, thanh mẫu, vận mẫu, biến điệu) và 1 bài kiểm tra (≥ 85%), sau đó mới vào HSK1. Có thể bỏ qua trong Cài đặt.
- HSK1 → HSK5: 300 / 200 / 500 / 1000 / 1600 từ mới (tích lũy 3600), ngữ pháp và chữ viết tay theo đề cương.
- Mỗi bài chia thành các bước nhỏ, mỗi bước ≤ 9 câu: học 4 từ → kiểm tra 4 từ (mỗi từ 2 câu) → 4 từ tiếp → kiểm tra → vòng tổng hợp (mỗi từ 1 câu, kiểu hỏi khác) → 0–3 điểm ngữ pháp → Nghe, Đọc, Viết, Nói mỗi kỹ năng 3 câu. Đạt khi tổng ≥ 80% và không kỹ năng nào dưới 60%; kỹ năng dưới 80% phải làm lại (4 câu mỗi kỹ năng).
- Cơ sở: nhóm ≤ 4 mục cho trí nhớ làm việc, kiểm tra để nhớ (truy xuất chủ động), hỏi lại cách quãng ngay trong buổi, đan xen kỹ năng, lặp lại giãn cách L1–L4.
- Học thêm (không giới hạn): ôn chủ động 10 từ vừa học (không đổi lịch ôn), chuỗi 4 kỹ năng (12 câu), luyện riêng 1 kỹ năng (5 câu), bài mới tiếp theo.
- Cứ 5 bài có 1 kiểm tra chặng (≥ 85%). Học hết cấp thì thi thử bấm giờ (≥ 80% tổng, mỗi phần ≥ 70%).
- Lên cấp khi thi thử đạt ở 2 ngày khác nhau và ≥ 90% từ của cấp đã qua ít nhất 1 lần ôn.

Cổng chặn:
- Còn thẻ đến hạn thì chưa được học bài mới.
- Bài chưa đạt thì phải làm lại (câu hỏi mới), làm ngay trong ngày được và không giới hạn số lần. Bài mới bị khoá cho đến khi đạt.
- Mỗi ngày học tối thiểu 20 phút (chỉnh trong Cài đặt), học thêm không giới hạn. App cộng thời gian của các bài và buổi ôn trong ngày.
- Thi thử trượt thì thi lại ngay được; riêng lần đạt thứ 2 phải ở một ngày khác.
- Từ sai trong kiểm tra chặng chuyển sang "ôn lại" ngay.

Thẻ ôn:
- Từ, ngữ pháp, chữ viết tay (từ HSK2) và câu sai đều thành thẻ L1: L1 sau 3 ngày, L2 sau 7 ngày, L3 sau 3 tuần, L4 sau 2 tháng. Trượt thì lùi 1 bậc.
- Google Calendar: mỗi ngày có thẻ đến hạn hoặc có bài bắt buộc làm lại thì có 1 sự kiện "HSK · Ôn N thẻ", mặc định lúc 21:00.

Trang "Đủ thi chưa?": 6 điều kiện cho từng cấp (từ vựng, độ nhớ, ngữ pháp, kỹ năng, 2 lần thi thử, không còn bài nợ), điểm ước tính trên thang 200/300, điểm yếu, phương hướng và kế hoạch 7 ngày.

Dữ liệu từ (`apphsk/data/hsk1–5.json`) được tạo bằng `scripts/build_hsk.py` từ các nguồn sau:
- Đề cương: [ofou/hsk](https://github.com/ofou/hsk) (MIT), bản sao đề cương của chinesetest.cn.
- Nghĩa tiếng Việt: [CVDICT](https://github.com/ph0ngp/CVDICT) (CC BY-SA 4.0).
- Âm Hán Việt: [hanviet-pinyin-wordlist](https://github.com/ph0ngp/hanviet-pinyin-wordlist) (MIT).
- Dạng phồn thể: [bezlant/hsk-3-vocabulary](https://github.com/bezlant/hsk-3-vocabulary) (CC BY-SA 4.0).
- Thứ tự thông dụng: [drkameleon/complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT).

Dữ liệu bộ thủ được tạo bằng `scripts/build_radicals.py`:
- `apphsk/data/rad.json`: cấu tạo chữ, bộ thủ, phần gợi nghĩa/gợi âm lấy từ `dictionary.txt` của [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) (LGPL-3.0), âm Hán Việt từ hanviet-pinyin-wordlist (MIT); tên Hán Việt và nghĩa của bộ thủ do dự án viết. File này dùng giấy phép **LGPL-3.0** như nguồn.
- `apphsk/data/radvi.json`: nghĩa tiếng Việt của các thành phần không phải bộ thủ, từ CVDICT: **CC BY-SA 4.0**.

Vì dẫn xuất từ nguồn CC BY-SA 4.0, các file `hsk1–5.json` và `radvi.json` trong `apphsk/data/` dùng giấy phép **CC BY-SA 4.0**; `rad.json` dùng **LGPL-3.0**. Nghĩa tiếng Việt lấy từ từ điển nên có chỗ chưa sát; người học sửa được trong Sổ từ.

Thư mục và lệnh chạy thử:
- `apphsk/`: `index.html`, `data/hsk1–5.json` và `js/`:
  - `data.js`, `core.js`, `syl.js`, `words.js`, `hsk.js` (lộ trình, ngữ pháp, AI soạn bài).
  - `run.js` (chạy bài), `ui.js`, `ready.js`, `rad.js` (cấu tạo chữ, bộ thủ), `chars.js` (Học mặt chữ), `boot.js`.
  - `zhpy.js`, `pydict.js` (phiên âm).
- `test/runhsk.js`: kiểm thử bằng Playwright (27 bước; mọi ảnh chụp đều kiểm tra không có chữ Hán nào thiếu pinyin ngoài vùng không-pinyin; câu trả lời AI mẫu nằm trong `test/cannedhsk.js`).

```bash
python3 scripts/build_hsk.py /đường/dẫn/nguồn apphsk/data
(cd apphsk && python3 -m http.server 8768 --bind 127.0.0.1) &
node test/runhsk.js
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

`build/`, `xlsx/`, `test/seed.js` và `test/seed16.js` chứa thẻ học cá nhân nên bị `.gitignore` loại ra. Ảnh chụp kiểm thử (`test/shots*/`) cũng không đưa vào repo. Muốn dựng lại thì làm theo thứ tự:

```bash
python3 scripts/extract.py /đường/dẫn/Super_TA.xlsx build
python3 scripts/seed_pro.py
python3 scripts/build_seed.py
(cd app && python3 -m http.server 8765 --bind 127.0.0.1) &
node test/run.js
```
