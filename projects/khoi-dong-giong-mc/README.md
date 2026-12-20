# 3 phút khởi động giọng trước khi dẫn (project 4)

Video ngang 1920×1080, ~82 s, ghép 4 clip talking-head (1112×624). Storyboard đã duyệt: `storyboard.html`.

- `tools/plan.py` — danh sách cảnh/shot (clip, vào, ra, tốc độ, zoom): nguồn chung cho storyboard và dựng.
- `tools/esr_pieces.py` — nâng nét AI đúng từng shot: hqdn3d → Real-ESRGAN x4 bf16 → 2560×1440 → trộn 70/30 với lanczos+unsharp → cân màu. ~2–3 s/khung trên 4 nhân.
- `tools/build_p5.py` — `src/p5-edl.json` (shot, karaoke, số đếm, đồng hồ, mốc sticker) + giọng đã lọc chống ồm (tiếng xì hơi không lọc ồn).
- `tools/music_light.py` — nhạc nền nhẹ (BPM=100). `tools/final.sh` — render + ghép âm thanh master + nén bản giao.
- `src/P5.tsx` — composition Remotion: sticker màu, huy hiệu ➜, thẻ đồng hồ, số đếm, checklist, nhãn tua nhanh, karaoke.
