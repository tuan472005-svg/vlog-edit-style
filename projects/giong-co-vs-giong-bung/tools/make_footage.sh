#!/bin/bash
# Tạo lại hình 1920x1080 (lọc nhiễu + làm nét) và giọng nói đã xử lý từ 2 video gốc.
# Đặt video gốc ở src/r1.mp4 (giới thiệu series) và src/r2.mp4 (giọng bụng) trong thư mục project dựng.
set -e
mkdir -p public/p3
for c in "A r1 0 6.9" "B r1 19.6 21.9" "C r2 4.4 40.5"; do set -- $c
  ffmpeg -v error -y -ss $3 -to $4 -i src/$2.mp4 -an \
    -vf "hqdn3d=2:2:3:3,scale=1920:1080:flags=lanczos,unsharp=5:5:0.8:3:3:0.0,eq=contrast=1.05:saturation=1.12:gamma=1.02" \
    -c:v libx264 -crf 14 -preset medium -pix_fmt yuv420p public/p3/$1.mp4
done
# voice_raw.wav do tools/build_edl.py tạo ra (ghép đúng các đoạn theo edl)
ffmpeg -v error -y -i public/p2/voice_raw.wav -af "highpass=f=90,afftdn=nf=-25:nr=12,equalizer=f=280:t=q:w=1.2:g=-2.5,equalizer=f=3200:t=q:w=1.0:g=3.5,equalizer=f=9000:t=h:w=0.7:g=1.5,acompressor=threshold=-24dB:ratio=3:attack=8:release=160:makeup=3dB,volume=9.5dB,volume=-3dB:enable='between(t,19.95,26.9)',alimiter=limit=0.89:level=false" public/p3/voice.wav
