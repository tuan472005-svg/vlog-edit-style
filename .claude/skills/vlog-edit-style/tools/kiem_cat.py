#!/usr/bin/env python3
"""Kiểm vết cắt lời và lỗ nhạc nền. Cần ffmpeg + numpy.

kiem_cat.py cat <clip_goc> 3.14-5.90 6.42-17.65 ...   mốc cắt có cụt tiếng không (đầu nên dư >= 0.08 s, cuối >= 0.15 s)
kiem_cat.py nhac <video_xong>                          chỗ nào im bặt (không có cả lời lẫn nhạc) quá 0.25 s
Chỉ đo được CỤT TIẾNG. Cụt Ý (câu chưa nói hết) phải đọc bản bóc băng của từng đoạn.
"""
import subprocess, sys
import numpy as np

SR, HOP = 16000, 160  # 10 ms


def level(path):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    n = (len(x) - 2 * HOP) // HOP
    return np.array([20 * np.log10(np.sqrt(np.mean(x[i * HOP:i * HOP + 2 * HOP] ** 2)) + 1e-9) for i in range(n)])


def edge(speech, i, step, limit=100):
    """Số khung im lặng tính từ mốc i đi vào trong đoạn."""
    k = 0
    while k < limit and 0 <= i < len(speech) and not speech[i]:
        i += step
        k += 1
    return k / 100


def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ("cat", "nhac") or (sys.argv[1] == "cat" and len(sys.argv) < 4):
        sys.exit(__doc__)
    r = level(sys.argv[2])
    if sys.argv[1] == "nhac":
        quiet, start, found = np.append(r < -50, False), None, False
        for i, q in enumerate(quiet):
            if q and start is None:
                start = i
            if not q and start is not None:
                if i - start >= 25:
                    found = True
                    print(f"IM BẶT {start / 100:.2f}-{i / 100:.2f} ({(i - start) / 100:.2f} s)")
                start = None
        print("Có chỗ thiếu nhạc nền" if found else "Không có chỗ im bặt")
        return
    for span in sys.argv[3:]:
        a, b = map(float, span.split("-"))
        seg = r[int(a * 100):int(b * 100)]
        speech = r > np.percentile(seg, 88) - 19
        head, tail = edge(speech, int(a * 100), 1), edge(speech, int(b * 100) - 1, -1)
        bad = [w for w, c in (("CỤT ĐẦU", head < .08), ("CỤT CUỐI", tail < .15)) if c]
        print(f"{span}: dư đầu {head:.2f} s, dư cuối {tail:.2f} s  {' + '.join(bad) or 'ổn'}")


main()
