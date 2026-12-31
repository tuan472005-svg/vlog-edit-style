#!/usr/bin/env bash
# tools/xemtruoc.sh bac|nam  -> out/xem_<bo>.mp4 : hook + cảnh 5-7 (tiện tỳ, Hoàng hậu, cú tát), nửa độ phân giải, đã master
set -euo pipefail; BO=$1; cd "$(dirname "$0")/.."; mkdir -p public/a out
rm -f public/a/*.wav; cp public/a_$BO/*.wav public/a/; cp public/a_$BO/loi.json src/loi.json
read A1 B1 A2 B2 < <(python3 -c "
import sys; sys.path.insert(0,'tools'); from moc import moc; M=moc('src/loi.json'); f=lambda s: int(round(s*30))
print(0, f(M['S2_0'][0]-0.25)-1, f(M['S5_0'][0]-0.5), f(M['S8_0'][0]-0.3))")
R="npx remotion render src/index.ts Tap1 --scale=0.5 --browser-executable=/opt/pw-browsers/chromium --concurrency=4 --log=error"
$R out/p1.mp4 --frames=$A1-$B1 2>&1 | grep -iv "memory\|docker\|lower amount" || true
$R out/p2.mp4 --frames=$A2-$B2 2>&1 | grep -iv "memory\|docker\|lower amount" || true
printf "file 'p1.mp4'\nfile 'p2.mp4'\n" > out/ds.txt
ffmpeg -v error -y -f concat -safe 0 -i out/ds.txt -c:v libx264 -crf 20 -preset fast -c:a pcm_s16le out/raw_$BO.mkv
ffmpeg -v error -y -i out/raw_$BO.mkv -vn -ac 2 -ar 48000 out/raw_$BO.wav
G=$(python3 -c "import soundfile as sf,pyloudnorm as p;x,r=sf.read('out/raw_$BO.wav');print(round(-14.5-p.Meter(r).integrated_loudness(x),2))")
ffmpeg -v error -y -i out/raw_$BO.wav -af "volume=${G}dB,alimiter=limit=0.72:level=false" -ar 48000 out/m_$BO.wav
ffmpeg -v error -y -i out/raw_$BO.mkv -i out/m_$BO.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k out/xem_$BO.mp4
ffmpeg -i out/xem_$BO.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
echo "đoạn 1: khung $A1-$B1, đoạn 2: khung $A2-$B2"
