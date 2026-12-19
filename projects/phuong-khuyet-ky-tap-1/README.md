# Phượng Khuyết Ký · Tập 1 — video dọc từ game cung đấu

Video dọc 1080×1920, ~106,6 giây, dựng từ 16 lượt chơi thật của game “Phượng Khuyết Ký” (repo `phuong-khuyet-ky`).
Hình là sân khấu 2D của chính game (`src/engine/dong-co.js`, `the-gioi.js` chép từ app): cùng vị trí, trang phục, tư thế, biểu cảm.

**Trạng thái:** storyboard chờ duyệt (`storyboard/index.html`; bản đầy đủ có giọng đọc, SFX và video nháp 13,5 giây nằm ở artifact “Storyboard Phượng Khuyết Ký tập 1”). Chưa dựng bản cuối.

## Cấu trúc
- `kichban.json` — 13 cảnh, 28 câu, phân vai 9 giọng VieNeu-TTS (người kể “tôi”: Ngọc Linh; Vương Quý phi: Mai Anh; Triệu Quý phi: Trúc Ly; Hoàng hậu: Ngọc Huyền; Lan phi: Quỳnh Anh; Dao tần: Đoan Trang; Lục Thường tại: Kim Thanh; Phùng công công: Phạm Tuyên +4; Giang Phúc: Xuân Vĩnh +5).
- `tools/tts.py` — mỗi câu đọc K lần (`SO_BAN`, mặc định 4), Whisper small chấm độ rõ, giữ bản tốt nhất, lọc chống ồm, −17 LUFS, ghi `loi.json` (độ dài + mốc từng chữ cho karaoke). Có thể đọc lại riêng vài câu.
- `tools/am_thanh.py` — nhạc đàn tranh ngũ cung + SFX tát, chiêng, chén sứ, cửa, bút lông, bước chân, hít sâu, nấc khóc (tổng hợp, seed cố định).
- `tools/dung.sh` — các bước dựng và master tiếng (−14,5 LUFS, alimiter 0,72).
- `src/thoigian.ts` — dòng thời gian bám độ dài thật của giọng; `T/E/W` = đầu câu / cuối câu / lúc nói tới một chữ.
- `src/daodien.ts` — các shot (hook tua nhanh cú tát → Khôn Ninh liền mạch → cung đạo → ba nghi phạm → Vĩnh Thọ), nhịp diễn, máy (≤120%), sticker, vòng khoanh, SFX.
- `src/SanKhau.ts` — vẽ sân khấu tại thời điểm t bằng engine game, nội suy như app, rung máy khi tát.
- `src/Tap1.tsx` — khung dọc: nền mờ, sân khấu, nhãn, sticker Baloo 2, phụ đề karaoke Montserrat (chia trang không tách cụm tên), chớp trắng, nhạc nhường lời mượt.
- `public/a/` — 28 câu thoại đã chọn (không tạo lại được y hệt vì TTS ngẫu nhiên). `public/s/` tạo bằng `tools/dung.sh`.
- `stills.mjs` — xuất ảnh khung bất kỳ: `node stills.mjs 45 1540 3150`.
