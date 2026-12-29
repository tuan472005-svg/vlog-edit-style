"""Vẽ người thật bám đúng dáng hình nộm: img2img lấy màu từ hình nộm + ControlNet Union SDXL (canny) khoá đường nét.
Chạy bằng sd-cli của stable-diffusion.cpp (env SDCPP = thư mục bin, MODELS = thư mục mô hình).
Mặt trong bản nét được xoá để máy tự vẽ mặt tự nhiên, sau đó ghép mặt gốc."""
import os, subprocess, time
import numpy as np, cv2

SDCPP = os.environ.get('SDCPP', '')
MODELS = os.environ.get('MODELS', '')


def ban_net(khung_sach, xoa_mat=(288, 300, 62, 80), xoa_tay=(290, 654, 74, 42)):
    g = cv2.GaussianBlur(cv2.cvtColor(cv2.imread(khung_sach), cv2.COLOR_BGR2GRAY), (3, 3), 0)
    e = cv2.Canny(g, 30, 90)
    m = np.zeros_like(e)
    if xoa_mat:  # để máy tự vẽ mặt
        cx, cy, rx, ry = xoa_mat
        cv2.ellipse(m, (cx, cy), (rx - 6, ry - 8), 0, 0, 360, 255, -1)
    if xoa_tay:  # bàn tay hình nộm chỉ là hai bầu dục: xoá để máy tự vẽ tay thật
        cx, cy, rx, ry = xoa_tay
        cv2.ellipse(m, (cx, cy), (rx, ry), 0, 0, 360, 255, -1)
    e[m > 0] = 0
    return cv2.cvtColor(e, cv2.COLOR_GRAY2BGR)


def ve_khoa(p, n, khung_nhieu, khung_sach, seed, out, strength=0.85, cn=0.65, steps=10, cfg=2.5, loai='canny', xoa_mat=(288, 300, 62, 80), xoa_tay=(290, 654, 74, 42)):
    """xoa_mat: vùng mặt xoá khỏi bản nét; nhân vật đội mũ dùng (288, 322, 56, 54) để giữ nguyên mép dưới vành mũ."""
    net = out.replace('.png', '_net.png')
    cv2.imwrite(net, ban_net(khung_sach, xoa_mat=xoa_mat, xoa_tay=xoa_tay))
    h, w = cv2.imread(khung_sach).shape[:2]
    cmd = [f'{SDCPP}/sd-cli', '-m', f'{MODELS}/realvis.safetensors', '--vae', f'{MODELS}/sdxl_vae_fp16.safetensors',
           '--control-net', f'{MODELS}/cn_union_promax.safetensors', '--type', 'q8_0', '-t', '4', '-M', 'img_gen',
           '-p', p, '-n', n, '-i', khung_nhieu, '--strength', str(strength), '--control-image', net, '--control-type', loai,
           '--control-strength', str(cn), '--steps', str(steps), '--cfg-scale', str(cfg), '-W', str(w), '-H', str(h),
           '--sampling-method', 'dpm++2m', '--scheduler', 'karras', '-s', str(seed), '-o', out]
    t = time.time()
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode or not os.path.exists(out):
        raise RuntimeError(r.stderr[-800:] + r.stdout[-800:])
    return time.time() - t


def mat_na(vung, h, w):
    """Mặt nạ 0/255 từ danh sách vùng [('r', x, y, rộng, cao) | ('e', tâm x, tâm y, a, b)]."""
    m = np.zeros((h, w), np.uint8)
    for loai, x, y, a, b in vung:
        if loai == 'r':
            cv2.rectangle(m, (x, y), (x + a, y + b), 255, -1)
        else:
            cv2.ellipse(m, (x, y), (a, b), 0, 0, 360, 255, -1)
    return m


def dan_hinh_nom(anh, khung, vung, mau, ra, lap=(), sai=40, nhieu=10, seed=0):
    """Chuẩn bị cho sua_vung khi vẽ lại thuần không giữ được hình (mũ, khăn): trong `vung`, dán những điểm ảnh
    của hình nộm sạch `khung` có màu gần một màu trong `mau` (hex) lên ảnh, kèm chút nhiễu để máy có chỗ vẽ chất liệu;
    các vùng `lap` được lấp trước bằng màu loang từ viền vào (xoá vật thừa). Sau đó sua_vung với strength ~0.6–0.75."""
    im = cv2.imread(anh).astype(np.int16)
    h, w = im.shape[:2]
    k = cv2.resize(cv2.imread(khung), (w, h), interpolation=cv2.INTER_NEAREST).astype(np.int16)  # máy làm tròn cạnh lên bội 64
    if lap:  # lấp vật thừa bằng cách loang màu từ viền vào (giữ chuyển màu của nền)
        im = cv2.inpaint(im.astype(np.uint8), mat_na(lap, h, w), 9, cv2.INPAINT_TELEA).astype(np.int16)
    chon = np.zeros((h, w), bool)
    for c in mau:
        bgr = np.array([int(c[5:7], 16), int(c[3:5], 16), int(c[1:3], 16)])
        chon |= np.abs(k - bgr).sum(2) < sai
    sel = chon & (mat_na(vung, h, w) > 0)
    rng = np.random.default_rng(seed)
    im[sel] = k[sel] + rng.normal(0, nhieu, (int(sel.sum()), 3)).astype(np.int16)
    cv2.imwrite(ra, im.clip(0, 255).astype(np.uint8))
    return ra


def sua_vung(p, n, anh, vung, seed, out, strength=0.9, steps=10, cfg=2.5, mo=12):
    """Vẽ lại riêng một vùng (danh sách hình chữ nhật/elip [(loai, x, y, a, b)]) của ảnh, phần còn lại giữ nguyên.
    loai 'r' = chữ nhật (x, y, rộng, cao), 'e' = elip (tâm x, y, bán trục a, b)."""
    im = cv2.imread(anh)
    h, w = im.shape[:2]
    m = mat_na(vung, h, w)
    mp = out.replace('.png', '_mask.png')
    cv2.imwrite(mp, cv2.dilate(m, np.ones((mo, mo), np.uint8)))
    tam = out.replace('.png', '_tho.png')
    cmd = [f'{SDCPP}/sd-cli', '-m', f'{MODELS}/realvis.safetensors', '--vae', f'{MODELS}/sdxl_vae_fp16.safetensors',
           '--type', 'q8_0', '-t', '4', '-M', 'img_gen', '-p', p, '-n', n, '-i', anh, '--mask', mp,
           '--strength', str(strength), '--steps', str(steps), '--cfg-scale', str(cfg), '-W', str(w), '-H', str(h),
           '--sampling-method', 'dpm++2m', '--scheduler', 'karras', '-s', str(seed), '-o', tam]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode or not os.path.exists(tam):
        raise RuntimeError(r.stderr[-800:] + r.stdout[-800:])
    # chỉ lấy vùng đã vẽ lại, mép hoà mềm
    mm = cv2.GaussianBlur(cv2.imread(mp, 0), (0, 0), mo / 2).astype(float)[..., None] / 255
    ra = cv2.imread(tam).astype(float) * mm + im.astype(float) * (1 - mm)
    cv2.imwrite(out, ra.clip(0, 255).astype(np.uint8))
    return out
