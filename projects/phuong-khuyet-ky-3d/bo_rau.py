"""Xóa râu cho vai thái giám: chỉ vẽ lại vùng miệng–cằm, giữ nguyên phần còn lại của khuôn mặt.

    python3 bo_rau.py <ảnh vào.png> <ảnh ra.png> [seed] [strength]

Tìm mũi và khóe miệng bằng insightface, tạo mặt nạ mềm từ dưới mũi tới dưới cằm,
gửi img2img có mặt nạ tới sd-server rồi dán lại bằng mặt nạ mờ để phần không sửa giữ nguyên từng điểm ảnh.
"""
import base64
import json
import sys
import urllib.request

import cv2
import numpy as np

import mat

P = ('close-up portrait photo of a fictional Chinese palace eunuch, (completely clean-shaven beardless face:1.5), '
     '(smooth hairless chin and upper lip:1.5), soft smooth skin around the mouth, natural lips, photorealistic, real skin texture')
N = ('(beard, goatee, moustache, chin beard, facial hair, stubble, five o clock shadow:1.8), cartoon, painting, blurry, deformed mouth, '
     'teeth, open mouth, makeup, lipstick')


def mat_na(im):
    fc = mat.mat_lon(im)
    if fc is None:
        raise SystemExit('khong thay mat')
    k = fc.kps  # mắt trái, mắt phải, mũi, khóe miệng trái, khóe miệng phải
    x1, y1, x2, y2 = fc.bbox
    mui, ml, mr = k[2], k[3], k[4]
    rong = mr[0] - ml[0]
    cy_mieng = (ml[1] + mr[1]) / 2
    tren = mui[1] + 0.25 * (cy_mieng - mui[1])
    duoi = y2 + 0.3 * (y2 - y1)  # râu dài rủ tới cổ áo
    cx = (ml[0] + mr[0]) / 2
    m = np.zeros(im.shape[:2], np.uint8)
    cv2.ellipse(m, (int(cx), int((tren + duoi) / 2)), (int(rong * 1.4), int((duoi - tren) / 2)), 0, 0, 360, 255, -1)
    return m


def chay(vao, ra, seed=4242, strength=0.9):
    im = cv2.imread(vao)
    m = mat_na(im)
    h, w = im.shape[:2]
    b64 = lambda a: base64.b64encode(cv2.imencode('.png', a)[1].tobytes()).decode()
    body = dict(prompt=P, negative_prompt=N, init_images=[b64(im)], mask=b64(cv2.GaussianBlur(m, (0, 0), 6)),
                denoising_strength=strength, width=w, height=h, steps=8, cfg_scale=2.4, seed=seed,
                sampler_name='dpm++2m', scheduler='karras', batch_size=1)
    r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8368/sdapi/v1/img2img', json.dumps(body).encode(),
                                                      {'Content-Type': 'application/json'}), timeout=3600)
    moi = cv2.imdecode(np.frombuffer(base64.b64decode(json.load(r)['images'][0]), np.uint8), cv2.IMREAD_COLOR)
    if moi.shape[:2] != (h, w):
        moi = cv2.resize(moi, (w, h), interpolation=cv2.INTER_LANCZOS4)
    a = cv2.GaussianBlur(m, (0, 0), 10).astype(np.float32)[..., None] / 255
    cv2.imwrite(ra, (moi * a + im * (1 - a)).astype(np.uint8))


if __name__ == '__main__':
    chay(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 4242,
         float(sys.argv[4]) if len(sys.argv) > 4 else 0.9)
