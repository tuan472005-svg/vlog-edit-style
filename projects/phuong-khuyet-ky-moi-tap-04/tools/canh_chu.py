# Mốc thời gian từng chữ cho subtitle karaoke: Whisper (faster-whisper small) trên từng câu đã tạo,
# rồi gán lại vào đúng chữ của kịch bản (số chữ khớp → lấy mốc Whisper; lệch → chia theo độ dài chữ trong khoảng nói)
import json, sys, re
from faster_whisper import WhisperModel
D = sys.argv[1].rstrip('/') + '/'; L = json.load(open(D + 'loi.json'))
m = WhisperModel('small', device='cpu', compute_type='int8')
for x in L:
    segs, _ = m.transcribe(D + x['ten'] + '.wav', language='vi', word_timestamps=True, beam_size=5)
    ws = [w for s in segs for w in s.words]
    chu = x['chu'].split()
    x['asr'] = ' '.join(w.word.strip() for w in ws)
    if len(ws) == len(chu):
        x['w'] = [[c, round(w.start, 2)] for c, w in zip(chu, ws)]
    else:
        a = ws[0].start if ws else 0.05; b = ws[-1].end if ws else x['dai'] - 0.05
        tong = sum(len(c) + 2 for c in chu); t = a; x['w'] = []
        for c in chu: x['w'].append([c, round(t, 2)]); t += (b - a) * (len(c) + 2) / tong
    print(f"{x['ten']:6s} {'=' if len(ws) == len(chu) else '≈'} {x['chu']}\n       ASR: {x['asr']}", flush=True)
json.dump(L, open(D + 'loi.json', 'w'), ensure_ascii=False, indent=1)
