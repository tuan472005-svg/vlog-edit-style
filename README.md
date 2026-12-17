# vlog-edit-style

Skill cho Claude Code: phong cách edit video ngắn dọc (TikTok/Reels/Shorts 9:16), học từ 5 video mẫu.

- `.claude/skills/vlog-edit-style/SKILL.md`: quy trình, 3 công thức (A. vlog "một ngày" có giờ · B. kể chuyện có voiceover · C. talking-head hook chữ to), font, màu, checklist
- `.claude/skills/vlog-edit-style/references/analysis.md`: số liệu đo từ 5 video mẫu
- `.claude/skills/vlog-edit-style/templates/VlogStyles.tsx`: 7 component Remotion kiểu tối giản
- `.claude/skills/vlog-edit-style/templates/StickerStyle-example.tsx`: kiểu sticker màu + subtitle karaoke (mặc định hiện tại)
- `.claude/skills/vlog-edit-style/tools/`: tạo nhạc lo-fi, bộ SFX, AI upscale
- `projects/giong-co-vs-giong-bung/`: project hoàn chỉnh (storyboard, code dựng, nhạc, SFX, script)
- `projects/super-ta-app/`: app luyện nói phản xạ tiếng Anh/中文 (Claude artifact): 16 mục, ôn L1–L4 + Google Calendar, IELTS, HSK, Tour guide, MC

Mở phiên Claude Code với repo này là skill tự được nạp.

## Công cụ cần có
FFmpeg, yt-dlp, faster-whisper (`whisper-ctranslate2`), Remotion (+ `@remotion/google-fonts`), HyperFrames.
