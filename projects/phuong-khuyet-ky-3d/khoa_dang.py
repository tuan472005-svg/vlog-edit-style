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


def ve_khoa(p, n, khung_nhieu, khung_sach, seed, out, strength=0.85, cn=0.65, steps=10, cfg=2.5, loai='canny'):
    net = out.replace('.png', '_net.png')
    cv2.imwrite(net, ban_net(khung_sach))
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
