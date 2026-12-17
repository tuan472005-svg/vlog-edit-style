# Số liệu phân tích 5 video mẫu (17/12/2026)

Đo bằng FFmpeg (phát hiện cảnh `scene>0.30`, `ebur128`, `signalstats`), Whisper small, HyperFrames `beats`.
Endcard TikTok (~4 s cuối mỗi video) đã loại khỏi nhận xét style.

| # | File gốc | Khung | Dài | Số cắt | TB/shot | Loudness | LRA | Luma / Sat | Âm thanh | Công thức |
|---|---|---|---|---|---|---|---|---|---|---|
| v1 | 1000051514 | 576×1024 dọc | 24,9 s | 10 | 2,3 s | -17,6 LUFS | 13,9 | 70 / 11 (tối) | Lời nói (tiếng Indonesia) | C |
| v2 | 1000051515 | 576×1024 dọc | 59,3 s | 54 | 1,1 s | -10,3 LUFS | 3,0 | 114 / 17 | Chỉ nhạc, 136 BPM | A |
| v3 | 1000051516 | 1024×576 ngang | 35,9 s | 39 | 0,9 s | -15,5 LUFS | 3,6 | 92 / 7 (ít màu nhất) | Chỉ nhạc, 141 BPM | A (aesthetic) |
| v4 | 1000051517 | 576×1024 dọc | 114,9 s | 32 | 3,5 s | -11,4 LUFS | 2,4 | 124 / 14 (sáng nhất) | Voiceover tiếng Việt + nhạc | B |
| v5 | 1000051518 | 576×1024 dọc | 92,0 s | 67 | 1,4 s | -22,2 LUFS | 17,0 | 110 / 9 | Nhạc + tiếng môi trường, 121 BPM | A |

Tất cả 30 fps, H.264 + AAC 44,1 kHz.

## Cắt có khớp beat không?
Tỷ lệ điểm cắt nằm trong ±0,08 s quanh beat, so với cắt ngẫu nhiên:
- v2: 22/53 (ngẫu nhiên ≈ 20) → **không bám beat**
- v3: 18/37 (ngẫu nhiên ≈ 14) → bám nhẹ
- v5: 32/67 (ngẫu nhiên ≈ 21) → bám vừa

Kết luận: cắt theo **động tác/hoạt động** là chính, beat là phụ.

## Ghi chú từng video

- **v1** — Talking-head dạy về "visual hook". Mở bằng cảnh quay qua khe, cầm micro "INI" (= "đây"). Chữ "VISUAL HOOK" Montserrat-Black: bản vàng-oliu mờ, bản trắng với dòng 2 outline, bản vàng `#F7C60A` đặt sau người (người che chữ). Góc máy đổi liên tục: cận, góc thấp, tay đưa vào ống kính, toàn cảnh ngồi trên bàn.
- **v2** — "12 hours vừa tập vừa học vừa làm". Hook 3 s: chữ 4 dòng + ngôi sao ✦ trên montage nhanh. Sau đó caption giờ ("5:30 / Dậy trời vẫn tối", "7:50 / Pack đồ đi học", "12:30 / Ăn rất là trưa"). Nhiều cận cảnh tay/đồ vật, gương, POV.
- **v3** — "UNI VLOG", quay ngang, tối và ấm. Dòng meta "THURSDAY 7:00 @handle", chữ nhỏ gõ từng ký tự. Caption 1 từ viết thường kéo dài + dòng emoji/kaomoji.
- **v4** — Kể chuyện "Mình 25 tuổi, cuộc sống chẳng có gì đặc biệt". Từ khóa hiện từng từ theo lời: trắng ở trên, vàng/hồng ở dưới. Gạch ngang chữ, checklist ✅, ngoặc kép "hoàn hảo". Cảnh đời thường trong phòng, nhiều shot dài cố định (chân máy).
- **v5** — "Daily Vlog — 30 ngày tập dậy sớm đón Tết". Tiêu đề cố định, dòng phụ gõ chữ có con trỏ. Caption giờ "05:45 / Thức dậy" … "23:00 / Làm việc nốt rồi đi ngủ 😴". Nhiều selfie cầm tay, POV đi xe máy.
