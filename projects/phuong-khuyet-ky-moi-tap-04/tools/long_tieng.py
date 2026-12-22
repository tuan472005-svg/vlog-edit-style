# Giọng kiểu lồng tiếng phim cung đấu (VieNeu-TTS v3 Turbo, giọng có sẵn — không nhái giọng người thật)
#   BO=bac|nam SO_BAN=4 python3 long_tieng.py <kichban.json> <thư mục ra> [S7_0,S9_0]
#   Thử một câu với nhiều giọng:  python3 long_tieng.py <kichban.json> <ra> --thu S4_1 "Ngọc Linh,Mỹ Duyên:1.5"
# Máy chỉ đọc kiểu tự nhiên, nên "chất lồng tiếng" được tạo bằng:
#   1. nhịp: đọc chậm lại (tempo), chèn khoảng ngắt đúng dấu câu (vị trí chữ lấy từ Whisper; 'gian' = độ dài ngắt)
#   2. cảm xúc từng câu (kichban.json > cam_xuc): quát (lên giọng, gắt), khóc (run giọng), thì thầm, mỉa, thái giám xướng
#   3. chọn bản: trong K bản đọc, bỏ bản đọc sai chữ (Whisper), giữ bản có cao độ lên xuống nhiều nhất (giàu biểu cảm)
#   4. âm sắc: lọc chống ồm + vang điện nhẹ
# Ra: <id>.wav (48 kHz mono) + loi.json (độ dài, điểm rõ, độ biểu cảm, mốc từng chữ cho karaoke).
import json, sys, os, re, subprocess, difflib, numpy as np, soundfile as sf, pyloudnorm as pyln, librosa, scipy.signal as sg
from vieneu import Vieneu
from faster_whisper import WhisperModel

SR = 48000
K = int(os.environ.get('SO_BAN', '4'))
kb = json.load(open(sys.argv[1])); OUT = sys.argv[2].rstrip('/') + '/'; os.makedirs(OUT, exist_ok=True)
BO = kb['bo_giong'][os.environ.get('BO', 'bac')]
CX = kb['cam_xuc']
tts = Vieneu(); meter = pyln.Meter(SR); asr = WhisperModel(os.environ.get('ASR', 'medium'), device='cpu', compute_type='int8')   # medium nghe giọng Nam đúng hơn hẳn small
# Giọng v2 (Tập 2, góp ý "Tập 1 giọng quá yếu… giọng cần làm rõ hơn"): bớt ồm hơn, sáng chữ hơn, nén chặt hơn cho giọng đứng trước nhạc
CHUOI = ('highpass=f=105:poles=2,equalizer=f=250:t=q:w=1.0:g=-4,equalizer=f=3200:t=q:w=1.0:g=3.5,'
         'equalizer=f=9000:t=h:w=0.7:g=2,acompressor=threshold=-24dB:ratio=3:attack=6:release=140:makeup=3dB')
# cao trào (cảm xúc có 'hot'): gắt + nén mạnh + bão hòa nhẹ cho tiếng có "lực", không phải chỉ to
HOT = ',equalizer=f=1800:t=q:w=1.0:g=2,acompressor=threshold=-20dB:ratio=4.5:attack=2:release=90:makeup=3dB,asoftclip=type=tanh:threshold=0.8'
GAT = ',equalizer=f=2500:t=q:w=1.2:g=2.5,acompressor=threshold=-18dB:ratio=3.5:attack=4:release=120:makeup=2dB'
RUN = ',vibrato=f=6.2:d=0.09,tremolo=f=5.2:d=0.22'
HOI = ',highpass=f=150:poles=2,equalizer=f=7500:t=h:w=0.7:g=3'
sach = lambda s: ' '.join(t.lstrip('*') for t in s.split())
import unicodedata
def chuan(s):   # bỏ dấu thanh + dấu câu: chấm rõ chữ không phạt giọng Nam (Whisper hay nghe sai thanh điệu)
    s = unicodedata.normalize('NFD', s.lower().replace('đ', 'd'))
    return re.sub(r'[^a-z0-9\s]', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).split()

# vang điện: đáp ứng xung tổng hợp (RT60 ~0,8 s, trễ đầu 18 ms, tắt dần, cắt cao 6 kHz) — cố định để mọi câu cùng một "phòng"
_rng = np.random.default_rng(3); _n = int(0.9 * SR)
IR = _rng.standard_normal(_n) * np.exp(-np.arange(_n) / SR * 6.9 / 0.8)
IR = sg.lfilter(*sg.butter(2, 6000 / (SR / 2)), IR); IR = np.concatenate([np.zeros(int(0.018 * SR)), IR]); IR /= np.sqrt(np.sum(IR ** 2))

NGAT = {',': 0.16, ';': 0.2, ':': 0.24, '.': 0.3, '!': 0.28, '?': 0.3, '…': 0.42}   # khoảng ngắt kiểu lồng tiếng (giây)

def ngat(x, tu, ws, he):
    """chèn khoảng lặng đúng chỗ dấu câu (vị trí chữ lấy từ Whisper); trả về âm thanh mới + mốc bắt đầu từng chữ đã dời"""
    bd = [w.start for w in ws]
    # ghép chữ kịch bản với chữ Whisper nghe được (khớp mờ, vì Whisper có thể tách/gộp chữ)
    A = [re.sub(r'[^\w]', '', t.lower()) for t in tu]; Bw = [re.sub(r'[^\w]', '', w.word.lower()) for w in ws]
    ghep = {}
    for blk in difflib.SequenceMatcher(None, A, Bw, autojunk=False).get_matching_blocks():
        for j in range(blk.size): ghep[blk.a + j] = blk.b + j
    if len(ws) == len(tu): ghep = {i: i for i in range(len(tu))}
    if he <= 1.0 or not ws: return x, bd, ghep
    k = (he - 1) / 0.5; f = 480; out, pos, them = [], 0, 0.0; doi = []     # doi: (giây gốc, giây thêm)
    for i, t in enumerate(tu[:-1]):
        dau = t.rstrip()[-1]
        if dau not in NGAT or i not in ghep or i + 1 not in ghep or ghep[i + 1] != ghep[i] + 1: continue
        w0, w1 = ws[ghep[i]], ws[ghep[i + 1]]
        add = NGAT[dau] * k - max(0.0, w1.start - w0.end)
        if add < 0.04: continue
        lo, hi = int((w0.end - 0.08) * SR), int((w1.start + 0.12) * SR)   # cắt ở chỗ nhỏ tiếng nhất giữa hai chữ (Whisper lệch được ~0,1 s)
        lo = max(lo, pos + f); hi = min(max(hi, lo + 2 * f), len(x) - f)
        if hi <= lo: continue
        e = [np.sum(x[j:j + f] ** 2) for j in range(lo, hi - f, f // 4)]
        c = lo + int(np.argmin(e)) * (f // 4) + f // 2
        seg = x[pos:c].copy(); fd = min(240, len(seg)); seg[-fd:] *= np.linspace(1, 0, fd)
        out += [seg, np.zeros(int(add * SR))]; pos = c; doi.append((c / SR, add))
        if pos < len(x): x = x.copy(); fi = min(240, len(x) - pos); x[pos:pos + fi] *= np.linspace(0, 1, fi)
    out.append(x[pos:])
    moi = [b + sum(d for g, d in doi if g <= b + 0.01) for b in bd]                  # dời mốc chữ theo các khoảng đã chèn
    return np.concatenate(out), moi, ghep

NHAN_DB = float(os.environ.get('NHAN_DB', '5'))
def nhan(x, ws, bd, ghep, chi):
    """nhấn chữ (đánh dấu * trong kịch bản): to hơn NHAN_DB dB, vào/ra mềm 15 ms"""
    g = np.ones(len(x)); r = int(0.015 * SR)
    for i in chi:
        if i not in ghep: continue
        j = ghep[i]; a = bd[j] - 0.03; b = (bd[j + 1] - 0.02) if j + 1 < len(bd) else bd[j] + (ws[j].end - ws[j].start) + 0.05
        ia, ib = max(0, int(a * SR)), min(len(x), int(b * SR))
        if ib - ia < 3 * r: continue
        k = 10 ** (NHAN_DB / 20); seg = np.full(ib - ia, k); seg[:r] = np.linspace(1, k, r); seg[-r:] = np.linspace(k, 1, r)
        g[ia:ib] = np.maximum(g[ia:ib], seg)
    return x * g

def bieu_cam(x):
    """độ lên xuống của cao độ (độ lệch chuẩn F0, đơn vị nửa cung) — càng lớn càng có diễn"""
    y = librosa.resample(x, orig_sr=SR, target_sr=16000)
    f0, vo, _ = librosa.pyin(y, fmin=70, fmax=600, sr=16000, frame_length=1024)
    f0 = f0[vo & ~np.isnan(f0)]
    return float(np.std(12 * np.log2(f0 / np.median(f0)))) if len(f0) > 10 else 0.0

def nghe(x, tmp):
    sf.write(tmp, np.clip(x, -0.98, 0.98), SR)
    segs, _ = asr.transcribe(tmp, language='vi', word_timestamps=True, beam_size=5, initial_prompt='Quý phi, bổn cung, nương nương, Hoàng hậu, tần thiếp, Triệu thị, Dao muội')
    return [w for s in segs for w in s.words]

def tao(ten, g, chu0, cam, k):
    c = dict(CX[cam])                       # chỉnh riêng theo vai (bo_giong): tempo nhân thêm, nhiệt, độ kéo chỗ ngắt cộng thêm
    c['tempo'] *= g.get('tempo', 1.0); c['gian'] += g.get('gian', 0.0)
    if 'nhiet' in g: c['nhiet'] = g['nhiet']
    tho, xong = f'{OUT}{ten}_t{k}_tho.wav', f'{OUT}{ten}_t{k}.wav'
    chi = [i for i, t in enumerate(chu0.split()) if t.startswith('*')]; chu = sach(chu0)
    a = tts.infer(chu, voice=g['voice'], temperature=c.get('nhiet', 0.9)); tts.save(a, tho)
    st = g.get('pitch', 0) + c.get('pitch', 0)
    rb = f"rubberband=tempo={c['tempo']:.3f}:pitch={2 ** (st / 12):.4f}:formant=preserved,"
    af = rb + CHUOI + (GAT if c.get('gat') else '') + (HOT if c.get('hot') else '') + (RUN if c.get('run') else '') + (HOI if c.get('hoi') else '')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tho, '-af', af, '-ar', str(SR), '-ac', '1', xong], check=True)
    x, _ = sf.read(xong); os.remove(tho)
    m = np.where(np.abs(x) > 0.01 * np.abs(x).max())[0]; x = x[max(0, m[0] - 2880): m[-1] + 2880]
    ws = nghe(x, xong)                                             # Whisper: chữ nào nói lúc nào (để ngắt đúng dấu câu)
    tu = chu.split(); x, bd, ghep = ngat(x, tu, ws, c['gian'])
    if chi: x = nhan(x, ws, bd, ghep, chi)
    uot = sg.fftconvolve(x, IR)[:len(x) + int(0.35 * SR)]; kho = np.concatenate([x, np.zeros(len(uot) - len(x))])
    x = kho * (1 - c['vang']) + uot * c['vang'] * 0.6
    x = pyln.normalize.loudness(x, meter.integrated_loudness(x), c['lufs'])
    m = np.where(np.abs(x) > 0.004)[0]; x = x[: m[-1] + 4800]
    sf.write(xong, np.clip(x, -0.98, 0.98), SR)
    ro = difflib.SequenceMatcher(None, ' '.join(chuan(chu)), ' '.join(chuan(' '.join(w.word for w in ws)))).ratio()
    return xong, (ws, bd), ro, bieu_cam(x)

def chon(ban):
    """bỏ bản đọc sai chữ rõ rệt (kém bản rõ nhất > NGUONG, mặc định 0,05), trong số còn lại lấy bản biểu cảm nhất"""
    tot = max(b[2] for b in ban)
    return max([b for b in ban if b[2] >= tot - float(os.environ.get('NGUONG', '0.05'))], key=lambda b: b[3])

def moc_chu(chu, wb, dai):
    ws, bd = wb; tu = chu.split()
    if len(ws) == len(tu): return [[t, round(b, 2)] for t, b in zip(tu, bd)]
    a0 = bd[0] if ws else 0.05; b0 = (ws[-1].end + bd[-1] - ws[-1].start) if ws else dai - 0.4
    tong = sum(len(t) + 2 for t in tu); t0 = a0; w = []
    for t in tu: w.append([t, round(t0, 2)]); t0 += (b0 - a0) * (len(t) + 2) / tong
    return w

LOI = {f"{c['id']}_{n}": (c['id'], l) for c in kb['canh'] for n, l in enumerate(c['loi'])}

if len(sys.argv) > 3 and sys.argv[3] == '--thu':                       # thử một câu với nhiều giọng
    ten = sys.argv[4]; canh, (ai, chu, cam) = LOI[ten]
    for gv in sys.argv[5].split(','):
        v, _, p = gv.partition(':'); g = {'voice': v, 'pitch': float(p or 0)}
        ban = [tao(ten, g, chu, cam, k) for k in range(K)]; b = chon(ban)
        ra = f"{OUT}thu_{ten}_{v.replace(' ', '_')}{('_' + p) if p else ''}.wav"; os.replace(b[0], ra)
        for x in ban:
            if os.path.exists(x[0]): os.remove(x[0])
        print(f"{v:12s} {p or '0':>4s} rõ {b[2]:.2f} diễn {b[3]:.2f} | {' '.join(w.word.strip() for w in b[1][0])}", flush=True)
    sys.exit()

CHI = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
cu = {x['ten']: x for x in json.load(open(OUT + 'loi.json'))} if os.path.exists(OUT + 'loi.json') else {}
ra = []
for ten, (canh, (ai, chu, cam)) in LOI.items():
    if CHI is not None and ten not in CHI and ten in cu and os.path.exists(OUT + ten + '.wav'):
        ra.append(cu[ten]); continue
    if CHI is not None and ten not in CHI and os.environ.get('CHI_DUNG'): continue   # CHI_DUNG=1: chỉ lồng đúng các câu trong danh sách
    ban = [tao(ten, BO[ai], chu, cam, k) for k in range(K)]
    xong, ws, ro, bc = chon(ban); nhan_chu = [i for i, t in enumerate(chu.split()) if t.startswith('*')]; chu = sach(chu)
    os.replace(xong, OUT + ten + '.wav')
    for b in ban:
        if os.path.exists(b[0]): os.remove(b[0])
    dai = round(sf.info(OUT + ten + '.wav').duration, 3)
    x2, _ = sf.read(OUT + ten + '.wav'); w2 = nghe(x2, OUT + ten + '_nghe.wav'); os.remove(OUT + ten + '_nghe.wav')
    if len(w2) == len(chu.split()): ws = (w2, [w.start for w in w2])   # mốc chữ nghe lại trên bản cuối (đã có khoảng ngắt) — chính xác hơn
    x = {'ten': ten, 'canh': canh, 'ai': ai, 'cam': cam, 'chu': chu, 'nhan': nhan_chu, 'dai': dai, 'diem': round(ro, 3), 'dien': round(bc, 2),
         'cac_diem': [[round(b[2], 2), round(b[3], 2)] for b in ban], 'asr': ' '.join(w.word.strip() for w in ws[0]), 'w': moc_chu(chu, ws, dai)}
    ra.append(x)
    print(f"{ten:6s} {ai:9s} {cam:5s} {dai:5.2f}s rõ {ro:.2f} diễn {bc:.2f} | {x['asr']}", flush=True)
json.dump(ra, open(OUT + 'loi.json', 'w'), ensure_ascii=False, indent=1)
