# Khởi động giọng MC — bản 2, phong cách tối giản (27/12/2026)

Dựng lại video "3 phút khởi động giọng trước khi dẫn" theo 3 video mẫu người dùng gửi ("không quá màu mè").

- Cùng EDL, cùng shot nâng nét ESRGAN 2560×1440, cùng giọng đã xử lý chống ồm của bản 1 (`../src/p5-edl.json`, `public/p5/`).
- `P6.tsx` — composition Remotion 1920×1080 (đăng ký `P6` trong `Root.tsx`).
- `p6-subs.json` — phụ đề tách lại thành cụm ngắn ≤ 6 từ, mỗi dòng 1 từ khóa (`key`) tô ô màu nhấn.
- `final_p6.sh` — render hình (muted) + WAV, master -16 LUFS (loudnorm 2 lượt + alimiter 0.8), ghép → `out/khoi-dong-giong-mc-v2.mp4`.

Khác bản 1: bỏ sticker Baloo nhiều màu/viền đen/nảy; bỏ karaoke vàng; 1 màu nhấn `#FF3D5A`; thẻ kính tối + chữ mono gõ từng ký tự; thanh tiến trình 3 bài; grade trầm + vignette; nhạc thân bài ~-22 dB dưới giọng; SFX chỉ còn whoosh/swoosh/ding rất nhỏ.
