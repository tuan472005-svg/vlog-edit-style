"""Sửa bối đầu BẢN ĐEN CÁNH RỘNG và LĨNH CÂN (lụa trắng quàng cổ) bằng cách phác hình rồi cho máy vẽ lại có mặt nạ.

    python3 phac_sua.py vao.png ra.png ban:<kieu> | lua  [seed] [strength]

Dùng khi máy (RealVisXL) không tự vẽ đúng từ chữ: ta phác khối đúng dáng lên ảnh, img2img chỉ trong vùng mặt nạ
(không chạm vào mặt), rồi ghép lại qua mặt nạ mờ.
- ban:<kieu>: bản đen bè ngang trên đỉnh đầu, rộng ~2,3 lần mặt, hai đầu hơi vểnh. Kiểu đồ cài theo cấp:
  tunu = 2 hoa nhỏ nhạt; phuctan = hoa hồng + điểm thúy xanh + tua vàng một bên; hau = điểm thúy xanh dày, ngọc.
- lua: dải lụa trắng quấn cổ, đuôi buông thẳng trước ngực tới eo.
"""
import base64
import json
import sys
import urllib.request

import cv2
import numpy as np

import mat

DO_CAI = {  # (mô tả, [(dx, dy, bán kính, màu BGR)...] theo đơn vị bề rộng mặt, có tua không)
    'tunu': ('decorated with only two small pale pink silk flowers', [(-0.55, 0.0, 0.11, (200, 190, 245)), (0.6, 0.02, 0.09, (240, 240, 245))], False),
    'phuctan': ('decorated with pink silk flowers, kingfisher-blue hairpins and a golden tassel hanging on one side',
                [(-0.7, 0.0, 0.13, (190, 160, 245)), (0.0, -0.04, 0.16, (190, 130, 40)), (0.7, 0.0, 0.12, (60, 170, 215)),
                 (0.35, 0.03, 0.08, (215, 200, 250))], True),
    'hau': ('densely decorated with kingfisher-blue feather hairpins, gold filigree flowers and pearls',
            [(-0.85, 0.02, 0.12, (190, 130, 40)), (-0.4, -0.04, 0.15, (200, 140, 50)), (0.05, -0.06, 0.18, (190, 125, 35)),
             (0.5, -0.04, 0.15, (60, 170, 215)), (0.9, 0.02, 0.12, (190, 130, 40))], True),
}
P_BAN = ('photo, (Manchu black satin liangbatou headdress:1.4), (a wide flat black board sitting horizontally on top of the head:1.4), '
         '{cai}, Qing dynasty palace costume drama still, photorealistic, sharp focus, real satin texture')
N_BAN = '(tiara, crown, high topknot, tall bun, twin round buns, hat, veil:1.5), korean hairstyle, cartoon, painting, blurry, lowres, deformed'
P_LUA = ('photo, (a long white silk neck scarf wrapped around the neck, its long end hanging straight down the front of the robe:1.5), '
         'soft white silk with gentle folds, Qing dynasty palace costume drama still, photorealistic, sharp focus')
N_LUA = '(necklace, tie, ribbon, bow, red:1.3), cartoon, painting, blurry, lowres, deformed'


def _mat(im):
    f = mat.mat_lon(im)
    if f is None:
        raise SystemExit('khong thay mat')
    return f.bbox


def phac_ban(im, kieu):
    x1, y1, x2, y2 = _mat(im)
    w, h = x2 - x1, y2 - y1
    cx = (x1 + x2) / 2
    dinh = y1 - 0.38 * h            # đỉnh đầu
    a = im.copy()
    den = (22, 20, 24)
    # chân tóc nối đầu với bản
    cv2.ellipse(a, (int(cx), int(dinh + 0.08 * h)), (int(0.42 * w), int(0.16 * h)), 0, 180, 360, den, -1)
    # bản: đa giác bè ngang, đáy hơi cong, hai đầu vểnh lên
    rw = 1.15 * w
    day, nap = dinh + 0.06 * h, dinh - 0.30 * h
    pts = []
    for t in np.linspace(-1, 1, 25):  # mép dưới
        pts.append((cx + t * rw, day - 0.10 * h * t * t))
    for t in np.linspace(1, -1, 25):  # mép trên
        pts.append((cx + t * rw * 1.04, nap - 0.06 * h * t * t))
    cv2.fillPoly(a, [np.array(pts, np.int32)], den)
    # bóng sa tanh: một dải sáng mờ chạy ngang
    bong = np.zeros(im.shape[:2], np.uint8)
    cv2.ellipse(bong, (int(cx), int(nap + 0.1 * h)), (int(0.9 * rw), int(0.04 * h)), 0, 0, 360, 255, -1)
    bong = cv2.GaussianBlur(bong, (0, 0), 6).astype(np.float32)[..., None] / 255 * 0.25
    a[:] = np.clip(a + bong * 120, 0, 255).astype(np.uint8)
    mo_ta, cai, tua = DO_CAI[kieu]
    for dx, dy, r, mau in cai:
        cv2.circle(a, (int(cx + dx * w), int((day + nap) / 2 + dy * h)), int(r * w), mau, -1)
    if tua:
        for k in range(4):
            xx = int(cx + (0.95 + 0.03 * k) * w)
            cv2.line(a, (xx, int(day)), (xx, int(day + 0.8 * h)), (60, 170, 215), 2)
    m = np.zeros(im.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    m = cv2.dilate(m, np.ones((int(0.12 * w),) * 2, np.uint8))
    cv2.ellipse(m, (int(cx), int(y1 - 0.02 * h)), (int(0.75 * w), int(0.45 * h)), 0, 180, 360, 255, -1)
    if tua:
        cv2.rectangle(m, (int(cx + 0.85 * w), int(day)), (int(cx + 1.15 * w), int(day + 0.9 * h)), 255, -1)
    m[int(y1 + 0.02 * h):, int(x1 - 0.05 * w):int(x2 + 0.05 * w)] = 0  # không chạm mặt
    return a, m, P_BAN.format(cai=mo_ta), N_BAN


def phac_lua(im):
    x1, y1, x2, y2 = _mat(im)
    w, h = x2 - x1, y2 - y1
    cx = (x1 + x2) / 2
    a = im.copy()
    trang = (238, 240, 242)
    co = y2 + 0.30 * h                # ngang cổ
    cv2.ellipse(a, (int(cx), int(co)), (int(0.45 * w), int(0.14 * h)), 0, 0, 360, trang, -1)
    x0 = cx - 0.05 * w                # đuôi lụa buông thẳng, lệch trái một chút
    pts = np.array([(x0 - 0.2 * w, co), (x0 + 0.2 * w, co), (x0 + 0.24 * w, co + 2.6 * h), (x0 - 0.16 * w, co + 2.6 * h)], np.int32)
    cv2.fillPoly(a, [pts], trang)
    for k in (-0.08, 0.06):           # nếp gấp
        cv2.line(a, (int(x0 + k * w), int(co + 0.2 * h)), (int(x0 + k * w + 0.03 * w), int(co + 2.5 * h)), (205, 208, 212), 2)
    m = np.zeros(im.shape[:2], np.uint8)
    cv2.ellipse(m, (int(cx), int(co)), (int(0.6 * w), int(0.22 * h)), 0, 0, 360, 255, -1)
    cv2.fillPoly(m, [pts], 255)
    m = cv2.dilate(m, np.ones((int(0.1 * w),) * 2, np.uint8))
    m[:int(y2 + 0.08 * h), :] = 0     # không chạm cằm
    return a, m, P_LUA, N_LUA


def chay(vao, ra, viec, seed=6161, strength=0.62):
    im = cv2.imread(vao)
    a, m, p, n = phac_lua(im) if viec == 'lua' else phac_ban(im, viec.split(':')[1])
    h, w = im.shape[:2]
    b64 = lambda x: base64.b64encode(cv2.imencode('.png', x)[1].tobytes()).decode()
    body = dict(prompt=p, negative_prompt=n, init_images=[b64(a)], mask=b64(cv2.GaussianBlur(m, (0, 0), 5)),
                denoising_strength=strength, width=w, height=h, steps=8, cfg_scale=2.4, seed=seed,
                sampler_name='dpm++2m', scheduler='karras', batch_size=1)
    r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8368/sdapi/v1/img2img', json.dumps(body).encode(),
                                                      {'Content-Type': 'application/json'}), timeout=3600)
    moi = cv2.imdecode(np.frombuffer(base64.b64decode(json.load(r)['images'][0]), np.uint8), cv2.IMREAD_COLOR)
    if moi.shape[:2] != (h, w):
        moi = cv2.resize(moi, (w, h), interpolation=cv2.INTER_LANCZOS4)
    al = cv2.GaussianBlur(m, (0, 0), 7).astype(np.float32)[..., None] / 255
    cv2.imwrite(ra, (moi * al + im * (1 - al)).astype(np.uint8))
    cv2.imwrite(ra.rsplit('.', 1)[0] + '_phac.jpg', a)


if __name__ == '__main__':
    mat.nap()
    chay(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 6161,
         float(sys.argv[5]) if len(sys.argv) > 5 else 0.62)
