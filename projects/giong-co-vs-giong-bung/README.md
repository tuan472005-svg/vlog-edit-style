# Giọng cổ vs giọng bụng

Video 39,6 s ghép từ 2 clip nói trước camera (1112×624). Bản cuối được duyệt: **khung ngang 1920×1080** (`P3`).
Bản dọc 9:16 (`P2`) là bản đầu, người dùng chưa ưng (zoom quá cận, chữ chưa đẹp, SFX nhỏ).

## Thư mục
- `storyboard.html`, `plan.json` — storyboard đã duyệt (9 cảnh, mốc cắt theo giây của clip gốc)
- `src/P3.tsx` — bản dựng cuối (sticker màu, subtitle karaoke, thẻ thanh âm lượng)
- `src/p3-edl.json` — danh sách cắt, subtitle, mốc keytext, dữ liệu thanh âm lượng
- `public/p3/` — nhạc nền và SFX (tự tạo bằng `tools/audio_gen.py`, `tools/sfx2.py`, không bản quyền)
- `tools/build_edl.py` — tạo edl + `voice_raw.wav` từ video gốc
- `tools/make_footage.sh` — tạo hình 1920×1080 và giọng đã xử lý

Video gốc và file đã render **không** lưu trong repo (quá nặng). Cần tải lại 2 video gốc khi muốn dựng lại.

## Dựng lại
1. Copy `src/`, `public/`, `tools/` vào một project Remotion (cần `remotion @remotion/cli @remotion/google-fonts react react-dom`; Python cần `numpy scipy`).
2. Đặt video gốc vào `src/r1.mp4`, `src/r2.mp4` → chạy `python3 tools/build_edl.py` (sửa đường dẫn P/PUB ở đầu file) → `bash tools/make_footage.sh`.
3. `npx remotion render src/index.ts P3 out/video.mp4 --crf=16 --browser-executable=/opt/pw-browsers/chromium`
4. Kiểm tra âm lượng: tổng ~ -14 LUFS, đỉnh ≤ -1 dBFS.
