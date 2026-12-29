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


def sua_vung(p, n, anh, vung, seed, out, strength=0.9, steps=10, cfg=2.5, mo=12):
    """Vẽ lại riêng một vùng (danh sách hình chữ nhật/elip [(loai, x, y, a, b)]) của ảnh, phần còn lại giữ nguyên.
    loai 'r' = chữ nhật (x, y, rộng, cao), 'e' = elip (tâm x, y, bán trục a, b)."""
    im = cv2.imread(anh)
    h, w = im.shape[:2]
    m = np.zeros((h, w), np.uint8)
    for loai, x, y, a, b in vung:
        if loai == 'r':
            cv2.rectangle(m, (x, y), (x + a, y + b), 255, -1)
        else:
            cv2.ellipse(m, (x, y), (a, b), 0, 0, 360, 255, -1)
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
