#!/usr/bin/env bash
# Dựng Tập 1 từ đầu. Chạy trong thư mục dự án (cần ffmpeg, python3 + vieneu, faster-whisper, pyloudnorm, soundfile; node + remotion).
set -euo pipefail
SKILL=../../.claude/skills/vlog-edit-style/tools
mkdir -p public/a public/s out
# 1. Nhạc + SFX (am_thanh.py có seed cố định -> ra y hệt). Nhạc nâng lên -15,8 LUFS, chặn đỉnh -1 dB.
python3 tools/am_thanh.py public/s 125
# pop/whoosh/swoosh/sparkle lấy từ sfx2.py của dự án giong-co-vs-giong-bung (impact của nó bị thay ngay sau)
sed "s#OUT='[^']*'#OUT='public/s/'#" ../giong-co-vs-giong-bung/tools/sfx2.py | python3 -
python3 $SKILL/impact_tight.py public/s/sfx_impact.wav
ffmpeg -v error -y -i public/s/nhac.wav -af "volume=2.8dB,alimiter=limit=0.89:attack=3:release=60:level=false" -ar 48000 public/s/nhac_n.wav && mv public/s/nhac_n.wav public/s/nhac.wav
# 2. Giọng: các bản đã chọn nằm sẵn trong public/a. Chỉ chạy lại khi muốn đọc lại câu nào đó (vd S7_0,S2_0):
#    SO_BAN=8 python3 tools/tts.py kichban.json public/a S7_0,S2_0 && cp public/a/loi.json src/loi.json
# 3. Hình + tiếng (mix thô)
npx remotion render src/index.ts Tap1 out/tap1_raw.mp4 --browser-executable=/opt/pw-browsers/chromium --concurrency=4
# 4. Master tiếng: -14,5 LUFS, alimiter 0,72 -> true peak <= -1 dBTP sau AAC
ffmpeg -v error -y -i out/tap1_raw.mp4 -vn -ac 2 -ar 48000 out/raw.wav
G=$(python3 -c "import soundfile as sf,pyloudnorm as p;x,r=sf.read('out/raw.wav');print(round(-14.5-p.Meter(r).integrated_loudness(x),2))")
ffmpeg -v error -y -i out/raw.wav -af "volume=${G}dB,alimiter=limit=0.72:level=false" -ar 48000 out/master.wav
ffmpeg -v error -y -i out/tap1_raw.mp4 -i out/master.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k out/tap1.mp4
ffmpeg -i out/tap1.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
