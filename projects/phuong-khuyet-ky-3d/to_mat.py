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
import shutil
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
    'nghieng': '(side view:1.6), (profile:1.8), facing left, looking to the left, head and shoulders, ',
}
BIEU = {
    'vui': '(smiling happily:1.5), laughing, joyful, bright eyes, close-up of the face, ',
    'buon': '(sad:1.8), (teary eyes:1.3), (downturned mouth:1.3), sorrowful, frowning, close-up of the face, ',
    'khoc': '(crying:1.8), (tears streaming down the cheeks:1.6), sobbing, wet cheeks, red puffy eyes, open mouth, close-up of the face, ',
    'gian': '(angry:1.6), shouting, furious, frowning, furrowed brow, open mouth, close-up of the face, ',
    'so': '(terrified:1.7), (scared:1.6), wide eyes, gasping, open mouth, close-up of the face, ',
    'miamai': '(smirk:1.6), sarcastic mocking half smile, one eyebrow raised, contemptuous look, close-up of the face, ',
}
NEG_GOC = ', (front view, looking at viewer, facing viewer:1.5)'
NEG_BIEU = ', (neutral expression, calm, expressionless:1.5)'
RAU = re.compile(r'beard|moustache|mustache|goatee|stubble|clean shaven')
NGUONG = 0.62
# Ô biểu cảm: vẽ tối đa SO_BAN ảnh thô, chấm bằng máy nhận diện cảm xúc, lấy bản rõ nhất (đạt DU thì dừng sớm).
# Lý do: cùng một lệnh, có hạt giống ra mặt vô cảm (Vương phi "khóc" ra mặt khinh, Hoàng thượng "sợ" ra mặt bình thản).
DICH = {'vui': ('Happiness',), 'buon': ('Sadness',), 'khoc': ('Sadness',), 'gian': ('Anger',), 'so': ('Fear', 'Surprise'),
        'miamai': None}
SO_BAN = int(os.environ.get('SO_BAN', 4))
K0 = int(os.environ.get('K0', 0))  # vẽ lại ô đã hỏng: K0=2 để không lặp hạt giống cũ
DU = 0.5


def diem_cx(im, o):
    p = mat.cam_xuc(im)
    if p is None:
        return 0.0
    if DICH[o] is None:  # mỉa mai: máy không có lớp "khinh", lấy "có biểu cảm, không buồn, không sợ"
        return round(1 - p['Neutral'] - p['Sadness'] - p['Fear'], 2)
    return round(sum(p[k] for k in DICH[o]), 2)


def nen(ma):
    """Phần cố định của lệnh ngắn: ai, tóc, son phấn, áo, râu (lấy từ mô tả mặt đã chọn)."""
    _, ten, tuoi, gioi, khi, nets = next(d for d in DAN if d[0] == ma)
    net = nets[CHON[ma] - 1]
    dt = DAN_TOC.get(ma, 'Chinese')
    if gioi == 'nu':
        ai = f'{tuoi} year old {dt} ' + ('girl' if tuoi < 20 else 'woman')
        toc = 'grey-streaked hair in a simple low bun' if tuoi >= 45 else 'black hair in a simple low bun'
        trang = TRANG_RIENG.get(ma, TRANG_GIA if tuoi >= 45 else TRANG).split(',')[0]  # một ý, khỏi lấn chữ cảm xúc
        s = f'photo of a {ai}, {toc}, {trang}, {AO_NU.get(ma, "plain white silk")} Manchu Qing dynasty robe with a round collar and side fastening'
    else:
        ai = f'{tuoi} year old {dt} ' + ('palace eunuch' if ma in RAU_SACH else 'man')
        dep = ', '.join(x.strip() for x in khi.split(',') if re.search(r'handsome|skin', x))  # giữ "đẹp trai, da trắng mịn"
        rau = ', '.join(x.strip() for x in net.split(',') if RAU.search(x)) or 'clean shaven'
        if ma in RAU_SACH:
            rau = 'completely clean-shaven beardless face'
        if 'clean' in rau:
            rau = f'({rau}:1.4)'
        # nam: bỏ chữ "Qing/cổ trang" (máy kéo theo mũ trắng, chỏm tóc, cổ chéo kiểu Hàn); tóc, áo thật làm ở bước trang phục
        s = (f'photo of a {ai}, {dep + ", " if dep else ""}{rau}, short neat black hair combed back, '
             f'(close-up of the face, top of the head cropped out of the frame:1.3), '
             f'plain dark navy silk robe with a high round collar')
    if tuoi >= 45:
        s += ', wrinkles, aged skin'
    return s + (', Chinese historical costume drama still' if gioi == 'nu' else ', cinematic portrait') + \
        ', cinematic light, plain grey background, photorealistic, real skin texture'


def dem(im):
    """Dò mặt; ảnh chụp quá cận thì thêm viền rồi dò lại. Trả (ảnh đã thêm viền, mặt, bề rộng viền)."""
    f = mat.mat_lon(im)
    if f is not None:
        return im, f, 0
    v = im.shape[0] // 2
    to = cv2.copyMakeBorder(im, v, v, v, v, cv2.BORDER_REPLICATE)
    return to, mat.mat_lon(to), v


def cat(im, v, h, w):
    return im[v:v + h, v:v + w] if v else im


def mat_na(im, f):
    m = np.zeros(im.shape[:2], np.float32)
    x1, y1, x2, y2 = f.bbox
    cv2.ellipse(m, (int((x1 + x2) / 2), int((y1 + y2) / 2)), (int((x2 - x1) * 0.5), int((y2 - y1) * 0.6)), 0, 0, 360, 1, -1)
    return cv2.GaussianBlur(m, (0, 0), 12)[..., None]


def giong(im, e0):
    f = dem(im)[1]
    return None if f is None else round(float(f.normed_embedding @ e0), 2)


def ghep_goc(src, tho, ra):
    """Góc nghiêng: ghép hẳn mặt + GFPGAN."""
    raw = cv2.imread(tho)
    h, w = raw.shape[:2]
    to, dst, v = dem(raw)
    if dst is None:
        cv2.imwrite(ra, raw)
        return
    out = mat._swap.get(to, dst, src, paste_back=True)
    f2 = mat.mat_lon(out) or dst
    cv2.imwrite(ra, cat(mat.lam_net(out, f2.kps), v, h, w))


def ghep_bieu(src, e0, tho, ra):
    """Ghép mặt nhưng giữ biểu cảm: trộn ảnh thô nhiều nhất có thể mà vẫn giữ độ giống >= NGUONG."""
    raw0 = cv2.imread(tho)
    h, w = raw0.shape[:2]
    raw, dst, v = dem(raw0)
    if dst is None:
        cv2.imwrite(ra, raw0)
        return None, 0
    sw = mat._swap.get(raw, dst, src, paste_back=True)
    m = mat_na(raw, dst)
    for a in (0.6, 0.5, 0.4, 0.3, 0.2, 0.0):
        b = cat((sw * (1 - a * m) + raw * (a * m)).astype(np.uint8), v, h, w)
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
    _, _, tuoi, gioi, _, nets = next(x for x in DAN if x[0] == ma)
    if tuoi < 35 and ma != 'ma':  # tuổi trẻ: không để ô biểu cảm già đi, nổi nốt ruồi, tàn nhang
        neg += ', (old, wrinkles, aged skin, moles, freckles, blemishes:1.3)'
    # tờ mặt chỉ duyệt khuôn mặt; chặn kiểu áo/tóc Hàn, Nhật (người dùng: "đang giống Hàn Quốc")
    neg += (', (hanbok, korean dress, jeogori, korean hairstyle, kimono, japanese, cross collar, v-neck wrap collar:1.5), '
            '(red ribbon, tassel, hair ornaments, hairpin, earrings:1.4)')
    if gioi == 'nam':
        neg += (', (white cap, black cap, skullcap, hat, headband, hair bun, ponytail, topknot, hair tie, undercut:1.6), '
                '(white robe, cross collar, v-neck:1.4)')
        if 'clean' in nen(ma):
            neg += ', (stubble, beard, moustache, goatee:1.5)'
    src = dem(cv2.imread(goc))[1]
    e0 = src.normed_embedding
    s0 = nen(ma)
    kq, cx = {}, {}
    for i, o in enumerate(O9):
        ra, tho = f'{d}/{o}.png', f'{d}/{o}_tho.png'
        tron = None
        if o == 'chinh':
            if not os.path.exists(ra):
                cv2.imwrite(ra, cv2.imread(goc))
        elif not os.path.exists(ra):
            t = time.time()
            dau, n2 = (GOC[o], NEG_GOC) if o in GOC else (BIEU[o], NEG_BIEU + ('' if o in ('vui', 'miamai') else ', smile'))
            if o in GOC:
                if not os.path.exists(tho):
                    gen(dau + s0, neg + n2, 576, 720, seed + 700 + i * 31, tho, steps=8, cfg=2.5)
            else:
                tot = (-1.0, None)
                for k in range(K0, K0 + SO_BAN):
                    if os.path.exists(tho):
                        break
                    ub = f'{d}/{o}_ub{k}.png'
                    if not os.path.exists(ub):
                        gen(dau + s0, neg + n2, 576, 720, seed + 700 + i * 31 + k * 977, ub, steps=8, cfg=2.5)
                    im = cv2.imread(ub)
                    f = dem(im)[1]
                    dd = -1.0 if f is None or f.bbox[2] - f.bbox[0] < 0.3 * 576 else diem_cx(im, o)  # mặt quá nhỏ: loại
                    print('ung', ma, o, k, dd, flush=True)
                    if dd > tot[0]:
                        tot = (dd, ub)
                    if dd >= DU:
                        break
                if not os.path.exists(tho):
                    shutil.copy(tot[1], tho)
            if o in GOC:
                ghep_goc(src, tho, ra)
            else:
                _, tron = ghep_bieu(src, e0, tho, ra)
            print('to', ma, o, round(time.time() - t), 'tron_tho', tron, flush=True)
        kq[o] = giong(cv2.imread(ra), e0)
        if o in DICH:
            cx[o] = diem_cx(cv2.imread(ra), o)
        print('giong', ma, o, kq[o], 'cam_xuc', cx.get(o), flush=True)
    json.dump(kq, open(f'{d}/do_giong.json', 'w'), indent=1)
    json.dump(cx, open(f'{d}/cam_xuc.json', 'w'), indent=1)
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
