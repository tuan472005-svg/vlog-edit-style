"""Giữ một khuôn mặt cho mỗi nhân vật: ghép mặt gốc (hư cấu, do máy tạo) vào ảnh trang phục.

    python3 mat.py <mat_goc.png> <anh_vao.png> <anh_ra.png>

inswapper_128 (insightface) để thay mặt, rồi GFPGAN 1.4 làm nét lại vùng mặt.
"""
import os
import sys

import cv2
import numpy as np
import onnxruntime as ort
import insightface
from insightface.app import FaceAnalysis

M = os.environ.get('MODELS', '/tmp/claude-0/s/510861199362/scratchpad/models')
_app = _swap = _gfp = _cx = None
NHAN_CX = ['Anger', 'Disgust', 'Fear', 'Happiness', 'Neutral', 'Sadness', 'Surprise']
MAU = np.array([[192.98138, 239.94708], [318.90277, 240.1936], [256.63416, 314.01935],
                [201.26117, 371.41043], [313.08905, 371.15118]], np.float32)


def nap():
    global _app, _swap, _gfp
    if _app is None:
        _app = FaceAnalysis(name='buffalo_l', providers=['CPUExecutionProvider'],
                            allowed_modules=['detection', 'recognition'])
        _app.prepare(ctx_id=-1, det_size=(640, 640))
        _swap = insightface.model_zoo.get_model(f'{M}/inswapper_128.onnx',
                                                providers=['CPUExecutionProvider'])
        _gfp = ort.InferenceSession(f'{M}/gfpgan_1.4.onnx', providers=['CPUExecutionProvider'])


def mat_lon(img):
    fs = _app.get(img)
    return max(fs, key=lambda f: (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1])) if fs else None


def cam_xuc(img):
    """Xác suất 7 cảm xúc của mặt lớn nhất (ViT nhận diện cảm xúc, bản ONNX của onnx-community trên Hugging Face)."""
    global _cx
    if _cx is None:
        _cx = ort.InferenceSession(f'{M}/vit_emo_int8.onnx', providers=['CPUExecutionProvider'])
    f = mat_lon(img)
    if f is None:
        v = img.shape[0] // 2
        img = cv2.copyMakeBorder(img, v, v, v, v, cv2.BORDER_REPLICATE)
        f = mat_lon(img)
    if f is None:
        return None
    x1, y1, x2, y2 = [int(t) for t in f.bbox]
    w, h = x2 - x1, y2 - y1
    x1, y1, x2, y2 = max(0, x1 - w // 8), max(0, y1 - h // 8), x2 + w // 8, y2 + h // 8
    mt = cv2.cvtColor(cv2.resize(img[y1:y2, x1:x2], (224, 224), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)
    x = ((mt / 255.0 - 0.5) / 0.5).transpose(2, 0, 1)[None].astype(np.float32)
    lg = _cx.run(None, {_cx.get_inputs()[0].name: x})[0][0]
    p = np.exp(lg - lg.max())
    return dict(zip(NHAN_CX, (p / p.sum()).tolist()))


def lam_net(img, kps, tron=0.85):
    A, _ = cv2.estimateAffinePartial2D(kps.astype(np.float32), MAU, method=cv2.LMEDS)
    crop = cv2.warpAffine(img, A, (512, 512), borderMode=cv2.BORDER_REFLECT)
    x = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
    x = ((x - 0.5) / 0.5).transpose(2, 0, 1)[None]
    y = _gfp.run(None, {'input': x})[0][0].transpose(1, 2, 0)
    y = cv2.cvtColor(((np.clip(y, -1, 1) + 1) / 2 * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    y = cv2.addWeighted(y, tron, crop, 1 - tron, 0)
    Ai = cv2.invertAffineTransform(A)
    h, w = img.shape[:2]
    back = cv2.warpAffine(y, Ai, (w, h))
    mask = np.zeros((512, 512), np.float32)
    cv2.ellipse(mask, (256, 290), (190, 230), 0, 0, 360, 1, -1)
    mask = cv2.GaussianBlur(mask, (0, 0), 25)
    mk = cv2.warpAffine(mask, Ai, (w, h))[..., None]
    return (back * mk + img * (1 - mk)).astype(np.uint8)


def ghep(goc, vao, ra):
    nap()
    g = cv2.imread(goc)
    src = mat_lon(g)
    if src is None:  # ảnh chân dung cận quá: thêm viền cho máy dò thấy mặt
        src = mat_lon(cv2.copyMakeBorder(cv2.resize(g, (400, 400)), 120, 120, 120, 120, cv2.BORDER_REPLICATE))
    img = cv2.imread(vao)
    dst = mat_lon(img)
    if src is None or dst is None:
        cv2.imwrite(ra, img)
        return False
    out = _swap.get(img, dst, src, paste_back=True)
    f2 = mat_lon(out) or dst
    out = lam_net(out, f2.kps)
    cv2.imwrite(ra, out)
    return True


if __name__ == '__main__':
    print('ok' if ghep(*sys.argv[1:4]) else 'khong thay mat')
