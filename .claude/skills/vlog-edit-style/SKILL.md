---
name: vlog-edit-style
description: Phong cách edit video ngắn (TikTok/Reels/Shorts, dọc hoặc ngang) của người dùng — học từ 5 video mẫu và từ góp ý trực tiếp khi dựng — vlog "một ngày của mình" có timestamp, vlog kể chuyện bằng voiceover với chữ nhảy theo lời, talking-head có hook chữ to, sticker chữ màu, subtitle karaoke, SFX rõ. Dùng khi người dùng nhờ edit/cắt/ghép video, làm vlog, làm phụ đề, thêm chữ, làm hook, hoặc nói "edit theo style của mình".
---

# Phong cách edit vlog ngắn của người dùng

Học từ 5 video mẫu (số liệu chi tiết: `references/analysis.md`). Component Remotion dựng sẵn: `templates/VlogStyles.tsx` (kiểu tối giản) và `templates/StickerStyle-example.tsx` (kiểu sticker màu — **kiểu người dùng đang chọn**).

> **Mục "Sở thích đã xác nhận" ngay dưới đây đến từ góp ý trực tiếp của người dùng và ưu tiên hơn mọi quy tắc khác trong file.** Ví dụ hoàn chỉnh đã được duyệt: `projects/giong-co-vs-giong-bung/` ở gốc repo.

## Sở thích đã xác nhận (17/12/2026, video "Giọng cổ vs giọng bụng")

Người dùng chê bản đầu: font chưa đẹp, âm thanh chưa rõ, zoom quá cận, SFX nhỏ, chưa màu mè, không cần khung dọc. Bản 2 sửa đúng các góp ý đó; **âm thanh bản 2 được người dùng xác nhận là ổn**, phần hình chưa có nhận xét thêm. Dùng bản 2 làm mặc định:

**Quy trình**
- Luôn làm **storyboard trước** (trang có ảnh từng cảnh: timeline, hình ảnh, subtitle, keytext, yêu cầu dựng + danh sách điểm cần duyệt), **chỉ dựng sau khi được duyệt**. Ví dụ: `projects/giong-co-vs-giong-bung/storyboard.html`.
- Điểm chưa được trả lời → làm theo đề xuất đã ghi trong storyboard và nói rõ trong báo cáo.

**Khung hình & zoom**
- Footage quay ngang → **giữ khung ngang 1920×1080**, không ép sang dọc.
- Khung nền là **toàn cảnh (100%)**, chỉ punch-in **tối đa ~120%** ở điểm nhấn; đẩy máy chậm 100→112% ở đoạn cao trào. Người dùng thích zoom ra/vào theo câu, nhưng ghét khung quá cận.

**Chữ — "màu mè" là đúng ý**
- Keytext = **sticker màu**: font **Baloo 2** 800, nền vàng `#FFD21F` / hồng `#FF4F9A` / xanh `#22C7F0` / tím `#8B5CF6` / trắng, chữ đen (hoặc trắng trên hồng/tím), **viền đen 6px, bóng đặc 8–10px, nghiêng ±2–5°, nảy vào (spring)**, kèm emoji. Đặt **hai bên người** (trái 3–36%, phải 64–97%), không đè lên mặt.
- Hook giây 0: hai sticker đối lập hai bên + huy hiệu tròn "VS" màu vàng ở giữa.
- **Subtitle karaoke**: Montserrat 800, ~58px trên 1080p, trắng **viền đen 10px** (`paint-order: stroke fill`), **từ đang nói chuyển vàng + phóng 1.08**, ở đáy khung (bottom ~6%), rộng tối đa 74%.
- Nhãn chủ đề nhỏ góc trái trên (nền đen mờ, viền vàng) sau hook.
- So sánh/đo lường → thẻ màu có **thanh mức chuyển màu xanh→vàng→đỏ**.
- Quy tắc "một màu nhấn" ở mục 1 **không áp dụng** cho kiểu này.

**Âm thanh — phải sạch, ít ồn, giọng rõ** (người dùng duyệt đúng chuỗi xử lý này)
- Chuỗi xử lý giọng (FFmpeg):
  `highpass=f=90,afftdn=nf=-25:nr=12,equalizer=f=280:t=q:w=1.2:g=-2.5,equalizer=f=3200:t=q:w=1.0:g=3.5,equalizer=f=9000:t=h:w=0.7:g=1.5,acompressor=threshold=-24dB:ratio=3:attack=8:release=160:makeup=3dB,volume=<chỉnh để đạt -14 LUFS>,alimiter=limit=0.89:level=false`
  - Phòng ồn hơn (quạt, điều hòa) → tăng `nr` lên 15–20 và nâng `nf` (vd. -30); nghe kỹ để không méo giọng.
  - Ghép đoạn: fade 10 ms ở mỗi mối nối để không bị "tách".
- Tổng **-14 LUFS**, đỉnh ≤ -0,6 dBFS. Đo bằng `ebur128` trước khi giao.
- Nếu nội dung là **so sánh âm lượng** (vd. giọng cổ vs giọng bụng): bộ nén làm giảm độ chênh → bù lại bằng `volume=-XdB:enable='between(t,a,b)'` cho đoạn nhỏ để độ chênh gần bản gốc; báo số dB cho người dùng.
- Nhạc nền nhỏ hơn giọng ~16–18 dB (volume ~0.12 với nhạc -15,5 LUFS), **tắt hẳn** ở đoạn thị phạm/nghe so sánh, vào lại ở cảnh kết.
- **SFX phải to, rõ** (người dùng chê "hơi bé"): volume 0.6–1.0 trong Remotion. Bộ chuẩn tạo bằng `tools/sfx2.py <thư mục>`: impact (giây 0 + khi hook dòng 2), riser trước impact, pop cho mỗi sticker, swoosh cho mỗi cú zoom vào, whoosh quét stereo khi chuyển cảnh bằng động tác, click khi hiện thẻ, ding khi gạch chữ, sparkle ở câu kết. Nhạc lo-fi tự tạo: `tools/audio_gen.py <thư mục>` (không bản quyền; người dùng có thể gửi nhạc riêng).

**Chất lượng hình**
- Phóng ≤ 2 lần (vd. 624p → 1080p ngang): `hqdn3d=2:2:3:3,scale=…:flags=lanczos,unsharp=5:5:0.8:3:3:0.0,eq=contrast=1.05:saturation=1.12:gamma=1.02`.
- Phóng ~3 lần (crop dọc từ bản ngang): AI Real-ESRGAN `tools/upscale.py` (realesr-general-x4v3, CPU ~2,3 s/khung với 352×624). **Không** chạy ESRGAN trên ảnh đã thu nhỏ — mặt bị như tranh vẽ.
- Kích thước crop phải là số chẵn (yuv420) — 351 px gây hình bị xé chéo.

## 0. Quy trình bắt buộc khi nhận footage

1. `ffprobe` từng file → độ dài, hướng (dọc/ngang), fps, có tiếng nói hay không.
2. Có lời nói → `whisper-ctranslate2 <file> --model small --language vi --device cpu --compute_type int8 --word_timestamps True --output_format json` (cần mốc thời gian từng từ để chữ nhảy theo lời).
3. **Chọn 1 trong 3 công thức bên dưới** dựa vào footage — nói rõ cho người dùng mình chọn công thức nào và vì sao, trước khi render.
4. Dựng bằng Remotion (mặc định `templates/StickerStyle-example.tsx`), render đúng hướng của footage (ngang 1920×1080 hoặc dọc 1080×1920), 30fps, H.264, tổng ~ -14 LUFS.
5. Xuất 1 ảnh preview (contact sheet) cho người dùng duyệt trước khi render bản cuối nếu video > 30s.

## 1. Nguyên tắc chung (đúng cho cả 5 video)

- **Khung hình**: dọc 9:16 (4/5 video mẫu). Footage quay ngang → giữ ngang 16:9 (xem Sở thích đã xác nhận).
- **Hook trong 1–2 giây đầu**: luôn có tiêu đề/câu mở to ở giây 0. Không bao giờ mở bằng cảnh trống không chữ.
- **Vùng an toàn chữ**: chữ nằm trong khoảng 15%–70% chiều cao, tránh 12% mép phải (cột nút TikTok) và 20% dưới cùng (caption + tên).
- **Không transition hoa mỹ**: 100% là cắt cứng (hard cut). Chuyển cảnh "tự nhiên" bằng động tác (đưa tay che ống kính, bước ra khỏi khung, xoay camera) thay vì hiệu ứng.
- **Không thêm logo/watermark/endcard** — endcard TikTok trong mẫu là do nền tảng thêm, không phải style.
- **Grade nhẹ, giữ tự nhiên**: độ bão hòa thấp–vừa; không LUT nặng. Ngoại lệ là công thức C (tối, tương phản cao).
- **Một video = một hệ màu chữ**: trắng làm chủ đạo + đúng 1 màu nhấn (vàng là chính) — chỉ cho kiểu tối giản; kiểu sticker màu (mặc định hiện tại) dùng bảng 4–5 màu.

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
- [ ] Âm lượng tổng -12 đến -14 LUFS, lời nói không bị nhạc đè?
