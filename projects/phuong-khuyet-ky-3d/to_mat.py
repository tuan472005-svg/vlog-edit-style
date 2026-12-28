"""Bước 1b: tờ mặt gốc cho nhân vật đã chọn mặt (mat_goc/chon/<ma>.png).

    python3 to_mat.py van,ht,vqp

Mỗi người 9 ô: chính diện (là mặt đã chọn), nghiêng 3/4, nghiêng hẳn, và 6 biểu cảm: vui, buồn, khóc, giận, sợ, mỉa mai.

Cách làm (đã thử 28/12, xem ghi chú cuối file):
1. Vẽ ô bằng LỆNH NGẮN: góc/biểu cảm đặt đầu lệnh + tuổi, dân tộc, tóc, son phấn, màu áo, râu của nhân vật.
   Lệnh mô tả mặt dài (như lúc vẽ ứng viên) làm loãng chữ góc quay và cảm xúc, ra toàn mặt nhìn thẳng vô cảm.
2. Ghép mặt đã chọn vào (inswapper).
   - Góc nghiêng: ghép hẳn + GFPGAN.
   - Biểu cảm: inswapper làm phẳng nét mặt, nên trộn lại ảnh thô trong vùng mặt. Chọn tỉ lệ trộn ảnh thô
     lớn nhất mà độ giống (ArcFace) với mặt đã chọn vẫn từ 0,62 trở lên (từ khoảng 0,5 là cùng một người).
Ra: mat_goc/to/<ma>/<ô>.png, do_giong.json, to.jpg (lưới 3×3)
"""
import json
import os
import re
import sys
import time

import cv2
import numpy as np

import mat
from gen import gen
from mat_ung_vien import AO, AO_NU, DAN, DAN_TOC, RAU_SACH, TRANG, TRANG_GIA, TRANG_RIENG, lenh

CHON = json.load(open('mat_goc/chon/da_chon.json'))
O9 = ['chinh', '34', 'nghieng', 'vui', 'buon', 'khoc', 'gian', 'so', 'miamai']
GOC = {
    '34': '(three-quarter view:1.5), head turned 45 degrees, looking to the side, head and shoulders, ',
    'nghieng': '(side view:1.5), (profile:1.6), facing left, looking to the left, head and shoulders, ',
}
BIEU = {
    'vui': '(smiling happily:1.5), laughing, joyful, bright eyes, close-up of the face, ',
    'buon': '(sad:1.6), sorrowful, downcast eyes, lips pressed together, close-up of the face, ',
    'khoc': '(crying:1.6), (tears:1.5), sobbing, wet cheeks, red puffy eyes, open mouth, close-up of the face, ',
    'gian': '(angry:1.6), shouting, furious, frowning, furrowed brow, open mouth, close-up of the face, ',
    'so': '(scared:1.6), terrified, wide eyes, gasping, open mouth, close-up of the face, ',
    'miamai': '(smirk:1.6), sarcastic mocking half smile, one eyebrow raised, contemptuous look, close-up of the face, ',
}
NEG_GOC = ', (front view, looking at viewer, facing viewer:1.5)'
NEG_BIEU = ', (neutral expression, calm, expressionless:1.5)'
RAU = re.compile(r'beard|moustache|mustache|goatee|stubble|clean shaven')
NGUONG = 0.62


def nen(ma):
    """Phần cố định của lệnh ngắn: ai, tóc, son phấn, áo, râu (lấy từ mô tả mặt đã chọn)."""
    _, ten, tuoi, gioi, khi, nets = next(d for d in DAN if d[0] == ma)
    net = nets[CHON[ma] - 1]
    dt = DAN_TOC.get(ma, 'Chinese')
    if gioi == 'nu':
        ai = f'{tuoi} year old {dt} ' + ('girl' if tuoi < 20 else 'woman')
        toc = 'grey-streaked hair in a simple low bun' if tuoi >= 45 else 'black hair in a simple low bun'
        trang = TRANG_RIENG.get(ma, TRANG_GIA if tuoi >= 45 else TRANG)
        s = f'photo of a {ai}, {toc}, {trang}, {AO_NU.get(ma, "plain white silk")} Qing dynasty robe'
    else:
        ai = f'{tuoi} year old {dt} ' + ('palace eunuch' if ma in RAU_SACH else 'man')
        rau = ', '.join(x.strip() for x in net.split(',') if RAU.search(x)) or 'clean shaven'
        if ma in RAU_SACH:
            rau = 'completely clean-shaven beardless face'
        s = f'photo of a {ai}, {rau}, top of the head cropped out of the frame, plain {AO.get(ma, "white silk")} Qing dynasty robe'
    if tuoi >= 45:
        s += ', wrinkles, aged skin'
    return s + ', Chinese historical costume drama still, cinematic light, plain grey background, photorealistic, real skin texture'


def mat_na(im, f):
    m = np.zeros(im.shape[:2], np.float32)
    x1, y1, x2, y2 = f.bbox
    cv2.ellipse(m, (int((x1 + x2) / 2), int((y1 + y2) / 2)), (int((x2 - x1) * 0.5), int((y2 - y1) * 0.6)), 0, 0, 360, 1, -1)
    return cv2.GaussianBlur(m, (0, 0), 12)[..., None]


def giong(im, e0):
    f = mat.mat_lon(im)
    if f is None:
        h, w = im.shape[:2]
        f = mat.mat_lon(cv2.copyMakeBorder(im, h // 2, h // 2, w // 2, w // 2, cv2.BORDER_REPLICATE))
    return None if f is None else round(float(f.normed_embedding @ e0), 2)


def ghep_bieu(src, e0, tho, ra):
    """Ghép mặt nhưng giữ biểu cảm: trộn ảnh thô nhiều nhất có thể mà vẫn giữ độ giống >= NGUONG."""
    raw = cv2.imread(tho)
    dst = mat.mat_lon(raw)
    if dst is None:
        cv2.imwrite(ra, raw)
        return None, 0
    sw = mat._swap.get(raw, dst, src, paste_back=True)
    m = mat_na(raw, dst)
    for a in (0.6, 0.5, 0.4, 0.3, 0.2, 0.0):
        b = (sw * (1 - a * m) + raw * (a * m)).astype(np.uint8)
        g = giong(b, e0)
        if g is not None and g >= NGUONG:
            break
    cv2.imwrite(ra, b)
    return g, a


def lam(ma):
    d = f'mat_goc/to/{ma}'
    os.makedirs(d, exist_ok=True)
    goc = f'mat_goc/chon/{ma}.png'
    _, neg, seed, _ = lenh(ma, CHON[ma])
    src = mat.mat_lon(cv2.imread(goc))
    e0 = src.normed_embedding
    s0 = nen(ma)
    kq = {}
    for i, o in enumerate(O9):
        ra, tho = f'{d}/{o}.png', f'{d}/{o}_tho.png'
        tron = None
        if o == 'chinh':
            if not os.path.exists(ra):
                cv2.imwrite(ra, cv2.imread(goc))
        elif not os.path.exists(ra):
            t = time.time()
            dau, n2 = (GOC[o], NEG_GOC) if o in GOC else (BIEU[o], NEG_BIEU + ('' if o in ('vui', 'miamai') else ', smile'))
            if not os.path.exists(tho):
                gen(dau + s0, neg + n2, 576, 720, seed + 700 + i * 31, tho, steps=8, cfg=2.5)
            if o in GOC:
                mat.ghep(goc, tho, ra)
            else:
                _, tron = ghep_bieu(src, e0, tho, ra)
            print('to', ma, o, round(time.time() - t), 'tron_tho', tron, flush=True)
        kq[o] = giong(cv2.imread(ra), e0)
        print('giong', ma, o, kq[o], flush=True)
    json.dump(kq, open(f'{d}/do_giong.json', 'w'), indent=1)
    hang = [np.hstack([cv2.resize(cv2.imread(f'{d}/{o}.png'), (384, 480)) for o in O9[i:i + 3]]) for i in (0, 3, 6)]
    cv2.imwrite(f'{d}/to.jpg', np.vstack(hang), [cv2.IMWRITE_JPEG_QUALITY, 90])


if __name__ == '__main__':
    mat.nap()
    for ma in sys.argv[1].split(','):
        assert ma in CHON, ma
        lam(ma)
        print('XONG_TO', ma, flush=True)
    print('HET_TO', flush=True)

# Ghi chú thử nghiệm 28/12 (Vân):
# - Lệnh dài + img2img 0,6 từ mặt đã chọn: cả 9 ô nhìn thẳng, vô cảm (độ giống 0,92 vì không đổi gì).
# - Lệnh dài, góc/biểu cảm đặt đầu, cfg 2,8: chỉ quay nhẹ, khóc/giận rất nhạt, ảnh bắt đầu cháy màu.
# - Lệnh ngắn, cfg 2,5, 8 bước: nghiêng hẳn thật, khóc có nước mắt, giận nhíu mày, sợ mở to mắt.
# - inswapper thuần: giữ góc nghiêng (0,76) nhưng xóa biểu cảm; trộn 50% ảnh thô: còn biểu cảm, độ giống 0,68–0,71.
