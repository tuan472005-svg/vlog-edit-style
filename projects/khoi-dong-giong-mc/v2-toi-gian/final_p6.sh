#!/bin/bash
# Bản phong cách tối giản: render hình (muted) + âm thanh WAV, master -16 LUFS, ghép
set -e
cd /home/user/editor
B=/opt/pw-browsers/chromium
npx remotion render src/index.ts P6 out/p6_raw.mp4 --codec=h264 --crf=14 --muted --browser-executable=$B --log=error
npx remotion render src/index.ts P6 out/p6_mix.wav --codec=wav --browser-executable=$B --log=error
M=$(ffmpeg -nostdin -v info -i out/p6_mix.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
mi=$(echo "$M" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")
set -- $mi
ffmpeg -nostdin -v error -y -i out/p6_mix.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$1:measured_TP=$2:measured_LRA=$3:measured_thresh=$4:offset=$5:linear=true,alimiter=limit=0.8:level=false" -ar 48000 out/p6_master.wav
ffmpeg -nostdin -v error -y -i out/p6_raw.mp4 -i out/p6_master.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -maxrate 20M -bufsize 40M \
  -pix_fmt yuv420p -profile:v high -c:a aac -b:a 320k -movflags +faststart -shortest out/khoi-dong-giong-mc-v2.mp4
ffprobe -v error -show_entries format=duration,size:stream=width,height,codec_name -of compact out/khoi-dong-giong-mc-v2.mp4
ffmpeg -nostdin -v info -i out/khoi-dong-giong-mc-v2.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
echo FINAL_OK
