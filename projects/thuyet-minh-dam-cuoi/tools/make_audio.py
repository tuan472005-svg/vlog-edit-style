"""Đọc lines.json bằng Piper, ghép thành audio.mp3 và ghi mốc thời gian vào timing.json.
Dùng: python make_audio.py <thư mục model> <thư mục tạm> <thư mục xuất> [lines.json]
Trường "gap" trong lines.json: khoảng nghỉ (giây) sau câu đó, mặc định 0.2."""
import json, subprocess, sys, wave, pathlib
from concurrent.futures import ThreadPoolExecutor
M, TMP, OUT = map(pathlib.Path, sys.argv[1:4])
src = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else pathlib.Path(__file__).parent / "lines.json"
L = json.load(open(src, encoding="utf8"))
VOICE = {"vi": "vi_VN-vais1000-medium", "en": "en_US-ryan-high"}
TMP.mkdir(exist_ok=True, parents=True)
def speak(a):
    i, x = a; w, n = TMP / f"{i}.wav", TMP / f"{i}n.wav"
    base = 1.0 if x["l"] == "vi" else 1.05
    subprocess.run([sys.executable, "-m", "piper", "-m", str(M / (VOICE[x["l"]] + ".onnx")), "--length-scale", str(x.get("slow", base)),
                    "--sentence-silence", "0.28", "-f", str(w)], input=x.get("say", x["t"]).encode(), check=True)
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-i", str(w), "-af", "loudnorm=I=-17:TP=-2", "-ar", "24000", "-ac", "1", str(n)], check=True)
    d = wave.open(str(n)); return n, d.getnframes() / d.getframerate()
with ThreadPoolExecutor(3) as ex: made = list(ex.map(speak, enumerate(L)))
t = 0.3; parts = []; prev = None
for x, (n, d) in zip(L, made):
    if prev and prev != x["s"]: t += 0.45
    prev = x["s"]; x["a"], x["b"] = round(t, 2), round(t + d, 2); parts.append((n, t)); t += d + x.get("gap", 0.2)
f = "".join(f"[{i}]adelay={int(a*1000)}[a{i}];" for i, (_, a) in enumerate(parts)) + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0,apad=pad_dur=0.6"
subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error"] + sum([["-i", str(p)] for p, _ in parts], []) + ["-filter_complex", f, "-b:a", "56k", str(OUT / "audio.mp3")], check=True)
json.dump(L, open(OUT / "timing.json", "w", encoding="utf8"), ensure_ascii=False)
s = {k: sum(x["b"] - x["a"] for x in L if x["l"] == k) for k in VOICE}
print("tổng", round(t, 1), s, "EN%", round(100 * s["en"] / sum(s.values())))
for x in L: print(x["s"], x["l"], x["a"], x["b"])
