"""Vẽ tóc lưỡng bả đầu (kiểu Mãn, như phim Chân Hoàn) lên ảnh trang phục: phác hình rồi cho máy vẽ lại.

    python3 toc_man.py vao.png ra.png [hoa|phuong|gian] [seed] [strength]

Máy vẽ (RealVisXL) không biết chữ "liangbatou": ra búi cao, vương miện nhỏ hoặc búi kiểu Hàn.
Nên ta tự phác khối tóc đúng dáng (búi dẹt, bè ngang trên đỉnh đầu, hai đầu trâm dẹt lộ hai bên, hoa cài một bên)
lên ảnh, rồi img2img có mặt nạ (chỉ vùng trên trán) để máy biến bản phác thành tóc, hoa, trâm thật.
Kiểu cài: gian = 2 bông hoa nhỏ nhạt (tú nữ, cung nữ); hoa = mẫu đơn to + trâm vàng; phuong = trâm phượng, ngọc, tua.
"""
import base64
import json
import sys
import urllib.request

import cv2
import numpy as np

import mat

KIEU = {
    'gian': ('decorated with a few small pale pink and white silk flowers along it', [(225, 225, 245), (215, 200, 240), (235, 235, 240)], False),
    'hoa': ('decorated with large red silk peonies and gold hairpins', [(40, 40, 200), (50, 50, 215), (30, 30, 170)], False),
    'phuong': ('decorated with gold phoenix hairpins, pearls, dark red silk flowers and a long pearl tassel hanging on one side',
               [(40, 40, 150), (60, 170, 215)], True),
}
P = ('photo, (Manchu liangbatou hairstyle:1.4), (black hair styled into a wide flat horizontal double bun lying across the top of the head:1.4), '
     'a long flat golden hairpin through it with both ends showing, {cai}, Qing dynasty palace costume drama still, photorealistic, '
     'sharp focus, real hair texture')
N = ('(tiara, crown, headband, high topknot, tall bun, hat, veil:1.5), (tall black headboard, large black fan-shaped headdress:1.4), '
     'korean hairstyle, cartoon, painting, blurry, lowres, deformed')


def phac(im, kieu):
    """Phác khối tóc + đồ cài; trả (ảnh đã phác, mặt nạ 0–255)."""
    f = mat.mat_lon(im)
    if f is None:
        raise SystemExit('khong thay mat')
    x1, y1, x2, y2 = f.bbox
    w, h = x2 - x1, y2 - y1
    cx = (x1 + x2) / 2
    _, mau, tua = KIEU[kieu]
    a = im.copy()
    toc = (24, 22, 24)
    # đỉnh đầu ước chừng y1 - 0.38h; hai cánh búi dẹt nằm ngay trên đỉnh, không lơ lửng như mũ
    dinh = y1 - 0.38 * h
    cy = dinh + 0.05 * h
    cv2.ellipse(a, (int(cx), int(cy + 0.05 * h)), (int(0.3 * w), int(0.12 * h)), 0, 180, 360, toc, -1)  # chân búi
    # hai cánh dẹt, đầu vuông bo tròn, vẽ thành từng sợi ngang (khối tròn đặc thì máy biến thành hai búi tròn)
    rw, rh = 0.85 * w, 0.09 * h
    canh = np.zeros(im.shape[:2], np.uint8)
    cv2.rectangle(canh, (int(cx - rw), int(cy - rh)), (int(cx + rw), int(cy + rh)), 255, -1)
    canh = cv2.GaussianBlur(canh, (0, 0), 2)
    soi = np.full(im.shape, toc, np.uint8)
    rng = np.random.default_rng(7)
    for yy in range(int(cy - rh), int(cy + rh) + 1, 2):
        sang = int(30 + 40 * (1 - abs(yy - (cy - 0.3 * rh)) / (2 * rh)) + rng.integers(0, 12))
        cv2.line(soi, (int(cx - rw), yy), (int(cx + rw), yy), (sang, sang - 2, sang), 1)
    k = (canh.astype(np.float32) / 255)[..., None]
    a[:] = (soi * k + a * (1 - k)).astype(np.uint8)
    for s_ in (-1, 1):  # hai đầu trâm dẹt
        cv2.rectangle(a, (int(cx + s_ * 0.84 * w), int(cy - 0.02 * h)), (int(cx + s_ * 0.96 * w), int(cy + 0.02 * h)), (60, 170, 215), -1)
    for i, (dx, dy) in enumerate(((0.55, -0.06), (-0.5, -0.04), (0.05, -0.08))):  # hoa cài lệch một bên
        if i >= len(mau):
            break
        cv2.circle(a, (int(cx + dx * w), int(cy + dy * h)), int(0.1 * w), mau[i], -1)
    if tua:
        for k in range(5):
            xx = int(cx + (0.85 + k * 0.03) * w)
            cv2.line(a, (xx, int(cy)), (xx, int(cy + 0.9 * h)), (200, 215, 225), 2)
    m = np.zeros(im.shape[:2], np.uint8)
    cv2.ellipse(m, (int(cx), int(cy)), (int(1.15 * w), int(0.28 * h)), 0, 0, 360, 255, -1)
    cv2.ellipse(m, (int(cx), int(y1 - 0.02 * h)), (int(0.85 * w), int(0.5 * h)), 0, 180, 360, 255, -1)
    if tua:
        cv2.rectangle(m, (int(cx + 0.75 * w), int(cy)), (int(cx + 1.15 * w), int(cy + 1.0 * h)), 255, -1)
    m[int(y1 + 0.02 * h):, :] = 0  # không chạm vào mặt
    return a, m


def chay(vao, ra, kieu='gian', seed=5151, strength=0.6):
    im = cv2.imread(vao)
    a, m = phac(im, kieu)
    h, w = im.shape[:2]
    b64 = lambda x: base64.b64encode(cv2.imencode('.png', x)[1].tobytes()).decode()
    body = dict(prompt=P.format(cai=KIEU[kieu][0]), negative_prompt=N, init_images=[b64(a)],
                mask=b64(cv2.GaussianBlur(m, (0, 0), 6)), denoising_strength=strength, width=w, height=h, steps=8,
                cfg_scale=2.4, seed=seed, sampler_name='dpm++2m', scheduler='karras', batch_size=1)
    r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8368/sdapi/v1/img2img', json.dumps(body).encode(),
                                                      {'Content-Type': 'application/json'}), timeout=3600)
    moi = cv2.imdecode(np.frombuffer(base64.b64decode(json.load(r)['images'][0]), np.uint8), cv2.IMREAD_COLOR)
    if moi.shape[:2] != (h, w):
        moi = cv2.resize(moi, (w, h), interpolation=cv2.INTER_LANCZOS4)
    al = cv2.GaussianBlur(m, (0, 0), 8).astype(np.float32)[..., None] / 255
    cv2.imwrite(ra, (moi * al + im * (1 - al)).astype(np.uint8))
    cv2.imwrite(ra.replace('.png', '_phac.jpg'), a)


if __name__ == '__main__':
    mat.nap()
    chay(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'gian',
         int(sys.argv[4]) if len(sys.argv) > 4 else 5151, float(sys.argv[5]) if len(sys.argv) > 5 else 0.6)
