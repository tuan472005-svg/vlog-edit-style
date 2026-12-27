#!/bin/bash
# Lọc làm đẹp cho toàn bộ shot của bản 2 rồi render lại
set -e
cd /home/user/editor
ls public/p5/hq/p*.mp4 | grep -v tmp | xargs -P 3 -I{} sh -c 'python3 project5/tools/beauty.py video {} public/p5/bt/$(basename {}) --slim 0.07 --smooth 0.55 2>/dev/null | grep -E "frames|no face"'
ls public/p5/bt | wc -l
./project4/tools/final_p6.sh
