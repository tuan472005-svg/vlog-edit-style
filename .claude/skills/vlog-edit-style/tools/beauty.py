#!/usr/bin/env python3
"""Bộ lọc làm đẹp tự nhiên cho talking-head: mịn da (giữ lỗ chân lông) + thon mặt/cằm nhẹ.

Dùng MediaPipe Face Landmarker (478 điểm, model của Google) + OpenCV.
  Video:  beauty.py video <in.mp4> <out.mp4> [--slim 0.07] [--smooth 0.55] [--crf 12]
  Ảnh:    beauty.py image <in.png> <out.png> [--slim ..] [--smooth ..]
Video chạy 2 lượt: (1) dò mặt từng khung (chế độ VIDEO, có bám theo), làm mượt điểm theo thời gian
không trễ pha, hiệu ứng tắt/bật dần khi mất mặt hoặc quay nghiêng; (2) áp hiệu ứng, xuất x264 qua ffmpeg.
"""
import argparse, os, subprocess, sys
import cv2
import numpy as np
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

MODEL = next((p for p in [os.environ.get('BEAUTY_MODEL', ''), os.path.expanduser('~/.cache/mediapipe/face_landmarker.task'),
                           os.path.join(os.path.dirname(__file__), '..', 'models', 'face_landmarker.task')] if p and os.path.exists(p)),
             os.path.expanduser('~/.cache/mediapipe/face_landmarker.task'))
DET_W = 1280  # dò mặt trên ảnh thu nhỏ (nhanh, đủ chính xác)

OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152,
        148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
# điểm viền hàm/má và mức kéo vào trục giữa (0 = không kéo); hai bên đối xứng
JAW = {454: .20, 323: .50, 361: .82, 288: 1.0, 397: 1.0, 365: .90, 379: .70, 378: .48, 400: .28, 377: .12,
       234: .20, 93: .50, 132: .82, 58: 1.0, 172: 1.0, 136: .90, 150: .70, 149: .48, 176: .28, 148: .12}
PIN = [33, 133, 362, 263, 1, 4, 61, 291, 13, 14, 168, 6, 152]  # giữ nguyên mắt, mũi, miệng, cằm
EYE_L = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
EYE_R = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
BROW_L = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46]
BROW_R = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
CHEEK = [50, 280, 101, 330, 187, 411]


def make_detector(video):
    mode = vision.RunningMode.VIDEO if video else vision.RunningMode.IMAGE
    o = vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=MODEL), running_mode=mode, num_faces=1,
                                     min_face_detection_confidence=0.5, min_face_presence_confidence=0.5, min_tracking_confidence=0.5)
    return vision.FaceLandmarker.create_from_options(o)


def detect(det, img, ts=None):
    h, w = img.shape[:2]
    sm = cv2.resize(img, (DET_W, round(h * DET_W / w)), interpolation=cv2.INTER_AREA)
    mi = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(sm, cv2.COLOR_BGR2RGB))
    r = det.detect_for_video(mi, ts) if ts is not None else det.detect(mi)
    if not r.face_landmarks:
        return None
    return np.array([[p.x * w, p.y * h] for p in r.face_landmarks[0]], np.float32)


def frontal(lm):
    """1 = nhìn thẳng, → 0 khi quay nghiêng (so khoảng cách mũi tới hai má)."""
    dl = np.linalg.norm(lm[1] - lm[234]); dr = np.linalg.norm(lm[1] - lm[454])
    f = min(dl, dr) / max(dl, dr, 1e-3)
    return float(np.clip((f - 0.30) / 0.30, 0, 1))


def skin_mask(img, lm, x0, y0, x1, y1, fw):
    roi = img[y0:y1, x0:x1]
    h, w = roi.shape[:2]
    poly = (lm[OVAL] - [x0, y0]).astype(np.int32)
    m = np.zeros((h, w), np.float32)
    cv2.fillPoly(m, [poly], 1.0)
    feat = np.zeros((h, w), np.uint8)
    for g, grow in ((EYE_L, .045), (EYE_R, .045), (BROW_L, .03), (BROW_R, .03), (LIPS, .02)):
        hull = cv2.convexHull((lm[g] - [x0, y0]).astype(np.int32))
        cv2.fillPoly(feat, [hull], 255)
        k = max(3, int(fw * grow) | 1)
        cv2.dilate(feat, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)), dst=feat)
    m *= 1 - feat.astype(np.float32) / 255
    # xác suất là da: so màu Lab với mẫu lấy ở hai má (loại tóc mái, lông mày, bóng tối sâu)
    lab = cv2.cvtColor(roi, cv2.COLOR_BGR2LAB).astype(np.float32)
    rad = max(4, int(fw * .035))
    samp = []
    for i in CHEEK:
        cx, cy = (lm[i] - [x0, y0]).astype(int)
        p = lab[max(0, cy - rad):cy + rad, max(0, cx - rad):cx + rad].reshape(-1, 3)
        if len(p):
            samp.append(p)
    s = np.concatenate(samp)
    mu = s.mean(0); sd = np.maximum(s.std(0), [8, 4, 4])
    da = (lab[..., 1] - mu[1]) / (sd[1] * 2.2); db = (lab[..., 2] - mu[2]) / (sd[2] * 2.2)
    pl = np.clip((lab[..., 0] - (mu[0] - 3.2 * sd[0])) / (1.2 * sd[0]), 0, 1)
    prob = np.exp(-0.5 * (da * da + db * db)) * pl
    m *= prob
    blur = max(3, int(fw * .03) | 1)
    return cv2.GaussianBlur(m, (0, 0), blur / 3)


def smooth_skin(img, lm, amount, fw, box):
    x0, y0, x1, y1 = box
    roi = img[y0:y1, x0:x1]
    m = skin_mask(img, lm, x0, y0, x1, y1, fw) * amount
    h, w = roi.shape[:2]
    small = cv2.resize(roi, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    sig_s = max(3, fw * 0.012)
    sm = cv2.bilateralFilter(small, d=0, sigmaColor=16, sigmaSpace=sig_s)
    sm = cv2.bilateralFilter(sm, d=0, sigmaColor=10, sigmaSpace=sig_s * 0.6)
    sm = cv2.resize(sm, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    f = roi.astype(np.float32)
    fine = f - cv2.GaussianBlur(f, (0, 0), 1.3)  # giữ vân da/lỗ chân lông để không bị "da nhựa"
    out = sm + 0.65 * fine
    mm = m[..., None]
    res = f * (1 - mm) + out * mm
    img[y0:y1, x0:x1] = np.clip(res, 0, 255).astype(np.uint8)


def slim_face(img, lm, amount, fw, box):
    x0, y0, x1, y1 = box
    a, b = lm[10], lm[152]
    u = (b - a) / max(np.linalg.norm(b - a), 1e-3)
    src = []; disp = []
    for i, k in JAW.items():
        p = lm[i]
        c = a + np.dot(p - a, u) * u  # điểm trên trục giữa mặt cùng "độ cao"
        src.append(p); disp.append((c - p) * k * amount)
    for i in PIN:
        src.append(lm[i]); disp.append(np.zeros(2, np.float32))
    src = np.array(src, np.float32); disp = np.array(disp, np.float32)
    sig = fw * 0.12
    st = 8
    gw, gh = (x1 - x0) // st + 2, (y1 - y0) // st + 2
    gx, gy = np.meshgrid(np.arange(gw) * st + x0, np.arange(gh) * st + y0)
    d2 = (gx[..., None] - src[:, 0]) ** 2 + (gy[..., None] - src[:, 1]) ** 2
    wgt = np.exp(-d2 / (2 * sig * sig))
    W = wgt.sum(-1)
    dx = (wgt * disp[:, 0]).sum(-1) / (W + 1e-6) * (1 - np.exp(-W))
    dy = (wgt * disp[:, 1]).sum(-1) / (W + 1e-6) * (1 - np.exp(-W))
    w, h = x1 - x0, y1 - y0
    dx = cv2.resize(dx.astype(np.float32), (gw * st, gh * st), interpolation=cv2.INTER_CUBIC)[:h, :w]
    dy = cv2.resize(dy.astype(np.float32), (gw * st, gh * st), interpolation=cv2.INTER_CUBIC)[:h, :w]
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32) + x0, np.arange(h, dtype=np.float32) + y0)
    out = cv2.remap(img, X - dx, Y - dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    img[y0:y1, x0:x1] = out


def apply(img, lm, slim, smooth, weight):
    if lm is None or weight <= 0.01:
        return img
    H, W = img.shape[:2]
    fw = float(np.linalg.norm(lm[454] - lm[234]))
    pad = int(fw * 0.45)
    xs, ys = lm[OVAL, 0], lm[OVAL, 1]
    box = (max(0, int(xs.min()) - pad), max(0, int(ys.min()) - pad), min(W, int(xs.max()) + pad), min(H, int(ys.max()) + pad))
    if box[2] - box[0] < 32 or box[3] - box[1] < 32:
        return img
    out = img.copy()
    if smooth > 0:
        smooth_skin(out, lm, smooth * weight, fw, box)
    if slim > 0:
        slim_face(out, lm, slim * weight * frontal(lm), fw, box)
    return out


def run_image(a):
    img = cv2.imread(a.inp)
    det = make_detector(False)
    lm = detect(det, img)
    cv2.imwrite(a.out, apply(img, lm, a.slim, a.smooth, 1.0))
    print('face' if lm is not None else 'no face')


def gsmooth(arr, valid, sigma):
    """Làm mượt theo thời gian, bỏ qua khung mất mặt (nội suy theo trọng số)."""
    n = len(arr)
    r = int(3 * sigma) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    out = arr.copy()
    for t in range(n):
        lo, hi = max(0, t - r), min(n, t + r + 1)
        ww = k[lo - t + r:hi - t + r] * valid[lo:hi]
        if ww.sum() > 1e-6:
            out[t] = np.tensordot(ww, arr[lo:hi], 1) / ww.sum()
    return out


def run_video(a):
    cap = cv2.VideoCapture(a.inp)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    det = make_detector(True)
    lms, frames_n = [], 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        lms.append(detect(det, fr, int(frames_n * 1000 / fps)))
        frames_n += 1
    cap.release()
    n = frames_n
    valid = np.array([l is not None for l in lms], np.float32)
    first = next((l for l in lms if l is not None), None)
    if first is None:
        print('no face in clip, copy'); subprocess.run(['cp', a.inp, a.out]); return
    arr = np.stack([l if l is not None else first for l in lms])
    arr = gsmooth(arr, valid, 1.0)
    # trọng số hiệu ứng: tắt/bật dần ~5 khung quanh đoạn mất mặt
    wv = valid.copy()
    for t in range(n):
        lo, hi = max(0, t - 4), min(n, t + 5)
        wv[t] = valid[lo:hi].min()
    wv = np.convolve(np.pad(wv, 3, mode='edge'), np.ones(7) / 7, 'valid')
    cap = cv2.VideoCapture(a.inp)
    w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    enc = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(fps),
                            '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', str(a.crf), '-pix_fmt', 'yuv420p', a.out], stdin=subprocess.PIPE)
    for t in range(n):
        ok, fr = cap.read()
        if not ok:
            break
        enc.stdin.write(apply(fr, arr[t], a.slim, a.smooth, float(wv[t])).tobytes())
    enc.stdin.close(); enc.wait(); cap.release()
    print(f'{os.path.basename(a.inp)}: {n} frames, face {int(valid.sum())}/{n}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('mode', choices=['video', 'image'])
    ap.add_argument('inp'); ap.add_argument('out')
    ap.add_argument('--slim', type=float, default=0.07)
    ap.add_argument('--smooth', type=float, default=0.55)
    ap.add_argument('--crf', type=int, default=12)
    a = ap.parse_args()
    (run_video if a.mode == 'video' else run_image)(a)
    os._exit(0)  # tránh lỗi dọn dẹp của mediapipe khi thoát
