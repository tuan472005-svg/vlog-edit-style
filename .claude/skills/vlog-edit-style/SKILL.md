---
name: vlog-edit-style
description: 'Phong cách edit video ngắn (TikTok/Reels/Shorts, dọc hoặc ngang) của người dùng — học từ video mẫu và góp ý trực tiếp khi dựng. Bắt buộc (31/12/2026): cắt đủ ý không cụt, nhạc nền dẫn suốt video, hình nét từ file gốc, giọng thật không vang, bớt chữ thừa. Hình thức mặc định là kiểu ĐIỆN ẢNH giữ màu gốc: viền đen 2.39:1, phụ đề trong viền, chữ serif, chữ tiêu đề nằm sau người, ô cận cảnh kiểu tài liệu, đường chú thích mảnh; KHÔNG đổi màu footage, KHÔNG chữ viết tay/nét vẽ tay (bị chê trẻ con), tránh mọi thứ trông như template AI (chữ mono, thẻ terminal). Kèm bộ lọc làm đẹp mịn da + thon mặt. Còn có: vlog timestamp, vlog voiceover, talking-head hook chữ to, sticker màu (chỉ khi được yêu cầu). Dùng khi người dùng nhờ edit/cắt/ghép video, làm vlog, làm phụ đề, thêm chữ, làm hook, hoặc nói "edit theo style của mình".'
---

# Phong cách edit vlog ngắn của người dùng

Học từ 5 video mẫu (số liệu chi tiết: `references/analysis.md`). Component Remotion dựng sẵn: `templates/MinimalExplainer.tsx` (kiểu tối giản, **đã bị chê, không dùng làm mặc định**), `templates/VlogStyles.tsx` (3 công thức gốc) và `templates/StickerStyle-example.tsx` (sticker màu — chỉ dùng khi người dùng xin lại).

> **Thứ tự ưu tiên khi các mục khác nhau:** QUY TẮC BẮT BUỘC (31/12) → Điện ảnh (27/12) → các mục 27/12 còn lại → Sở thích 17/12 → mục 0–6. Mục trên thắng mục dưới. Luôn làm storyboard và chờ duyệt trước khi dựng.

## QUY TẮC BẮT BUỘC — góp ý 31/12/2026, thắng mọi mục bên dưới

Từ video dẫn thử `projects/mc-dan-thu-quang-tri-2027/be-mac/dung-video/`. Người dùng: *"cắt cho đúng và đủ logic, không được cụt ngủn, có âm thanh dẫn => nhạc nền, hình ảnh cho nét hơn nữa, những cái mà dư có thể xoá đi cho đỡ chật"*. Con số ghi *(đề xuất)* là chưa được người dùng duyệt: làm theo, rồi hỏi lại khi giao.

### 1. Cắt đủ ý, không cụt
- **Mỗi đoạn là một câu trọn nghĩa.** Bóc băng riêng từng đoạn rồi đọc lên: người chưa xem clip gốc phải hiểu. Không dừng ở vế còn chờ bổ ngữ. *Lỗi đã mắc: hook dừng ở "…đã ở lại mãi", mất vế "trong lòng bạn bè trong nước và quốc tế".*
- **Hook dài quá thì chọn câu khác ngắn mà trọn**, không chặt câu dài.
- **Mạch của cả video:** hook → bối cảnh (ai, làm gì, vì sao) → chuyển cảnh có lý do → nội dung chính có mở, thân, kết → lời mời. Bỏ một đoạn thì đọc lại hai đoạn kề nhau xem còn nối được không.
- **Chừa hơi ở mép cắt** *(đề xuất)*: trước tiếng đầu 0,08–0,15 s, sau tiếng cuối 0,15–0,30 s; câu cuối cảnh chừa 0,4–0,8 s. Không cắt giữa âm tiết hay giữa hơi thở.
- **Quãng nghỉ** *(đề xuất)*: trong câu ≤ 0,35 s; giữa hai câu 0,35–0,6 s; chuyển ý 0,6–0,9 s. Nghỉ quá lâu nghe như học thuộc (đã bị chê), rút hết thì thành cụt. Rút quãng dài đúng lúc đổi góc máy.
- **Chọn lượt đọc trước, rút quãng nghỉ sau.** Đo mọi lượt của cùng câu, lấy lượt liền hơi, mắt nhìn ống kính. Không ghép vụn nhiều lượt trong một câu.
- Kiểm: `tools/kiem_cat.py cat <clip gốc> 6.42-17.65 …`. Công cụ chỉ bắt cụt **tiếng**; cụt **ý** phải tự đọc. Đoạn bị báo "CỤT" thì nới mốc; nếu hai tiếng dính liền không nới được thì đổi điểm cắt.

### 2. Nhạc nền dẫn suốt video
- **Có nhạc từ khung đầu đến khung cuối**, không đoạn nào chỉ có lời trơ. *Lỗi đã mắc: khoảng 15 giây nói trong phòng (5–20 s) không có nhạc.*
- **Nhạc dẫn, hình theo:** nhạc của cảnh mới vào trước hình 0,5–1 s; hai bản nhạc gối nhau 0,8–1,5 s, không tắt phụt ở điểm cắt.
- **Theo mạch:** hook có lực, phần nói chuyện nhẹ và thưa, vào phần dẫn chính thì dâng, câu chốt lên cao nhất, rồi ngân 1,5–2,5 s sau lời cuối mới tắt.
- **Mức** *(đề xuất)*: khi có lời, nhạc thấp hơn giọng 16–18 dB; lúc ngừng nói và chuyển cảnh dâng thêm 5–8 dB. Bản trước để thấp hơn khoảng 21 dB. Nhạc từng bị chê hơi to (18/12), nên gửi thử một đoạn 10 giây trước khi dựng hết.
- Ưu tiên nhạc thật có quyền dùng (người dùng đưa, hoặc thư viện nhạc thương mại của TikTok). Nhạc tự tổng hợp chỉ để lấp tạm, và phải nói rõ.
- Kiểm: `tools/kiem_cat.py nhac <video xong>` phải ra "Không có chỗ im bặt" (trừ đoạn tắt dần cuối). Công cụ không phân biệt được nhạc với ồn phòng, nên phải kiểm thêm riêng track nhạc.

### 3. Giọng giữ như thật
- **Không thêm vang, không giả tiếng hội trường, không vỗ tay giả** (bị chê "như từ âm phủ lên").
- Mặc định: `highpass=f=75,afftdn=nf=-28:nr=5,acompressor=threshold=-20dB:ratio=1.8:attack=15:release=200`. Chuỗi chống ồm ở mục 17/12 **chỉ dùng khi đo thấy ồm** (dải 150–300 Hz vượt khoảng 14% năng lượng).

### 4. Hình nét: chặn từ đầu vào
- **`ffprobe` ngay khi nhận clip.** Cạnh ngắn dưới 1080 → **xin file gốc trước khi làm storyboard**, nói rõ con số và cách gửi (gửi dạng *tệp* hoặc Google Drive; Zalo, Messenger, tải lại từ TikTok đều nén). *Lần trước clip dẫn chính chỉ có 500×280: nâng nét kiểu gì mặt cũng mềm.*
- Không có bản gốc thì vẫn làm, nhưng báo giới hạn trước, để khung rộng, không phóng cận mặt.
- **Đừng tự làm mềm:** nguồn dưới 720p thì `--smooth` ≤ 0,35 *(đề xuất, thay 0,55)*, khử nhiễu một lần duy nhất. Nâng nét **trước** khi làm đẹp và ghép.
- Xoá phông vừa phải để người nổi khối; mép tóc và vai phải sạch.
- **Xuất:** 1080p, CRF 15–16, trần 16–20 Mb/s *(đề xuất; bản trước chỉ ra khoảng 3 Mb/s)*. Nhắc bật "Tải lên chất lượng cao" khi đăng.
- Duyệt mặt ở **100% kích thước thật**, cạnh khung gốc; không duyệt bằng ảnh thu nhỏ.

### 5. Bớt chữ, bớt vật thừa
- **Mỗi lúc tối đa một chữ lớn + một dòng phụ đề.** Chữ lớn **không lặp lại** phụ đề: nếu trùng thì bỏ chữ lớn. *Lỗi đã mắc: "mùa lễ hội", "đêm nghệ thuật" vừa to trên hình vừa nằm trong phụ đề.*
- Hỏi từng thứ trên hình: *bỏ đi thì người xem có mất thông tin không?* Không mất thì xoá. Cả video 3–5 chữ lớn là đủ.
- Chừa trống ít nhất một bên người; chữ cách mép ≥ 64 px, không chạm tóc và mặt.
- Tên người hiện một lần, 3–4 s. Nhãn nguồn hoặc "Mô phỏng" là thông tin trung thực nên giữ, nhưng nhỏ và ở góc.

### 6. Nền ghép (khi dẫn chương trình)
- **Ấm, sáng, kiểu ảnh chụp thật:** màn LED cảnh đẹp, đèn vàng, hoa. Bị chê "nhìn phát sợ": xanh gắt, mảng đen lớn, hình vẽ phẳng.
- Da và nền cùng nhiệt màu. Gửi **2–3 nền để chọn** trong storyboard, ghép sẵn mặt người dùng. Nền AI thì nói rõ và nhắc bật nhãn AI của TikTok.

### 7. Trước khi giao, trả lời đủ
1. Đọc bản bóc băng cả video: câu nào chưa trọn? 2. Nhạc có chỗ nào mất? 3. Mặt ở 100% có nét bằng clip gốc không? 4. Còn chữ nào xoá được? 5. Có vang hay chói không? Không tự nghe được thì nói thẳng.

## Hướng đã chọn: "ĐIỆN ẢNH SÁNG" (lai cách 3 + cách 2) — MẶC ĐỊNH (27/12/2026)

Người dùng chê kiểu tối giản/explainer bên dưới là **"vibe AI quá"** (thẻ kính tối, chữ mono gõ máy, ba chấm cửa sổ = ngôn ngữ template công nghệ). Đã cho chọn 3 hướng (`projects/khoi-dong-giong-mc/3-huong-edit/`): MC truyền hình / vlog tay làm / điện ảnh. Người dùng: *"thích cái cuối (điện ảnh), nhưng muốn sự sáng tạo, hình ảnh sáng của cái thứ hai"* → bản lai `Cach3cong2.jpg`, code `Looks.tsx` (look 4).

> **Cập nhật cùng ngày (sau khi xem `Cach3cong2.jpg`)** — người dùng: *"màu kinh quá, nhợt nhạt quá… chỉ sửa cách edit thôi, còn màu, filter tôi thấy đẹp rồi"* và *"chữ kiểu hiệu ứng… nhìn hơi trẻ con"*. Bản đang chờ duyệt: `BanSua_DienAnh.jpg` (look 5 trong `Looks.tsx`). Các quy tắc hiện hành:
> - **KHÔNG đổi màu footage** (không sepia, không bloom, không giảm bão hòa, không teal, không vignette, không hạt film). Giữ đúng màu sau ESRGAN + bộ lọc làm đẹp. Chỉ chỉnh màu khi người dùng yêu cầu.
> - **KHÔNG chữ viết tay, khoanh tròn, mũi tên vẽ tay, chú thích "thật đó!"** → bị coi là trẻ con.
> - Sáng tạo kiểu "người lớn": **chữ tiêu đề serif lớn nằm SAU người** (tách người bằng BiRefNet portrait, đè lại lên chữ; để chỉ ~10–15% chữ khuất sau tóc/má cho còn đọc được), **ô cận cảnh kiểu phim tài liệu** (cắt phóng chi tiết từ chính khung đó, viền trắng 4 px + bóng mềm, chú thích small caps), **đường chú thích mảnh thẳng 2 px + chấm tròn** (kiểu ảnh sản phẩm) thay mũi tên vẽ tay.
> - Chữ trên tường sáng dùng mực tối `#1E1A17`; từ khóa trong phụ đề = serif nghiêng **trắng** (không màu).

**Tuyệt đối tránh** (bị coi là "AI"): chữ monospace, thẻ kiểu terminal/cửa sổ, chấm đỏ-vàng-xanh, chữ gõ từng ký tự có con trỏ, thẻ kính mờ tối, ô màu sau từ khóa, sticker nhiều màu.

**Khung**
- Viền đen điện ảnh **2.39:1** (khung 1920×1080 → viền trên/dưới 138 px). Viền trên: small caps chương bên trái ("CHƯƠNG II — ĐẾM"), tên "ANH QUÂN" bên phải — Be Vietnam Pro 500 19 px, giãn chữ 0.42em, trắng 55%.
- **Phụ đề nằm trong viền đen dưới**: Be Vietnam Pro 400 36 px trắng 93%, cả câu ngắn; **từ khóa = serif nghiêng Cormorant Garamond 600 46 px màu vàng ấm `#FFD27A`** (không ô, không viền).

**Chữ trên hình**
- Đặt ở khoảng tường trống (thường bên trái người), **mực tối `#2B2420`** trên tường sáng (không cần gradient tối): small caps nhỏ → tiêu đề **Cormorant Garamond 600 ~130 px** → dòng phụ **serif nghiêng màu mực đỏ `#C8402C`**.
- Số liệu (đếm/đồng hồ): numeral serif 300 rất to (~330 px) + "/ 30" nhỏ + vạch mảnh + small caps.

## Phong cách tối giản / explainer — ⚠️ BỊ CHÊ "vibe AI" (27/12/2026), chỉ giữ phần âm thanh, phụ đề tách cụm và bộ lọc làm đẹp

Người dùng gửi 3 video mẫu và nói: *"học theo phong cách edit như thế này, thay vì cho tôi quá màu mè"*. Từ nay **không dùng sticker Baloo nhiều màu, viền đen dày, nảy spring, karaoke vàng** trừ khi được xin lại. Ví dụ đã dựng: `projects/khoi-dong-giong-mc/v2-toi-gian/`, template `templates/MinimalExplainer.tsx`.

**Phụ đề**
- **Be Vietnam Pro 700**, 46 px trên 1080p ngang (dọc: ~54 px), trắng, hiện **cả cụm** (không karaoke từng từ), mỗi dòng ≤ ~24 ký tự / ≤ 6 từ, tách theo mốc Whisper, **không tách giữa từ ghép** ("chuẩn | bị", "cổ | họng"), mỗi dòng ≥ 0,8 s.
- Nền **ô tối mờ** `rgba(8,10,14,0.62)` bo 14 px, không viền chữ dày (chỉ bóng 0 2px 6px).
- **1 từ khóa/dòng** (nếu có) tô **ô màu nhấn** chữ trắng, bo 10 px. Dòng không có từ khóa thì để trắng hết — không cố tô.
- Vị trí: ngang → bottom 70 px; dọc → khoảng 62–68% chiều cao (giữa-dưới như mẫu), tránh cột nút phải.

**Bộ lọc làm đẹp tự nhiên (người dùng yêu cầu 27/12/2026: "hài hoà nhất, cho gầy đi xíu")** — mặc định cho mọi video người dùng xuất hiện trước camera
- Công cụ: `tools/beauty.py video <in.mp4> <out.mp4> --slim 0.07 --smooth 0.55` (ảnh: `beauty.py image a.png b.png`). Cần `pip install mediapipe` + `apt-get install -y libegl1` + model `face_landmarker.task` (tải từ `storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task`, đặt ở `~/.cache/mediapipe/`). Sau khi cài mediapipe phải gỡ `opencv-contrib-python` nó kéo theo và cài lại `opencv-python-headless`.
- **Thon mặt**: kéo viền hàm/má (điểm 361–377 / 132–148) về trục giữa mặt 7%, nặng nhất ở góc hàm, nhẹ dần lên tai và xuống cằm; **ghim** mắt, mũi, khóe miệng, cằm → đồ vật ngang miệng (đũa, bút) vẫn thẳng. Tự giảm khi quay nghiêng, tắt/bật dần khi mất mặt.
- **Mịn da**: chỉ trong vùng da (đa giác mặt × xác suất màu da lấy mẫu ở hai má, trừ mắt/lông mày/môi/tóc mái), bilateral 2 lớp ở nửa độ phân giải, **trả lại 65% vân da mịn** → không bị "da nhựa".
- Làm mượt điểm mặt theo thời gian (Gaussian σ = 1 khung, không trễ) → không rung viền hàm.
- Chạy **sau ESRGAN, trước Remotion** (trên shot 2560×1440). Chạy song song 3 shot (`xargs -P 3`).
- Giới hạn: **không thon người/vai** (kéo vai sẽ làm cong khung tranh/cạnh tường phía sau); thon mặt ≤ 0.09 — quá mức đó mặt mất tự nhiên.

- **Kiểm khung lỗi trước khi giao** (Remotion thỉnh thoảng chụp hỏng 1 khung → ảnh vỡ thành lưới lặp): đọc video thu nhỏ 160×90 xám, khung nào lệch > 30 so với cả khung trước lẫn sau trong khi hai khung đó giống nhau → render lại khung đó bằng `remotion still --frame=N` rồi đè vào bằng `overlay=enable='eq(n,N)'`. Bản v2 có 4 khung như vậy (1664, 2009, 2200, 2326).

**Âm thanh (nhẹ hơn hẳn bản sticker)**
- Giọng và nhạc nền: theo mục QUY TẮC BẮT BUỘC (2 và 3).
- SFX: chỉ whoosh nhẹ ở giây 0 (0.32), swoosh rất nhỏ khi thẻ xuất hiện (0.1), ding rất nhỏ khi hoàn thành (0.1–0.12). **Bỏ impact, pop, boing, sparkle.**
- Master **-16 LUFS** (mẫu -16,5 đến -19,7), `loudnorm` 2 lượt linear + `alimiter=limit=0.8` → true peak ≤ -1,5 dBTP.

## Sở thích đã xác nhận (17/12/2026, video "Giọng cổ vs giọng bụng")

Người dùng chê bản đầu: font chưa đẹp, âm thanh chưa rõ, zoom quá cận, SFX nhỏ, chưa màu mè, không cần khung dọc. Bản 2 sửa đúng các góp ý đó; **âm thanh bản 2 được người dùng xác nhận là ổn**, phần hình chưa có nhận xét thêm. Dùng bản 2 làm mặc định:

**Quy trình**
- Luôn làm **storyboard trước** (trang có ảnh từng cảnh: timeline, hình ảnh, subtitle, keytext, yêu cầu dựng + danh sách điểm cần duyệt), **chỉ dựng sau khi được duyệt**. Ví dụ: `projects/giong-co-vs-giong-bung/storyboard.html`.
- Điểm chưa được trả lời → làm theo đề xuất đã ghi trong storyboard và nói rõ trong báo cáo.

**Khung hình & zoom**
- Footage quay ngang → **giữ khung ngang 1920×1080**, không ép sang dọc.
- Khung nền là **toàn cảnh (100%)**, chỉ punch-in **tối đa ~120%** ở điểm nhấn; đẩy máy chậm 100→112% ở đoạn cao trào. Người dùng thích zoom ra/vào theo câu, nhưng ghét khung quá cận.

**Chữ — kiểu sticker "màu mè"** — ⚠️ *ĐÃ THAY bằng kiểu tối giản (27/12/2026). Chỉ dùng khi người dùng xin lại sticker màu.*
- Keytext = **sticker màu**: font **Baloo 2** 800, nền vàng `#FFD21F` / hồng `#FF4F9A` / xanh `#22C7F0` / tím `#8B5CF6` / trắng, chữ đen (hoặc trắng trên hồng/tím), **viền đen 6px, bóng đặc 8–10px, nghiêng ±2–5°, nảy vào (spring)**, kèm emoji. Đặt **hai bên người** (trái 3–36%, phải 64–97%), không đè lên mặt.
- Hook giây 0: hai sticker đối lập hai bên + huy hiệu tròn "VS" màu vàng ở giữa.
- **Subtitle karaoke**: Montserrat 800, ~58px trên 1080p, trắng **viền đen 10px** (`paint-order: stroke fill`), **từ đang nói chuyển vàng + phóng 1.08**, ở đáy khung (bottom ~6%), rộng tối đa 74%.
- Nhãn chủ đề nhỏ góc trái trên (nền đen mờ, viền vàng) sau hook.
- So sánh/đo lường → thẻ màu có **thanh mức chuyển màu xanh→vàng→đỏ**.
- Quy tắc "một màu nhấn" ở mục 1 **không áp dụng** cho kiểu này.

**Âm thanh — sạch, rõ, KHÔNG ồm** (cập nhật 18/12/2026: người dùng chê bản "Giọng cổ vs giọng bụng" bị **ồm**, nhạc và impact hơi to)
- Nguyên nhân đo được ở bản cũ: dải 150–300 Hz chiếm 14,6% năng lượng, trên 6 kHz chỉ 0,8% (đục, ồm); nhạc lo-fi cũ gần như toàn dải dưới 300 Hz; impact cũ toàn sub 20–80 Hz. **Không dùng lại `tools/audio_gen.py` (lo-fi) và impact cũ của `sfx2.py`.**
- Chuỗi giọng chống ồm (**chỉ khi đo thấy ồm**, không còn là mặc định):
  `highpass=f=110:poles=2,afftdn=nf=-25:nr=10,equalizer=f=250:t=q:w=1.0:g=-4.5,equalizer=f=500:t=q:w=1.2:g=-1.5,equalizer=f=3500:t=q:w=1.0:g=4,equalizer=f=9000:t=h:w=0.7:g=3,acompressor=threshold=-24dB:ratio=3:attack=8:release=160:makeup=3dB`
  - Câu cảm thán lẫn tiếng nước/gió: `nr=5` (lọc mạnh làm tiếng nước méo).
  - Phòng ồn hơn (quạt, điều hòa) → `nr` 15–20; nghe kỹ để không méo giọng. Ghép đoạn: fade 10–20 ms ở mối nối.
- Tiếng môi trường (suối, thác, rừng): `highpass=f=150:poles=2,equalizer=f=260:t=q:w=1.0:g=-3.5,equalizer=f=8000:t=h:w=0.7:g=1.5,acompressor=threshold=-26dB:ratio=2` — bỏ gió/rung, **không** lọc ồn mạnh. Chuẩn từng shot về một mức (thác -20/-21, rừng -22/-24 LUFS), giới hạn tăng ≤ +12 dB.
- **Nhạc & SFX chỉ to ở hook** (người dùng yêu cầu) — *mức dưới đây là của kiểu sticker; kiểu tối giản dùng mức nhẹ hơn ở mục 27/12:*
  - Hook: nhạc ~0.6 (nhạc -15,8 LUFS) + impact 0.85 + pop/whoosh 0.75–0.85 → hook to hơn thân bài ~5 dB.
  - Thân bài: nhạc ~0.38; SFX nhỏ 0.3–0.45 (pop sticker 0.4, swoosh 0.3, whoosh 0.4).
  - Có lời: nhạc hạ còn 0.14–0.2 (thấp hơn giọng 16–18 dB). Slow-motion/đoạn thị phạm: tắt nhạc 1 nhịp.
- Nhạc tự tạo: `tools/music_trek.py <out.wav> <giây>` (112 BPM, marimba + pluck + clap + hat, bass ngắn, cắt dưới 70 Hz, giảm 220 Hz). Impact gọn: `tools/impact_tight.py <out.wav>` (cắt dưới 45 Hz). Các SFX khác vẫn lấy từ `tools/sfx2.py`.
- Master: render audio riêng (`--codec=wav`), tăng gain về **-14,5 ±0,5 LUFS**, `alimiter=limit=0.72` để **true peak ≤ -1 dBTP sau AAC** (limit 0.89 cho ra +0,8 dBTP — bị clip), rồi ghép với hình.
- So sánh âm lượng (vd. giọng cổ vs giọng bụng): bù độ chênh bằng `volume=-XdB:enable='between(t,a,b)'`, báo số dB cho người dùng.

**Khung dọc (footage quay dọc)** — ví dụ đã giao: `projects/ao-vua-trekking/`
- Giữ dọc 1080×1920. Vùng chữ: ngang 5%–86% (tránh cột nút phải), sticker ở 13–64% chiều cao tùy chỗ trống của cảnh; nhãn địa điểm "📍" góc trái trên (top 150 px).
- Subtitle karaoke Montserrat 800 62 px (câu cảm thán 92 px), đáy khối ở **bottom 22%**; lời tiếng Anh có dòng dịch tiếng Việt Be Vietnam Pro 700 42 px màu `#FFF3B0` bên dưới.
- Hook kiểu "**ĐỪNG** làm điều này ❌ / khi đến <địa điểm>" (chữ ĐỪNG đỏ `#FF2E4D` 150 px) rồi **giải thích ngay ở cảnh 2** ("Đi sâu vào trong rừng 👣 / có 1 góc RẤT ÍT KHÁCH 🤫") và trả lời lại ở cảnh cao trào.

**Chất lượng hình** (cập nhật 20/12/2026 — người dùng yêu cầu "tập trung vào chất lượng video")
- **Mặc định khi người dùng nhấn mạnh chất lượng** (đã duyệt qua storyboard "Khởi động giọng MC", `projects/khoi-dong-giong-mc/`):
  lọc nhiễu thời gian `hqdn3d=1:1:4:4` → **Real-ESRGAN x4** (realesr-general-x4v3) → thu về **2560×1440** → **trộn 70% ESRGAN + 30% lanczos/unsharp** (ESRGAN 100% làm da bóng như nhựa) → cân màu → x264 CRF 12. Bản trung gian 2560×1440 giúp punch-in 112–115% vẫn nét trên khung 1920×1080.
  - Công cụ: `tools/esr_hq.py <src> <t0> <t1> <out.mp4> [tốc_độ]`. Chạy **bf16 trên AMX**: ~1,7 s/khung (4 nhân, máy rảnh), ~2,5–3 s khi máy bận. Chỉ xử lý **đúng các frame được dùng** (đoạn tua x2/x4 thì tua trước rồi mới nâng nét).
  - Luôn đưa **ảnh so sánh trước/sau** (cắt vùng mặt, cùng khung hình) vào storyboard để người dùng duyệt.
- Cân màu: đo pixel tường gần trung tính (sáng, ít bão hòa) để tính hệ số kênh; phòng quay của người dùng ám hồng tím → `colorchannelmixer=gg=1.022:bb=0.99,curves=all='0/0 0.25/0.23 0.75/0.78 1/1',eq=saturation=1.08`.
- Nhanh (không cần AI): `hqdn3d=2:2:3:3,scale=…:flags=lanczos,unsharp=5:5:0.8:3:3:0.0,eq=contrast=1.05:saturation=1.12:gamma=1.02`.
- **Không** chạy ESRGAN trên ảnh đã thu nhỏ — mặt bị như tranh vẽ. Kích thước crop phải là số chẵn (yuv420).
- Kỹ thuật: tiến trình chạy nền bằng `nohup` **bị dừng khi hết lượt trả lời** → chạy việc dài bằng chế độ chạy nền của công cụ Bash ngay trong lượt dựng. Mọi `ffmpeg` gọi từ script phải có `-nostdin` (nếu không nó "ăn" stdin của vòng lặp `while read`).

**Video hướng dẫn / bài tập (nói trước camera)**
- Thị phạm dài thì rút gọn bằng tua x2–x4 ở đoạn giữa (giọng tua bằng `atempo`, không méo cao độ) + nhãn "⏩ x4" góc phải trên; **đồng hồ/thanh tiến độ vẫn chạy theo thời gian thật**.
- Thẻ màu: đồng hồ ⏱️ + thanh xanh→vàng→đỏ (bài giữ hơi), số đếm to nảy theo mốc Whisper từng số, checklist ✅ tổng kết (mỗi dấu tích + "ding" nhỏ).
- Nhãn góc trái trên kèm tiến độ "· Bài x/3". Lời bị méo (ngậm đũa/bút) → không phụ đề, dùng sticker hướng dẫn.
- Whisper không nhận ra âm phi ngôn ngữ (xì hơi, ngân, rung môi) và hay bịa chữ ở đó → đo phổ (trọng tâm phổ ~7–8 kHz = tiếng "xì") trước khi kết luận.

## 0. Quy trình bắt buộc khi nhận footage

1. `ffprobe` từng file → độ dài, hướng (dọc/ngang), fps, có tiếng nói hay không.
2. Có lời nói → `whisper-ctranslate2 <file> --model small --language vi --device cpu --compute_type int8 --word_timestamps True --output_format json` (cần mốc thời gian từng từ để chữ nhảy theo lời).
3. **Chọn 1 trong 3 công thức bên dưới** dựa vào footage — nói rõ cho người dùng mình chọn công thức nào và vì sao, trước khi render.
4. Dựng theo hướng Điện ảnh, render đúng hướng của footage (ngang 1920×1080 hoặc dọc 1080×1920), 30fps, H.264, tổng -16 LUFS.
5. Xuất 1 ảnh preview (contact sheet) cho người dùng duyệt trước khi render bản cuối nếu video > 30s.

## 1. Nguyên tắc chung (đúng cho cả 5 video)

- **Khung hình**: dọc 9:16 (4/5 video mẫu). Footage quay ngang → giữ ngang 16:9 (xem Sở thích đã xác nhận).
- **Hook trong 1–2 giây đầu**: luôn có tiêu đề/câu mở to ở giây 0. Không bao giờ mở bằng cảnh trống không chữ.
- **Vùng an toàn chữ**: chữ nằm trong khoảng 15%–70% chiều cao, tránh 12% mép phải (cột nút TikTok) và 20% dưới cùng (caption + tên).
- **Không transition hoa mỹ**: 100% là cắt cứng (hard cut). Chuyển cảnh "tự nhiên" bằng động tác (đưa tay che ống kính, bước ra khỏi khung, xoay camera) thay vì hiệu ứng.
- **Không thêm logo/watermark/endcard** — endcard TikTok trong mẫu là do nền tảng thêm, không phải style.
- **Grade nhẹ, giữ tự nhiên**: độ bão hòa thấp–vừa; không LUT nặng. Ngoại lệ là công thức C (tối, tương phản cao).
- **Một video = một hệ màu chữ**: trắng làm chủ đạo + đúng 1 màu nhấn (vàng là chính) — chỉ cho kiểu tối giản; kiểu sticker màu (chỉ khi được xin) dùng bảng 4–5 màu.

## 2. Ba công thức

### A. "Một ngày của mình" — Timestamp vlog (mẫu v2, v3, v5)
Dùng khi: footage là chuỗi hoạt động trong ngày, **không có lời nói**, chỉ nhạc.

- **Nhịp cắt nhanh**: trung bình **0,9–1,4 s/shot**; cùng 1 hoạt động thì cắt 2–4 góc ngắn liên tiếp (cầm cốc → rót → uống). Cắt theo hành động, bám nhạc lỏng (chỉ ~1/2 số cắt rơi đúng beat) — **ưu tiên khớp động tác hơn khớp beat**.
- **Mở đầu**: montage 3–5 clip rất ngắn dưới **1 tiêu đề cố định** giữa màn hình:
  - kiểu v2: nhiều dòng xếp chồng ("12 hours / Vừa tập / Vừa học / Vừa làm") + vài ngôi sao ✦ lấp lánh trang trí;
  - kiểu v5: "Daily Vlog" chữ đậm + dòng phụ nhỏ **gõ từng chữ** có con trỏ █;
  - kiểu v3: "UNI VLOG" + dòng nhỏ "THURSDAY · 7:00 · @handle", chữ nhỏ phía trên gõ từng ký tự.
- **Caption timestamp** xuyên suốt, ở **giữa khung, hơi thấp (~55–60% chiều cao)**:
  - dòng 1: giờ `05:45` (to vừa, trắng, đổ bóng nhẹ),
  - dòng 2: hoạt động ngắn gọn 2–5 chữ ("Thức dậy", "Pack đồ đi học", "Đi bộ dốc") cỡ nhỏ.
  - Giờ đổi khi chuyển sang hoạt động mới, giữ nguyên qua nhiều shot cùng hoạt động.
- **Biến thể "aesthetic" (v3)**: không ghi giờ, chỉ 1 từ thường viết thường kéo dài chữ cái cuối ("studyyyyy", "work harddddd", "doneeee") + dòng emoji/kaomoji nhỏ bên dưới (˚₊‧ ✧ 📚 ☕ ‧₊˚). Grade tối, ấm, rất ít màu (sat thấp nhất trong 5 video).
- **Âm thanh**: chỉ nhạc (lo-fi/pop 120–140 BPM), không voiceover; có thể giữ chút tiếng môi trường.
- **Kết**: shot "đêm/kết ngày" (laptop, đi ngủ) + caption kiểu "23:00 · Làm việc nốt rồi đi ngủ 😴" hoặc "good night".

### B. Kể chuyện bằng voiceover (mẫu v4)
Dùng khi: có lời kể/voiceover, video 60–120 s, nội dung tâm sự/quan điểm.

- **Nhịp chậm hơn**: trung bình **~3,5 s/shot**, shot dài theo câu nói; đoạn đầu (hook) cắt nhanh ~1 s.
- **Chữ = từ khóa của lời nói, không phải phụ đề đầy đủ**: mỗi câu chỉ hiện 2–6 từ quan trọng, **hiện từng từ đúng lúc được nói** (lấy word timestamp từ Whisper), xếp 2 tầng:
  - tầng trên: chữ trắng, đậm, nhỏ hơn ("Mình chỉ là", "Câu chuyện đời thường");
  - tầng dưới: **từ khóa màu vàng**, to hơn ("Bình thường", "điều thú vị", "Độc lập") — hoặc hồng nhạt cho ý dịu ("1 cô gái bình thường", "Hạnh phúc").
- **Thủ pháp nhấn ý**: gạch ngang chữ cũ rồi hiện chữ mới (~~hình tượng hoàn hảo~~ → 1 cô gái bình thường); checklist có dấu ✅ ("Xem podcast: ✅", "hiểu bản thân: ✅"); dấu ngoặc kép cho từ mỉa ("hoàn hảo"); emoji cuối câu ":>", "<3".
- **Hiển thị**: chữ pop-in (scale 0.8→1, ~6 frame), không bay lượn; đặt **1/3 trên** khung khi mặt/người ở dưới, đổi sang giữa khi khung trên bận.
- **Grade**: sáng, ấm, tự nhiên (luma cao nhất trong 5 video).
- **Âm thanh**: voiceover rõ (ưu tiên), nhạc nền nhỏ hơn lời ~ -18 đến -20 dB; tổng ~ -12 LUFS.
- **Kết**: câu kêu gọi xem tiếp/follow, quay lại cảnh mở đầu (vòng tròn).

### C. Talking-head có hook chữ to (mẫu v1)
Dùng khi: người nói trực tiếp vào camera, video dạy/chia sẻ mẹo, ≤ 30 s.

- **Đổi góc liên tục ~2–3 s/shot**: trung → cận → góc thấp từ dưới lên → toàn cảnh; dùng tay đưa sát ống kính làm điểm cắt.
- **Chữ cực to, in hoa, siêu đậm** (Montserrat Black / Anton), 2 dòng xếp chồng, chiếm ~80% bề ngang:
  - màu vàng `#F7C60A` hoặc trắng; biến thể dòng 2 chỉ có **viền (outline)**;
  - **chữ nằm SAU người** (người che một phần chữ) — dựng bằng cách tách nền (mask) hoặc đặt chữ lên vùng tường phía sau đầu;
  - chữ phụ nhỏ trắng đậm ("INI", "INI HOOK") đặt cạnh tay/mặt, xuất hiện theo lời.
- **Grade**: tối, low-key, tương phản mạnh, tông xanh-cam (đèn thực tế trong phòng).
- **Âm thanh**: lời nói là chính, dải động lớn, có thể chèn SFX "whoosh/pop" khi chữ xuất hiện.

## 3. Kiểu chữ (font cần hỗ trợ tiếng Việt)

| Vai trò | Font đề xuất (Google Fonts) | Ghi chú |
|---|---|---|
| Caption timestamp / chữ trắng nhỏ | **Be Vietnam Pro** 600–700 | Trắng, bóng đổ `0 2px 6px rgba(0,0,0,.45)` |
| Từ khóa kể chuyện (B) | **Be Vietnam Pro** 800 | Vàng `#FFD21F`, hồng `#F6C1D9`, viền mảnh tối |
| Hook chữ to (C) | **Montserrat** 900 (chữ đặc) · **Poppins** 900 (chữ viền) | Vàng `#F7C60A`, trắng; Montserrat có nét chồng nên viền sẽ lộ nét → dùng Poppins cho bản viền. Poppins thiếu một số dấu tiếng Việt → chữ viền chỉ dùng cho chữ không dấu/in hoa tiếng Anh |
| Tiêu đề vlog (A) | **Montserrat** 800 hoặc Be Vietnam Pro 800 | Trắng, bóng đổ mềm |

Không dùng font viết tay, không gradient chữ, không chữ 3D.

## 4. Dựng bằng Remotion

Copy `templates/VlogStyles.tsx` vào `src/` của project Remotion. Các component:

- `<TimestampCaption time="05:45" label="Thức dậy" />` — công thức A
- `<HookStack lines={["12 hours","Vừa tập","Vừa học","Vừa làm"]} sparkles />` — mở đầu A
- `<TypewriterTitle title="Daily Vlog" subtitle="30 ngày tập dậy sớm" />` — mở đầu A (v5)
- `<KeywordPop top="Mình chỉ là" bottom="Bình thường" startFrame={..} />` — công thức B; truyền `words` có mốc frame để hiện từng từ
- `<StrikeSwap from="hình tượng hoàn hảo" to="1 cô gái bình thường" />` — công thức B
- `<BigHook line1="VISUAL" line2="HOOK" variant="yellow|white|outline" />` — công thức C

Render: `npx remotion render src/index.ts <Comp> out/x.mp4 --browser-executable=/opt/pw-browsers/chromium`

## 5. Việc cắt bằng FFmpeg (khi chỉ cần nhanh)

- Cắt chính xác: `ffmpeg -ss <start> -to <end> -i in.mp4 -c:v libx264 -crf 18 -preset medium -c:a aac out.mp4`
- Chuẩn hóa dọc 1080×1920 từ clip ngang (crop giữa): `-vf "crop=ih*9/16:ih,scale=1080:1920"`
- Chuẩn hóa âm lượng: `-af loudnorm=I=-14:TP=-1.5:LRA=11`
- Phát hiện cảnh: `-vf "select='gt(scene,0.3)',showinfo" -f null -`

## 6. Kiểm tra trước khi giao

- [ ] Giây 0 đã có chữ hook?
- [ ] Không có chữ nằm trong vùng UI của TikTok (phải 12%, dưới 20%)?
- [ ] Dấu tiếng Việt hiển thị đúng (ả, ỗ, ư…)?
- [ ] Nhịp cắt đúng công thức (A ≈ 1 s, B ≈ 3–4 s, C ≈ 2–3 s)?
- [ ] Chỉ 1 màu nhấn?
- [ ] Âm lượng tổng khoảng -16 LUFS, lời nói không bị nhạc đè?
- [ ] Đã trả lời đủ mục 7 của QUY TẮC BẮT BUỘC?
