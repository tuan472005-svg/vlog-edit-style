# Giọng đọc cho video: VieNeu-TTS v3 Turbo (Apache-2.0, 23 giọng có sẵn, chạy CPU qua ONNX)
#   python3 tts.py <kichban.json> <thư mục ra> [S7_0,S9_0]   (tham số 3: chỉ làm lại vài câu)
# Mỗi câu tạo K bản (VieNeu mỗi lần đọc một kiểu), chấm bằng Whisper small so với kịch bản, giữ bản rõ nhất.
# Ra: <id>_<n>.wav (48 kHz mono, đã xử lý, -17 LUFS) + loi.json (độ dài, điểm rõ, mốc từng chữ cho karaoke).
import json, sys, os, re, subprocess, difflib, numpy as np, soundfile as sf, pyloudnorm as pyln
from vieneu import Vieneu
from faster_whisper import WhisperModel

K = int(os.environ.get('SO_BAN', '4'))
kb = json.load(open(sys.argv[1])); OUT = sys.argv[2].rstrip('/') + '/'; os.makedirs(OUT, exist_ok=True)
CHI = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
cu = {x['ten']: x for x in json.load(open(OUT + 'loi.json'))} if os.path.exists(OUT + 'loi.json') else {}
tts = Vieneu(); meter = pyln.Meter(48000); asr = WhisperModel('small', device='cpu', compute_type='int8')
# chuỗi giọng sạch, không ồm (SKILL): cắt dưới 95 Hz, giảm 250 Hz, sáng 3,5 kHz, nén nhẹ
CHUOI = 'highpass=f=95:poles=2,equalizer=f=250:t=q:w=1.0:g=-3,equalizer=f=3500:t=q:w=1.0:g=2.5,equalizer=f=9000:t=h:w=0.7:g=1.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=160:makeup=2dB'
chuan = lambda s: re.sub(r'[^\w\s]', ' ', s.lower()).split()

def tao(ten, g, chu, k):
    tho, xong = f'{OUT}{ten}_t{k}_tho.wav', f'{OUT}{ten}_t{k}.wav'
    a = tts.infer(chu, voice=g['voice'], temperature=0.8); tts.save(a, tho)
    af = (f"rubberband=pitch={2 ** (g['pitch'] / 12):.4f}:formant=preserved," if g.get('pitch') else '') + CHUOI
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tho, '-af', af, '-ar', '48000', '-ac', '1', xong], check=True)
    x, _ = sf.read(xong); x = pyln.normalize.loudness(x, meter.integrated_loudness(x), -17.0)
    m = np.where(np.abs(x) > 0.01)[0]; x = x[max(0, m[0] - 2880): m[-1] + 2880]   # cắt lặng, giữ 60 ms
    sf.write(xong, np.clip(x, -0.98, 0.98), 48000); os.remove(tho)
    segs, _ = asr.transcribe(xong, language='vi', word_timestamps=True, beam_size=5)
    ws = [w for s in segs for w in s.words]
    diem = difflib.SequenceMatcher(None, ' '.join(chuan(chu)), ' '.join(chuan(' '.join(w.word for w in ws)))).ratio()
    return xong, ws, diem

ra = []
for c in kb['canh']:
    for n, (ai, chu) in enumerate(c['loi']):
        ten = f"{c['id']}_{n}"; g = kb['giong'][ai]
        if CHI is not None and ten not in CHI and ten in cu and os.path.exists(OUT + ten + '.wav'):
            ra.append(cu[ten]); continue
        ban = [tao(ten, g, chu, k) for k in range(K)]
        xong, ws, diem = max(ban, key=lambda b: b[2])
        os.replace(xong, OUT + ten + '.wav')
        for b in ban:
            if os.path.exists(b[0]): os.remove(b[0])
        tu = chu.split()
        if len(ws) == len(tu):
            w = [[t, round(x.start, 2)] for t, x in zip(tu, ws)]
        else:   # số chữ lệch: chia khoảng nói theo độ dài chữ
            a0 = ws[0].start if ws else 0.05; b0 = ws[-1].end if ws else sf.info(OUT + ten + '.wav').duration - 0.05
            tong = sum(len(t) + 2 for t in tu); t0 = a0; w = []
            for t in tu: w.append([t, round(t0, 2)]); t0 += (b0 - a0) * (len(t) + 2) / tong
        x = {'ten': ten, 'canh': c['id'], 'ai': ai, 'chu': chu, 'dai': round(sf.info(OUT + ten + '.wav').duration, 3),
             'diem': round(diem, 3), 'cac_diem': [round(b[2], 2) for b in ban], 'asr': ' '.join(x.word.strip() for x in ws), 'w': w}
        ra.append(x)
        print(f"{ten:6s} {ai:9s} {x['dai']:5.2f}s rõ {diem:.2f} {x['cac_diem']} | {x['asr']}", flush=True)
json.dump(ra, open(OUT + 'loi.json', 'w'), ensure_ascii=False, indent=1)
