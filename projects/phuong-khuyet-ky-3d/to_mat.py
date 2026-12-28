"""Bước 1b: tờ mặt gốc cho nhân vật đã chọn mặt (mat_goc/chon/<ma>.png).

    python3 to_mat.py van,ht,vqp

Mỗi người 9 ô:
- 3 góc: chính diện (chính là mặt đã chọn), nghiêng 3/4, nghiêng hẳn.
  Hai góc nghiêng vẽ mới bằng đúng lệnh của mặt đã chọn và cùng hạt giống, rồi ghép lại mặt đã chọn (inswapper + GFPGAN).
- 6 biểu cảm: vui, buồn, khóc, giận, sợ, mỉa mai. Vẽ lại từ chính ảnh đã chọn (img2img, giữ tóc, áo, ánh sáng)
  rồi ghép lại mặt đã chọn để khỏi trôi mặt.
Mỗi ô in độ giống (ArcFace) so với mặt đã chọn: từ khoảng 0,5 trở lên là cùng một người.
Ra: mat_goc/to/<ma>/<o>.png và mat_goc/to/<ma>/do_giong.json
"""
import base64
import json
import os
import sys
import time
import urllib.request

import cv2
import numpy as np

import mat
from gen import gen
from mat_ung_vien import DAN, lenh

CHON = json.load(open('mat_goc/chon/da_chon.json'))
GOC = {
    '34': '(three-quarter view portrait, head turned 45 degrees to the side:1.4), eyes looking slightly away from the camera',
    'nghieng': '(side profile portrait, head turned 90 degrees to the side, facing left:1.5), looking ahead',
}
BIEU = {
    'vui': '(warm genuine smile, happy bright eyes, raised cheeks:1.4)',
    'buon': '(sad sorrowful expression, downcast eyes, inner eyebrows raised, lips pressed together:1.4)',
    'khoc': '(crying, tears streaming down the cheeks, red teary eyes, trembling lips:1.5)',
    'gian': '(furious angry expression, furrowed brows, glaring eyes, clenched jaw:1.5)',
    'so': '(frightened terrified expression, wide open eyes, raised eyebrows, mouth slightly open:1.5)',
    'miamai': '(sarcastic mocking smirk, one corner of the mouth raised, contemptuous narrowed eyes:1.5)',
}
NEG_BIEU = {'vui': 'frown, sad', 'buon': 'smile, laughing', 'khoc': 'smile, laughing, dry eyes', 'gian': 'smile, calm',
            'so': 'smile, calm, relaxed', 'miamai': 'wide smile, laughing, sad'}


def i2i(p, n, anh, seed, ra, strength, cfg):
    h, w = anh.shape[:2]
    body = dict(prompt=p, negative_prompt=n, init_images=[base64.b64encode(cv2.imencode('.png', anh)[1].tobytes()).decode()],
                denoising_strength=strength, width=w, height=h, steps=8, cfg_scale=cfg, seed=seed,
                sampler_name='dpm++2m', scheduler='karras', batch_size=1)
    r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8368/sdapi/v1/img2img', json.dumps(body).encode(),
                                                      {'Content-Type': 'application/json'}), timeout=3600)
    open(ra, 'wb').write(base64.b64decode(json.load(r)['images'][0]))


def nhung(img):
    fc = mat.mat_lon(img)
    if fc is None:
        h, w = img.shape[:2]
        fc = mat.mat_lon(cv2.copyMakeBorder(img, h // 2, h // 2, w // 2, w // 2, cv2.BORDER_REPLICATE))
    return None if fc is None else fc.normed_embedding


def lam(ma):
    j = CHON[ma]
    goc = f'mat_goc/chon/{ma}.png'
    d = f'mat_goc/to/{ma}'
    os.makedirs(d, exist_ok=True)
    p, neg, seed, cfg = lenh(ma, j)
    e0 = nhung(cv2.imread(goc))
    giong = {}
    viec = [('chinh', None, None)] + [(k, 'goc', v) for k, v in GOC.items()] + [(k, 'bieu', v) for k, v in BIEU.items()]
    for o, loai, them in viec:
        ra, tho = f'{d}/{o}.png', f'{d}/{o}_tho.png'
        if o == 'chinh':
            if not os.path.exists(ra):
                cv2.imwrite(ra, cv2.imread(goc))
        elif not os.path.exists(ra):
            t = time.time()
            if loai == 'goc':
                gen(p.replace('looking at the camera', them), neg + ', (looking at the camera, front view:1.3)',
                    576, 720, seed, tho, steps=6, cfg=cfg)
            else:
                pb = p.replace('looking at the camera', f'{them}, looking at the camera')
                i2i(pb, neg + ', ' + NEG_BIEU[o], cv2.imread(goc), seed + 11, tho, 0.6, max(cfg, 2.4))
            mat.ghep(goc, tho, ra)
            print('to', ma, o, round(time.time() - t), flush=True)
        e = nhung(cv2.imread(ra))
        giong[o] = None if e is None or e0 is None else round(float(e @ e0), 2)
        print('giong', ma, o, giong[o], flush=True)
    json.dump(giong, open(f'{d}/do_giong.json', 'w'), indent=1)
    o9 = ['chinh', '34', 'nghieng', 'vui', 'buon', 'khoc', 'gian', 'so', 'miamai']
    hang = [np.hstack([cv2.resize(cv2.imread(f'{d}/{o}.png'), (384, 480)) for o in o9[i:i + 3]]) for i in (0, 3, 6)]
    cv2.imwrite(f'{d}/to.jpg', np.vstack(hang), [cv2.IMWRITE_JPEG_QUALITY, 90])


if __name__ == '__main__':
    mat.nap()
    for ma in sys.argv[1].split(','):
        assert ma in {x[0] for x in DAN}, ma
        lam(ma)
        print('XONG_TO', ma, flush=True)
    print('HET_TO', flush=True)
