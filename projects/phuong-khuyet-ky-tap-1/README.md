# Phượng Khuyết Ký · Tập 1 — video dọc từ game cung đấu

Video dọc 1080×1920, ~2:06 (bộ giọng Bắc) hoặc ~2:22 (bộ giọng Nam), dựng từ 16 lượt chơi thật của game “Phượng Khuyết Ký” (repo `phuong-khuyet-ky`).
Kể như một bộ phim: người kể ngôi thứ ba, mọi vai đọc theo kiểu lồng tiếng phim cung đấu.
Hình là sân khấu 2D của chính game (`src/engine/dong-co.js`, `the-gioi.js` chép từ app): cùng vị trí, trang phục, tư thế, biểu cảm.

**Trạng thái:** storyboard bản 2 chờ duyệt (`storyboard/index.html`; bản đầy đủ có hai video nháp, nghe từng câu ở cả hai bộ giọng, thử giọng nữ chính và SFX nằm ở artifact “Storyboard Phượng Khuyết Ký tập 1”). Chưa dựng bản cuối.

## Bản 2 thay đổi gì
- Hook mới: “Quý phi đánh người ngay giữa mặt Hoàng hậu. Nhưng nàng không biết: có kẻ đang mượn danh nàng để hại người.” Kết: “Nếu là Quý phi, bạn sẽ làm gì?”.
- Bỏ người kể “tôi” (xuyên không); sticker và nhãn không còn chữ “tôi”.
- Hai bộ giọng (`kichban.json` → `bo_giong.bac`, `bo_giong.nam`); nữ chính Lục Thường tại đổi từ Kim Thanh sang Mỹ Duyên.
- Tiếng tát mới to hơn ~10 dB; tiếng khóc là bản thu thật; nhạc tắt sau cú tát và nhường tiếng khóc.

## Cấu trúc
- `kichban.json` — 13 cảnh, 28 câu `[vai, lời, cảm xúc]`; `bo_giong` (9 vai × 2 bộ, có nâng/hạ tông); `cam_xuc` (kể phim, lạnh, mỉa, quát, nghẹn khóc, thì thầm, xướng: tốc độ, độ kéo chỗ ngắt, độ vang, độ to, chuỗi lọc riêng).
- `tools/long_tieng.py` — giọng kiểu lồng tiếng: VieNeu-TTS đọc K lần (`SO_BAN`), làm chậm giữ formant, chuỗi chống ồm, nhấn/rung giọng theo cảm xúc, chèn khoảng lặng ở dấu câu theo vị trí chữ của Whisper, vang điện, chuẩn độ to; giữ bản rõ chữ nhất rồi bản lên xuống giọng nhiều nhất; ghi `loi.json` (mốc từng chữ cho karaoke). `--thu` để thử nhiều giọng cho một câu.
- `public/a_bac/`, `public/a_nam/` — 28 câu đã chọn của mỗi bộ + `loi.json`. `public/a_vc/` — 5 giọng thử cho nữ chính. TTS ngẫu nhiên nên không tạo lại được y hệt.
- `public/s/sfx_tat_manh.wav`, `sfx_khoc1-3.wav`, `sfx_khocB.wav` — dựng từ bản thu FSD50K giấy phép CC0: tiếng vỗ tay 180770, 180760 (tát); “crying woman” 172738 của AlucardsBride (khóc A); “CryingGirl” 404142 của Topschool (khóc B). Các SFX còn lại tổng hợp bằng `tools/am_thanh.py`.
- `tools/dung.sh` — dựng bản cuối: `BO=bac tools/dung.sh` (hoặc `BO=nam`), master −14,5 LUFS, alimiter 0,72.
- `tools/xemtruoc.sh bac|nam` — video nháp nửa độ phân giải (hook + cảnh 5–7), đã master.
- `tools/moc.py` — tính mốc thời gian như `src/thoigian.ts` (để biết khung nào cần xuất ảnh).
- `tools/lam_sb.py`, `tools/xong_sb2.py`, `tools/sb2_mau.html`, `storyboard/de_xuat.json` — ráp storyboard bản 2 vào `out/sb2/`.
- `src/thoigian.ts` — dòng thời gian bám độ dài thật của giọng; `T/E/W` = đầu câu / cuối câu / lúc nói tới một chữ; `NGHI` = khoảng lặng thêm sau câu (cú tát, tiếng khóc).
- `src/daodien.ts` — các shot (hook tua nhanh cú tát → Khôn Ninh liền mạch → cung đạo → ba nghi phạm → Vĩnh Thọ), nhịp diễn, máy (≤120%), sticker, vòng khoanh, SFX.
- `src/SanKhau.ts` — vẽ sân khấu tại thời điểm t bằng engine game, nội suy như app, rung máy khi tát.
- `src/Tap1.tsx` — khung dọc: nền mờ, sân khấu, nhãn, sticker Baloo 2, phụ đề karaoke Montserrat (chia trang không tách cụm tên), chớp trắng, nhạc nhường lời và tiếng khóc mượt.
- `stills.mjs` — xuất ảnh khung bất kỳ: `node stills.mjs 45 1664 3706`.
- `tools/tts.py` — bộ đọc của bản 1 (giữ để tham khảo).

## Lệnh thường dùng (trong thư mục dự án)
```bash
tools/xemtruoc.sh bac                       # video nháp bộ Bắc -> out/xem_bac.mp4
python3 tools/lam_sb.py x                   # danh sách khung ảnh cho storyboard
python3 tools/xong_sb2.py                   # ráp storyboard -> out/sb2/index.html
BO=bac tools/dung.sh                        # bản cuối (chỉ chạy sau khi storyboard được duyệt)
```
