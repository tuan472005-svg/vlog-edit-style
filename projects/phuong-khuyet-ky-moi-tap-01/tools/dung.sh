#!/usr/bin/env bash
# Dựng Tập 1 (bản đồng đạo diễn) từ đầu. Chạy trong thư mục dự án (cần ffmpeg, python3 + vieneu, faster-whisper, pyloudnorm, soundfile; node + remotion).
set -euo pipefail
SKILL=../../.claude/skills/vlog-edit-style/tools
mkdir -p public/a public/s out
# 1. SFX tổng hợp (tát mạnh và tiếng khóc thật CC0 nằm sẵn trong public/s, không bị ghi đè; am_thanh.py có seed cố định -> ra y hệt).
python3 tools/am_thanh.py public/s 300     # SFX tổng hợp + nhạc bản đầu (seed cố định)
ffmpeg -v error -y -i public/s/nhac.wav -af "volume=2.8dB,alimiter=limit=0.89:attack=3:release=60:level=false" -ar 48000 public/s/nhac_cu.wav
# pop/whoosh/swoosh/sparkle lấy từ sfx2.py của dự án giong-co-vs-giong-bung (impact của nó bị thay ngay sau)
sed "s#OUT='[^']*'#OUT='public/s/'#" ../giong-co-vs-giong-bung/tools/sfx2.py | python3 -
python3 $SKILL/impact_tight.py public/s/sfx_impact.wav
# trống thẻ nhân vật, chén sứ vỡ, hộp gỗ, bạc leng keng (seed cố định)
python3 tools/sfx_moi.py public/s
# 2. Giọng: bản final dùng public/a_final (giọng Nam toàn bộ, đã rút nhịp). public/a_bac, public/a_nam là bản nháp v2 (kịch bản cũ storyboard/kichban_v2.json).
#    Bản thô đã chọn nằm ở public/a_tho; cân nhịp theo vai: python3 tools/rut_nhip.py public/a_tho public/a_final kichban.json
#    Lồng lại từ đầu: BO=nam SO_BAN=5 NGUONG=0.08 python3 tools/long_tieng.py kichban.json public/a_tho
#    Đọc lại vài câu: BO=bac SO_BAN=8 python3 tools/long_tieng.py kichban.json public/a_bac S7_0,S2_0
#    Thử giọng cho một câu: python3 tools/long_tieng.py kichban.json public/a_vc --thu S4_1 "Mỹ Duyên,Thục Đoan:1.5"
BO=${BO:-final}
rm -f public/a/*.wav; cp public/a_$BO/*.wav public/a/; cp public/a_$BO/loi.json src/loi.json
# 2b. Nhạc đổi theo cảnh (nhac.json): đoạn yên ả = nhạc bản đầu, đoạn dồn dập = nhạc cổ trang mới
python3 tools/nhac_cung.py nhac.json src/loi.json src/thoigian.ts public/s/nhac_moi.wav
ffmpeg -v error -y -i public/s/nhac_moi.wav -af "alimiter=limit=0.89:attack=3:release=60:level=false" -ar 48000 public/s/nhac.wav
# 3. Hình + tiếng (mix thô)
npx remotion render src/index.ts Tap2 out/tap1_raw.mp4 --browser-executable=/opt/pw-browsers/chromium --concurrency=4 --crf=18 --audio-bitrate=320k
# 4. Master tiếng: -14,5 LUFS, alimiter 0,72 -> true peak <= -1 dBTP sau AAC
ffmpeg -v error -y -i out/tap1_raw.mp4 -vn -ac 2 -ar 48000 out/raw.wav
G=$(python3 -c "import soundfile as sf,pyloudnorm as p;x,r=sf.read('out/raw.wav');print(round(-14.5-p.Meter(r).integrated_loudness(x),2))")
ffmpeg -v error -y -i out/raw.wav -af "volume=${G}dB,alimiter=limit=0.72:level=false" -ar 48000 out/master.wav
ffmpeg -v error -y -i out/tap1_raw.mp4 -i out/master.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k out/tap1.mp4
ffmpeg -i out/tap1.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
