# Ghép "thật": nền sân khấu chụp thật (AI) + màn LED đồ họa + bục thật + người, chỉnh ánh sáng kiểu phim
# compose_real.py A|B  -> real/out_A.png (sạch) + real/final_A.jpg (có chữ)
import sys, cv2, numpy as np
from PIL import Image
R = '/home/user/editor/project5/'
W, H = 1920, 1080
rng = np.random.default_rng(7)

def load(p, rgba=False):
    return np.asarray(Image.open(p).convert('RGBA' if rgba else 'RGB')).astype(np.float32) / 255
lin = lambda x: np.power(np.clip(x, 0, 1), 2.2)
srgb = lambda x: np.power(np.clip(x, 0, 1), 1 / 2.2)
blur = lambda x, s: cv2.GaussianBlur(x, (0, 0), s) if s > 0 else x
def erode(a, r):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); return cv2.erode(a, k)

P = load(R + 'real/plates/s_21_x4.png') * .45 + load(R + 'real/plates/s_21_lz.png') * .55   # trộn ESRGAN + Lanczos: bớt nét 'vẽ'
LEDQ = [(413.3, 306.0), (886.0, 305.0), (889.3, 532.3), (410.7, 533.3)]   # 4 góc màn LED (toạ độ 1344)

def plate(x0, y0, w, h):
    c = P[int(y0 * 4):int((y0 + h) * 4), int(x0 * 4):int((x0 + w) * 4)]
    sx, sy = W / w, H / h
    q = np.float32([[(x - x0) * sx, (y - y0) * sy] for x, y in LEDQ])
    return cv2.resize(c, (W, H), interpolation=cv2.INTER_AREA), q, sx

def inpaint(img, x0, y0, x1, y1):
    m = np.zeros(img.shape[:2], np.uint8); m[int(y0):int(y1), int(x0):int(x1)] = 255
    u8 = (np.clip(img, 0, 1) * 255).astype(np.uint8)
    return cv2.inpaint(u8, m, 9, cv2.INPAINT_TELEA).astype(np.float32) / 255

def put_led(bg_l, ledp, q, gain=1.15):
    L = lin(load(ledp))
    tw, th = int(np.hypot(*(q[1] - q[0]))), int(np.hypot(*(q[3] - q[0])))
    Ls = cv2.resize(L, (tw, th), interpolation=cv2.INTER_AREA)
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [tw, 0], [tw, th], [0, th]]), q)
    Wp = cv2.warpPerspective(Ls, M, (W, H), flags=cv2.INTER_LINEAR)
    m = blur(cv2.warpPerspective(np.ones((th, tw), np.float32), M, (W, H)), .8)[..., None]
    g = np.ones((H, W), np.float32); step = max(int(np.hypot(*(q[1] - q[0])) / 18), 8)
    x0, y0 = int(q[0][0]), int(q[0][1])
    g[:, [x for x in range(x0 % step, W, step)]] *= .93; g[[y for y in range(y0 % step, H, step)], :] *= .93
    Wp = Wp * blur(g, .6)[..., None] + np.float32([.010, .008, .018])              # mối ghép module + khói phủ
    out = bg_l * (1 - m) + Wp * gain * m
    glow = blur(Wp * m, 10) * .18 + blur(Wp * m, 45) * .30        # LED hắt sáng ra khói/khung
    return out + glow * (1 - m * .7), Wp * m

def layer(cut, scale_xy, topleft, crop_bottom=None, crop_top=0):
    """đặt ảnh tách nền (RGBA) lên khung W×H -> (rgb, alpha)"""
    a = load(cut, True)
    a = a[crop_top:crop_bottom]
    sx, sy = scale_xy
    a = cv2.resize(a, (round(a.shape[1] * sx), round(a.shape[0] * sy)), interpolation=cv2.INTER_AREA)
    rgb, al = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32)
    x, y = topleft; h, w = a.shape[:2]
    X0, Y0, X1, Y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    rgb[Y0:Y1, X0:X1] = a[Y0 - y:Y1 - y, X0 - x:X1 - x, :3]
    al[Y0:Y1, X0:X1] = a[Y0 - y:Y1 - y, X0 - x:X1 - x, 3]
    return rgb, al

def decontam(rgb, a, r):
    """mép tách nền còn dính màu tường cũ -> thay bằng màu loang từ phía trong"""
    inner = erode((a > .98).astype(np.float32), r)
    wgt = blur(inner, r * 1.5)
    col = blur(rgb * inner[..., None], r * 1.5) / (wgt[..., None] + 1e-4)
    m = ((1 - inner) * (wgt > 1e-3) * (a > .003))[..., None]
    return rgb * (1 - m) + col * m

def relight(rgb, a, bg_l, *, expo, tint, fall, rim_col, rim_k, rim_r, wrap_k, spill_col, spill_k, contrast=1.08, dc=3):
    rgb = decontam(rgb, a, dc)
    c = lin(rgb) * np.float32(tint) * expo
    ys, xs = np.nonzero(a > .5)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    yy = np.clip((np.arange(H)[:, None] - y0) / max(y1 - y0, 1), 0, 1)
    c *= (fall[0] + (fall[1] - fall[0]) * yy)[..., None]                       # đèn spot từ trên: dưới tối dần
    xc = np.clip(np.abs((np.arange(W)[None, :] - (x0 + x1) / 2) / max((x1 - x0) / 2, 1)), 0, 1)
    c *= (1 - .18 * xc ** 2)[..., None]                                         # hai bên mép người tối hơn (đèn chụm)
    xx = np.clip((np.arange(W)[None, :] - x0) / max(x1 - x0, 1), 0, 1)
    c += np.float32(spill_col) * (spill_k * (1 - xx) ** 2)[..., None] * a[..., None]   # LED hắt màu từ trái
    # viền sáng ngược (rim): mạnh ở mép trên/vai, yếu ở mép dưới
    ab = blur(a, 1.2)
    band = blur(np.clip(a - erode(a, rim_r), 0, 1), rim_r * .5)
    gx, gy = cv2.Sobel(ab, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(ab, cv2.CV_32F, 0, 1, ksize=3)
    n = np.sqrt(gx ** 2 + gy ** 2) + 1e-6
    gxb, gyb = blur(gx / n * (n > .01), rim_r), blur(gy / n * (n > .01), rim_r)
    wdir = np.clip(np.clip(gyb, 0, 1) + .45 * np.abs(gxb), 0, 1.2)
    rim_src = blur(bg_l, rim_r * 8) * 3.0 + np.float32(rim_col) * .25        # viền sáng lấy màu từ LED/đèn phía sau
    c += rim_src * (blur(band * wdir, rim_r * .7) * rim_k)[..., None]
    # light wrap: ánh nền "ăn" vào mép người
    wb = blur(np.clip(a - erode(a, rim_r * 2), 0, 1), rim_r)
    c = c * (1 - wb[..., None] * wrap_k) + blur(bg_l, rim_r * 4) * wb[..., None] * wrap_k
    c = lin(np.clip(.5 + (srgb(c) - .5) * contrast, 0, 1))                    # tương phản kiểu đèn sân khấu
    return c, blur(a, .6)

def finish(out_l, bloom=.35, vig=.28, grain=.010):
    br = np.clip(out_l - .55, 0, None)
    out_l = out_l + (blur(br, 14) * .6 + blur(br, 55) * .4) * bloom
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r2 = ((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2
    out_l *= (1 - vig * np.clip(r2 / 2, 0, 1))[..., None]
    s = srgb(out_l)
    s += rng.normal(0, grain, (H, W, 1)).astype(np.float32) + rng.normal(0, grain * .35, (H, W, 3)).astype(np.float32)
    return np.clip(s, 0, 1)

def save(s, name, overlay):
    Image.fromarray((s * 255 + .5).astype(np.uint8)).save(R + f'real/out_{name}.png')
    im = Image.fromarray((s * 255 + .5).astype(np.uint8)).convert('RGBA')
    im.alpha_composite(Image.open(R + overlay).convert('RGBA'))
    im.convert('RGB').save(R + f'real/final_{name}.jpg', quality=93); print('ok', name)

def gooseneck(out_l, p0, ctrl, p1, ang):
    S = 4; L = np.zeros((H * S, W * S, 4), np.float32)
    t = np.linspace(0, 1, 60)[:, None]
    pts = ((1 - t) ** 2 * np.float32(p0) + 2 * (1 - t) * t * np.float32(ctrl) + t ** 2 * np.float32(p1)) * S
    cv2.polylines(L, [pts.astype(np.int32)], False, (.035, .035, .04, 1), 5 * S, cv2.LINE_AA)
    cv2.polylines(L, [(pts + np.float32([-1.2 * S, 0])).astype(np.int32)], False, (.16, .16, .18, 1), 1 * S, cv2.LINE_AA)
    cx, cy = int(p1[0] * S), int(p1[1] * S)
    cv2.ellipse(L, (cx, cy), (8 * S, 17 * S), ang, 0, 360, (.03, .03, .035, 1), -1, cv2.LINE_AA)
    cv2.ellipse(L, (cx - 2 * S, cy - 3 * S), (3 * S, 9 * S), ang, 0, 360, (.10, .10, .12, 1), -1, cv2.LINE_AA)
    L = cv2.resize(L, (W, H), interpolation=cv2.INTER_AREA)
    return out_l * (1 - L[..., 3:]) + L[..., :3] * L[..., 3:]

def clone(img, sx0, sx1, dx0, y0, y1, f=14):
    src = img[y0:y1, sx0:sx1].copy(); w = sx1 - sx0
    m = np.ones((y1 - y0, w), np.float32); m[:, :f] *= np.linspace(0, 1, f); m[:, -f:] *= np.linspace(1, 0, f)
    m[:f] *= np.linspace(0, 1, f)[:, None]; m[-f:] *= np.linspace(1, 0, f)[:, None]
    img[y0:y1, dx0:dx0 + w] = img[y0:y1, dx0:dx0 + w] * (1 - m[..., None]) + src * m[..., None]
    return img

def bokeh(out_l, spots):
    L = np.zeros((H, W, 3), np.float32)
    for x, y, r, c in spots:
        d = np.zeros((H, W), np.float32); cv2.circle(d, (x, y), r, 1, -1, cv2.LINE_AA)
        ring = np.clip(d - blur(erode(d, max(r // 6, 2)), 2), 0, 1)                # đốm bokeh: viền sáng hơn tâm
        L += (blur(d, r * .1) * .8 + ring * .2)[..., None] * np.float32(c)
    return out_l + L

shot = sys.argv[1]
if shot == 'A':      # cảnh trung rộng từ hàng ghế khán giả, ống tele
    bg, q, sx = plate(341, 249, 800, 450)
    bg = clone(bg, 85, 505, 505, 672, 748)                                     # xoá bàn máy + người nhỏ dưới LED (clone sàn bên trái)
    bg_l = lin(bg) * np.float32([.93, .95, 1.06])
    bg_l, _ = put_led(bg_l, R + 'real/led_a.png', q)
    bg_l = blur(bg_l, 1.4)                                                     # hậu cảnh hơi nhòe
    prgb, pa = layer(R + 'cut/b.png', (.21, .21), (1132, 186))
    pc, pa = relight(prgb, pa, bg_l, expo=.80, tint=(.97, 1.02, 1.0), fall=(1.08, .62), rim_col=(.75, .85, 1.0),
                     rim_k=.5, rim_r=2, wrap_k=.15, spill_col=(.30, .12, .55), spill_k=.10, dc=3)
    out = pc * pa[..., None] + bg_l * (1 - pa[..., None])
    drgb, da = layer(R + 'real/pod_cut_lz.png', (.44, .50), (1175, 465), crop_bottom=1560, crop_top=290)
    drgb = drgb * .85 + drgb.mean(2, keepdims=True) * .15
    drgb = drgb * .55 + blur(drgb, 2.2) * .45                                     # giảm tương phản vân gỗ          # bớt vân gỗ 'vẽ', bớt bão hoà
    dc, da = relight(drgb, da, out, expo=.78, tint=(.95, .97, 1.04), fall=(1.0, .55), rim_col=(.7, .8, 1.0),
                     rim_k=.25, rim_r=2, wrap_k=.12, spill_col=(.25, .1, .45), spill_k=.08, contrast=1.04, dc=2)
    out = dc * da[..., None] + out * (1 - da[..., None])
    out = gooseneck(out, (1342, 476), (1326, 408), (1388, 364), -40)
    out = out * .95 + np.float32([.022, .018, .04]) * .05                     # khói sân khấu phía trước
    save(finish(out), 'A', 'real/ov_A.png')
else:                # cảnh trung: ống tele, LED sau lưng nhòe mạnh
    bg, q, sx = plate(395, 268, 400, 225)
    bg_l = lin(bg) * np.float32([.93, .95, 1.06])
    bg_l, ledm = put_led(bg_l, R + 'real/led_b.png', q, gain=1.05)
    bg_l = blur(bg_l, 3.6)
    bg_l = bokeh(bg_l, [(210, 14, 44, (.16, .11, .07)), (640, 40, 30, (.05, .07, .20)), (1010, 10, 48, (.16, .07, .16)),
                        (1560, 30, 36, (.15, .11, .07)), (1840, 54, 42, (.05, .08, .20))])
    prgb, pa = layer(R + 'cut/a.png', (.75, .75), (360, 0))
    pc, pa = relight(prgb, pa, bg_l, expo=.88, tint=(.97, 1.02, 1.0), fall=(1.06, .70), rim_col=(.80, .72, 1.0),
                     rim_k=.5, rim_r=5, wrap_k=.14, spill_col=(.35, .15, .6), spill_k=.09, dc=6)
    out = pc * pa[..., None] + bg_l * (1 - pa[..., None])
    out = out * .96 + np.float32([.02, .016, .035]) * .04
    save(finish(out, bloom=.3, vig=.30), 'B', 'real/ov_B.png')
