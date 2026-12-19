# Phượng Khuyết Ký · Tập 1 — video dọc từ game cung đấu

Video dọc 1080×1920, **~5:07**, dựng từ 27 lượt chơi thật (Tập 1) của game “Phượng Khuyết Ký” (repo `phuong-khuyet-ky`).
Kể như một bộ phim: người kể ngôi thứ ba, **mọi vai giọng Nam**, đọc kiểu lồng tiếng phim cung đấu.
Hình là sân khấu 2D của chính game (`src/engine/dong-co.js`, `the-gioi.js` chép từ app): cùng vị trí, trang phục, tư thế, biểu cảm.

**Trạng thái:** bản final đã dựng (`tools/dung.sh`). Bản 2 (storyboard, giọng Bắc/Nam, kịch bản `storyboard/kichban_v2.json`) giữ để tham khảo.

## Bản final
- Mạch: hook cú tát (0–7 s) → intro phim: bản đồ Tử Cấm Thành, “Triều Đại Khải · Cảnh Hòa năm thứ 5”, thẻ tên phim “Phượng Khuyết Ký · 90 tập · Tập 1”, giới thiệu 14 nhân vật (zoom từng người, thẻ tên + trống) → Khôn Ninh (lượt 1–16, cú tát, khẩu dụ) → Dưỡng Tâm (song hành) → Vĩnh Thọ → Nội Vụ Phủ (song hành, hộp bạc) → Trữ Tú (lượt 20–27: chén vỡ, đe dọa, mảnh sứ, kẻ nghe lén, lệnh trừ khử Lục Tiểu Vân) → Ngự Thiện Phòng/Diên Hy (song hành) → kết “nữ chính bị nhắm”, “Dao tần… bạn hay thù?”, sticker “Tập 2”.
- Bí mật của GM (ai thật sự cắt than, chuyện vô sinh, bẫy chậu than) không lộ; video chỉ gợi “có kẻ mượn danh nàng”.
- Giọng: `kichban.json` → `bo_giong.nam` (14 vai); cảm xúc đẩy mạnh (`danh`/`quat` nhanh hơn, cao hơn, to hơn, nhiệt độ TTS 1.0; `doa` thấp và chậm); chữ đánh dấu `*` trong lời được nhấn to thêm 5 dB và tô hồng trong phụ đề.
- `tools/rut_nhip.py` (bản 3, theo góp ý “Quý phi quá nhanh, vai khác hơi chậm”): đưa từng câu về tốc độ mục tiêu theo vai. Quý phi 2,75–3,25 chữ/giây (trước 4,3), ngừng trước cụm nhấn và kéo chữ nhấn; vai khác 3,1–3,6 chữ/giây. Giọng thô đã chọn ở `public/a_tho`, bản đã cân ở `public/a_final`.
- Bản 4 (góp ý: nhạc đoạn yên ả thích bản đầu hơn; Quý phi bị nuốt chữ): nhạc lai — đoạn yên ả dùng lại nhạc bản đầu (`kieu: cu`), đoạn dồn dập dùng nhạc cổ trang mới; 13 câu Quý phi lồng lại chậm ngay từ đầu (bo_giong tempo 0.84, nhiệt 0.85, nhấn bằng “…”), bỏ cắt ghép; chọn bản bằng Whisper medium; `tools/soat.py` soát toàn bộ 62 câu (đều đủ chữ). “tiện tỳ” viết “tiện tì” cho máy đọc rõ.
- Nhạc (bản 3): cổ trang đổi theo cảnh, `tools/nhac_cung.py` + `nhac.json` (gay cấn → hùng tráng → căng dần → gay cấn → trang nghiêm → bí ẩn → u tối dồn → dịu nhẹ → treo).
- “Câm mồm!” đổi thành “Ngươi câm miệng cho ta!”: giọng Nam của máy đọc hai chữ “Câm mồm” thành “Cám ơn” ở cả 8 lần thử. Cảnh “hỏi từng người” (S10) đã khôi phục ở bản 3 (người dùng cho phép 5–6 phút).
- SFX mới (`tools/sfx_moi.py`): trống thẻ nhân vật, chén sứ vỡ, hộp gỗ, bạc leng keng.
- Quy trình cho các tập sau (90 tập): skill `.claude/skills/phim-cung-dau/SKILL.md`.
- Lưu ý: YouTube Shorts tối đa 3 phút → trên YouTube đăng dạng video thường; TikTok/Facebook đăng nguyên bản.

## Cấu trúc
- `kichban.json` — 20 cảnh, 62 câu `[vai, lời, cảm xúc]`; `bo_giong` (9 vai × 2 bộ, có nâng/hạ tông); `cam_xuc` (kể phim, lạnh, mỉa, quát, nghẹn khóc, thì thầm, xướng: tốc độ, độ kéo chỗ ngắt, độ vang, độ to, chuỗi lọc riêng).
- `tools/long_tieng.py` — giọng kiểu lồng tiếng: VieNeu-TTS đọc K lần (`SO_BAN`), làm chậm giữ formant, chuỗi chống ồm, nhấn/rung giọng theo cảm xúc, chèn khoảng lặng ở dấu câu theo vị trí chữ của Whisper, vang điện, chuẩn độ to; giữ bản rõ chữ nhất rồi bản lên xuống giọng nhiều nhất; ghi `loi.json` (mốc từng chữ cho karaoke). `--thu` để thử nhiều giọng cho một câu.
- `public/a_bac/`, `public/a_nam/` — 28 câu đã chọn của mỗi bộ + `loi.json`. `public/a_vc/` — 5 giọng thử cho nữ chính. TTS ngẫu nhiên nên không tạo lại được y hệt.
- `public/s/sfx_tat_manh.wav`, `sfx_khoc1-3.wav`, `sfx_khocB.wav` — dựng từ bản thu FSD50K giấy phép CC0: tiếng vỗ tay 180770, 180760 (tát); “crying woman” 172738 của AlucardsBride (khóc A); “CryingGirl” 404142 của Topschool (khóc B). Các SFX còn lại tổng hợp bằng `tools/am_thanh.py`.
- `tools/dung.sh` — dựng bản final: `tools/dung.sh` (mặc định `BO=final` → `public/a_final`), master −14,5 LUFS, alimiter 0,72.
- `public/a_tho/` — 62 câu giọng Nam đã chọn (thô); `public/a_final/` — sau khi cân nhịp + `loi.json` (có `nhan`: chữ được nhấn, `toc`: hệ số tốc độ).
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
tools/dung.sh                               # bản final -> out/tap1.mp4
```
