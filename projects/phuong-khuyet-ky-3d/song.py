# Làm ảnh tĩnh "sống": chớp mắt, mấp máy môi (LivePortrait ONNX, chỉ đổi biểu cảm),
# đầu lắc nhẹ + thở + thị sai theo độ sâu (biến dạng 2D). Trạng thái mắt/môi tính sẵn vài mức rồi
# cộng phần chênh lệch vào ảnh gốc, nên giữ nguyên độ nét của ảnh và chỉ tốn vài lượt máy mỗi ảnh.
# Mô hình (tải vào thư mục m/ cạnh file này):
#   huggingface.co/warmshao/FasterLivePortrait  liveportrait_onnx/{appearance_feature_extractor,motion_extractor,
#     warping_spade,stitching,stitching_eye,stitching_lip}.onnx   (LivePortrait, MIT)
#   huggingface.co/onnx-community/depth-anything-v2-small  onnx/model.onnx -> m/depth_s.onnx   (Apache-2.0)
# Cần: onnxruntime, opencv, insightface (buffalo_l). CPU 4 nhân: ~4 s/lượt dựng mặt, nên chỉ tính sẵn vài mức mắt/môi.
import os, numpy as np, cv2, onnxruntime as ort

M = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'm')
_so = ort.SessionOptions(); _so.intra_op_num_threads = 4
_S = {}
def S(n):
    if n not in _S: _S[n] = ort.InferenceSession(os.path.join(M, n + '.onnx'), _so, providers=['CPUExecutionProvider'])
    return _S[n]

_fa = None
def moc_mat(img):
    """106 điểm mặt của khuôn mặt lớn nhất (insightface)."""
    global _fa
    if _fa is None:
        from insightface.app import FaceAnalysis
        _fa = FaceAnalysis(name='buffalo_l', allowed_modules=['detection', 'landmark_2d_106'], providers=['CPUExecutionProvider'])
        _fa.prepare(ctx_id=-1, det_size=(640, 640))
    fs = _fa.get(img)
    f = max(fs, key=lambda x: (x.bbox[2] - x.bbox[0]) * (x.bbox[3] - x.bbox[1]))
    return f.landmark_2d_106.astype(np.float32), f.bbox

def _rot(p, y, r):
    p, y, r = np.radians([p, y, r])
    rx = np.array([[1, 0, 0], [0, np.cos(p), -np.sin(p)], [0, np.sin(p), np.cos(p)]])
    ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    rz = np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]])
    return (rz @ ry @ rx).T.astype(np.float32)

def _deg(x):
    e = np.exp(x - x.max()); e /= e.sum()
    return float((e * np.arange(66)).sum() * 3 - 97.5)

def _vao(c):   # crop BGR -> 1x3x256x256 RGB 0..1
    x = cv2.resize(c, (256, 256), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) / 255
    return x.transpose(2, 0, 1)[None].copy()

class Mat:
    """Một khuôn mặt trong ảnh: vùng cắt, đặc trưng nguồn, các mức mắt/môi đã tính."""
    CS_EYE, CS_LIP = 0.38, 0.03

    def __init__(self, img, lm=None):
        self.img = img
        self.lm, self.bbox = (lm, None) if lm is not None else moc_mat(img)
        lo, hi = self.lm.min(0), self.lm.max(0)
        side = float(max(hi - lo)) * 2.3
        c = (lo + hi) / 2; c[1] -= 0.125 * side
        self.x0, self.y0, self.side = int(round(c[0] - side / 2)), int(round(c[1] - side / 2)), int(round(side))
        H, W = img.shape[:2]
        pad = max(0, -self.x0, -self.y0, self.x0 + self.side - W, self.y0 + self.side - H)
        src = cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_REPLICATE) if pad else img
        self.crop = src[self.y0 + pad:self.y0 + pad + self.side, self.x0 + pad:self.x0 + pad + self.side]
        x = _vao(self.crop)
        self.f = S('appearance_feature_extractor').run(None, {'img': x})[0]
        p, y, r, t, ex, sc, kp = S('motion_extractor').run(None, {'img': x})
        R = _rot(_deg(p[0]), _deg(y[0]), _deg(r[0]))
        xs = kp.reshape(1, 21, 3) @ R + ex.reshape(1, 21, 3)
        xs = xs * sc[..., None]; xs[..., :2] += t[:, None, :2]
        self.xs = xs.astype(np.float32)
        self.g0 = self._sinh(0.0, 0.0, base=True)
        self.lv = {}

    def _ret(self, kind, cd):
        cs = self.CS_EYE if kind == 'eye' else self.CS_LIP
        r = [cs, cs, cd] if kind == 'eye' else [cs, cd]
        inp = np.concatenate([self.xs.reshape(1, -1), np.array([r], np.float32)], 1)
        base = [cs, cs, cs] if kind == 'eye' else [cs, cs]
        inp0 = np.concatenate([self.xs.reshape(1, -1), np.array([base], np.float32)], 1)
        n = 'stitching_eye' if kind == 'eye' else 'stitching_lip'
        return (S(n).run(None, {'input': inp})[0] - S(n).run(None, {'input': inp0})[0]).reshape(1, 21, 3)

    def _sinh(self, d_eye, d_lip, base=False):
        xd = self.xs.copy()
        if not base:
            if d_eye is not None: xd = xd + self._ret('eye', d_eye)
            if d_lip is not None: xd = xd + self._ret('lip', d_lip)
        de = S('stitching').run(None, {'input': np.concatenate([self.xs.reshape(1, -1), xd.reshape(1, -1)], 1).astype(np.float32)})[0]
        xd = xd + de[:, :63].reshape(1, 21, 3); xd[..., :2] += de[:, 63:65][:, None]
        o = S('warping_spade').run(None, {'feature_3d': self.f, 'kp_driving': xd.astype(np.float32), 'kp_source': self.xs})[0]
        return np.clip(o[0].transpose(1, 2, 0)[..., ::-1], 0, 1).astype(np.float32) * 255   # 512x512 BGR

    def muc(self, kind, levels):
        """Tính sẵn chênh lệch (512x512) cho từng mức: mắt = độ mở 0..CS_EYE, môi = độ há."""
        for v in levels:
            if (kind, v) in self.lv: continue
            g = self._sinh(v, None) if kind == 'eye' else self._sinh(None, v)
            self.lv[(kind, v)] = g - self.g0

    def chenh(self, kind, v):
        """Chênh lệch nội suy tuyến tính giữa hai mức gần nhất (mức 'gốc' = 0)."""
        ks = sorted([k[1] for k in self.lv if k[0] == kind])
        goc = self.CS_EYE if kind == 'eye' else self.CS_LIP
        pts = sorted(set(ks + [goc]))
        if kind == 'eye': v = min(max(v, pts[0]), goc)
        else: v = min(max(v, goc), pts[-1])
        get = lambda k: np.zeros((512, 512, 3), np.float32) if k == goc else self.lv[(kind, k)]
        for a, b in zip(pts, pts[1:]):
            if a <= v <= b:
                w = (v - a) / (b - a) if b > a else 0
                return get(a) * (1 - w) + get(b) * w
        return get(goc)

    def mat_na(self, mo=0.14, ha=0.18):
        """Mặt nạ mềm theo khuôn mặt (bao lồi 106 điểm, nới xuống cằm), toạ độ ảnh lớn."""
        H, W = self.img.shape[:2]
        wf = float(self.lm[:, 0].max() - self.lm[:, 0].min())
        pts = self.lm.copy()
        cen = pts.mean(0)
        pts = cen + (pts - cen) * (1 + mo)
        pts[:, 1] += np.clip(pts[:, 1] - cen[1], 0, None) * ha
        m = np.zeros((H, W), np.float32)
        cv2.fillConvexPoly(m, cv2.convexHull(pts.astype(np.int32)), 1.0)
        k = int(wf * 0.12) | 1
        return cv2.GaussianBlur(m, (k, k), 0)

    def dan(self, base, d, mask):
        """Cộng chênh lệch d (512x512) vào ảnh base (float) trong vùng mặt nạ."""
        dd = cv2.resize(d, (self.side, self.side), interpolation=cv2.INTER_LINEAR)
        dd = np.sign(dd) * np.clip(np.abs(dd) - 1.5, 0, None)          # bỏ nhiễu rất nhỏ của máy dựng
        H, W = base.shape[:2]
        x0, y0 = max(0, self.x0), max(0, self.y0)
        x1, y1 = min(W, self.x0 + self.side), min(H, self.y0 + self.side)
        sub = dd[y0 - self.y0:y1 - self.y0, x0 - self.x0:x1 - self.x0]
        base[y0:y1, x0:x1] += sub * mask[y0:y1, x0:x1, None]
        return base

# ---------------- độ sâu ----------------
def do_sau(img):
    """Độ sâu tương đối 0 (xa) .. 1 (gần), cùng cỡ ảnh."""
    H, W = img.shape[:2]
    h = 518; w = int(round(W / H * h / 14)) * 14
    x = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    d = S('depth_s').run(None, {'pixel_values': x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    d = cv2.resize(d, (W, H), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(d, 2), np.percentile(d, 98)
    return np.clip((d - lo) / (hi - lo + 1e-6), 0, 1).astype(np.float32)

# ---------------- ghép mắt/môi ----------------
MAT_TRAI, MAT_PHAI, MIENG = list(range(33, 43)), list(range(87, 97)), list(range(52, 72))

def _vung(img_shape, pts, no, mo_xuong=0.0, mem=0.5):
    H, W = img_shape[:2]
    c = pts.mean(0); w = float(pts[:, 0].max() - pts[:, 0].min())
    p = c + (pts - c) * (1 + no)
    p[:, 1] += np.clip(p[:, 1] - c[1], 0, None) * mo_xuong
    m = np.zeros((H, W), np.float32)
    cv2.fillConvexPoly(m, cv2.convexHull(p.astype(np.int32)), 1.0)
    k = int(w * mem) | 1
    return cv2.GaussianBlur(m, (k, k), 0)

class Song:
    """Ghép một khung: ảnh gốc + chênh lệch mắt/môi; vùng mắt/miệng bỏ dần chi tiết gốc khi khép/há."""
    def __init__(self, m: 'Mat'):
        self.m = m
        sh = m.img.shape
        self.mf = m.mat_na()
        self.me = np.maximum(_vung(sh, m.lm[MAT_TRAI], 0.9, 0.3), _vung(sh, m.lm[MAT_PHAI], 0.9, 0.3))
        self.mm = _vung(sh, m.lm[MIENG], 0.55, 0.6)
        g0 = cv2.resize(m.g0, (m.side, m.side), interpolation=cv2.INTER_LINEAR)
        R = np.zeros(sh, np.float32)
        H, W = sh[:2]
        x0, y0 = max(0, m.x0), max(0, m.y0); x1, y1 = min(W, m.x0 + m.side), min(H, m.y0 + m.side)
        R[y0:y1, x0:x1] = m.img[y0:y1, x0:x1].astype(np.float32) - g0[y0 - m.y0:y1 - m.y0, x0 - m.x0:x1 - m.x0]
        self.hp = R - cv2.GaussianBlur(R, (0, 0), 7)          # chi tiết riêng của ảnh gốc (máy dựng không có)
        self.goc = m.img.astype(np.float32)
        wf = float(m.lm[:, 0].max() - m.lm[:, 0].min())
        ep = np.vstack([m.lm[MAT_TRAI], m.lm[MAT_PHAI]])
        self.eb = (max(0, int(ep[:, 1].min() - 0.25 * wf)), min(sh[0], int(ep[:, 1].max() + 0.25 * wf)),
                   max(0, int(ep[:, 0].min() - 0.2 * wf)), min(sh[1], int(ep[:, 0].max() + 0.2 * wf)))
        y0, y1, x0, x1 = self.eb
        ycc = cv2.cvtColor(m.img, cv2.COLOR_BGR2YCrCb).astype(np.float32)
        self.da = cv2.GaussianBlur(ycc, (0, 0), wf * 0.12)[y0:y1, x0:x1, 1:]     # sắc độ da quanh mắt

    def khung(self, eye, lip):
        m = self.m
        out = self.goc.copy()
        de, dl = m.chenh('eye', eye), m.chenh('lip', lip)
        out = m.dan(out, de + dl, self.mf)
        be = 1 - min(max(eye / m.CS_EYE, 0), 1)                 # 0 = mở như gốc, 1 = nhắm hẳn
        bl = min(max((lip - m.CS_LIP) / 0.25, 0), 1)           # 0 = ngậm như gốc, 1 = há rõ
        if be > 0:
            out -= self.hp * (self.me * be ** 0.8)[..., None]
            y0, y1, x0, x1 = self.eb                                   # mí mắt lấy đúng màu da, không ánh cam
            r = np.clip(out[y0:y1, x0:x1], 0, 255).astype(np.uint8)
            ycc = cv2.cvtColor(r, cv2.COLOR_BGR2YCrCb).astype(np.float32)
            a = (self.me[y0:y1, x0:x1] * min(1.0, be * 1.3) * 0.9)[..., None]
            ycc[..., 1:] = ycc[..., 1:] * (1 - a) + self.da * a
            out[y0:y1, x0:x1] = cv2.cvtColor(np.clip(ycc, 0, 255).astype(np.uint8), cv2.COLOR_YCrCb2BGR).astype(np.float32) * a + out[y0:y1, x0:x1] * (1 - a)
        if bl > 0: out -= self.hp * (self.mm * bl ** 0.8)[..., None]
        return out
