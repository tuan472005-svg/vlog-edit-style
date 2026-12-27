"""Gom các bộ nhân vật thành danh_sach.json cho trang album (lam_trang.py)."""
import json

import nv
import thang_van

D = [dict(ma='mat_van', nhom='Lục Tiểu Vân', ten='Mặt gốc Lục Tiểu Vân', ghi='Khuôn mặt hư cấu dùng chung cho mọi ảnh của Vân.',
          w=640, h=640, src='mat_goc/van.png')]
for i, b in enumerate(thang_van.BAC):
    D.append(dict(ma=b['ma'], nhom='Lục Tiểu Vân', ten=f"Bậc {i+1} · {b['ten']}", ghi=b['ghi'], w=576, h=864))
for m in nv.THU_TU:
    for b in nv.BO[m]:
        D.append(dict(ma=b['ma'], nhom=nv.TEN[m], ten=b['ten'].split(' · ', 1)[-1], ghi=b['ghi'], w=576, h=864))
json.dump(D, open('danh_sach.json', 'w'), ensure_ascii=False, indent=1)
print(len(D))
