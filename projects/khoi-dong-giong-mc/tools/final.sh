#!/bin/bash
# Ghép bản cuối: hardlink shot AI vào public/p5/hq, render Remotion, ghép âm thanh đã master, nén bản giao
set -e
cd /home/user/editor
mkdir -p public/p5/hq
for f in project4/up/p*.mp4; do case $f in *.tmp.mp4) continue;; esac; ln -f $f public/p5/hq/$(basename $f); done
ls public/p5/hq | wc -l
ln -sfn hq public/p5/v
npx remotion render src/index.ts P5 out/mc_raw.mp4 --codec=h264 --crf=14 --muted --browser-executable=/opt/pw-browsers/chromium --log=error
ffmpeg -v error -y -i out/mc_raw.mp4 -i out/mc_master.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -maxrate 20M -bufsize 40M \
  -pix_fmt yuv420p -profile:v high -c:a aac -b:a 320k -movflags +faststart -shortest out/khoi-dong-giong-mc.mp4
ffprobe -v error -show_entries format=duration,size:stream=width,height,r_frame_rate,codec_name -of compact out/khoi-dong-giong-mc.mp4
ffmpeg -v info -i out/khoi-dong-giong-mc.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
echo FINAL_OK
