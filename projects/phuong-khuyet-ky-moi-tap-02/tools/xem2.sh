#!/usr/bin/env bash
# Bản xem trước giọng v2 cho storyboard Tập 2: hook + cảnh Vĩnh Thọ (S7), nửa độ phân giải, đã master.
#   tools/xem2.sh public/a_mau_f    (thư mục giọng mẫu đã rút nhịp, có loi.json)
# Câu chưa lồng dùng mốc ước lượng (out/loi_uoc.json) + file lặng, để thời gian khớp bản thật.
set -euo pipefail; AM=$1; cd "$(dirname "$0")/.."; mkdir -p public/a out out/sb/xem
[ -f out/loi_uoc.json ] || python3 tools/loi_uoc.py kichban.json out/loi_uoc.json
python3 - "$AM" <<'PY'
import json, sys, numpy as np, soundfile as sf, shutil, os
am = sys.argv[1]; that = {x['ten']: x for x in json.load(open(am + '/loi.json'))}
L = [that.get(x['ten'], x) for x in json.load(open('out/loi_uoc.json'))]
for f in os.listdir('public/a'): os.remove('public/a/' + f)
for x in L:
    if x['ten'] in that: shutil.copy(f"{am}/{x['ten']}.wav", f"public/a/{x['ten']}.wav")
    else: sf.write(f"public/a/{x['ten']}.wav", np.zeros((4800, 1)), 48000)
json.dump(L, open('src/loi.json', 'w'), ensure_ascii=False)
print('thật', len(that), '/ ước', len(L) - len(that))
PY
python3 tools/nhac_cung.py nhac.json src/loi.json src/thoigian.ts public/s/nhac_moi.wav
ffmpeg -v error -y -i public/s/nhac_moi.wav -af "alimiter=limit=0.89:attack=3:release=60:level=false" -ar 48000 public/s/nhac.wav
read A1 B1 A2 B2 < <(python3 tools/moc2.py src/loi.json | python3 -c "
import json,sys; M=json.load(sys.stdin)['moc']; f=lambda s:int(round(s*30))
print(0, f(M['S2_0'][0]-0.3)-1, f(M['S7_0'][0]-0.4), f(M['S8_0'][0]-0.4))")
R="npx remotion render src/index.ts Tap2 --scale=0.5 --browser-executable=/opt/pw-browsers/chromium --concurrency=4 --log=error"
$R out/p1.mp4 --frames=$A1-$B1 2>&1 | grep -iv "memory\|docker\|lower amount" || true
$R out/p2.mp4 --frames=$A2-$B2 2>&1 | grep -iv "memory\|docker\|lower amount" || true
printf "file 'p1.mp4'\nfile 'p2.mp4'\n" > out/ds.txt
ffmpeg -v error -y -f concat -safe 0 -i out/ds.txt -c:v libx264 -crf 21 -preset fast -c:a pcm_s16le out/raw_xem.mkv
ffmpeg -v error -y -i out/raw_xem.mkv -vn -ac 2 -ar 48000 out/raw_xem.wav
G=$(python3 -c "import soundfile as sf,pyloudnorm as p;x,r=sf.read('out/raw_xem.wav');print(round(-14.5-p.Meter(r).integrated_loudness(x),2))")
ffmpeg -v error -y -i out/raw_xem.wav -af "volume=${G}dB,alimiter=limit=0.72:level=false" -ar 48000 out/m_xem.wav
ffmpeg -v error -y -i out/raw_xem.mkv -i out/m_xem.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -movflags +faststart out/sb/xem/giong_v2.mp4
ffmpeg -i out/sb/xem/giong_v2.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
echo "hook: khung $A1-$B1 | Vĩnh Thọ: khung $A2-$B2"
