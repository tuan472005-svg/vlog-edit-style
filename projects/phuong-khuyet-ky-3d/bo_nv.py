"""Gom các bộ nhân vật thành danh_sach.json cho trang album (lam_trang.py)."""
import importlib, json
BO = [('thang_van', 'Lục Tiểu Vân · 8 bậc cấp bậc')]
D = [dict(ma='mat_van', nhom=BO[0][1], ten='Mặt gốc Lục Tiểu Vân', ghi='Khuôn mặt hư cấu dùng chung cho mọi ảnh của Vân.', w=640, h=640, src='mat_goc/van.png')]
for mod, nhom in BO:
    for i, b in enumerate(importlib.import_module(mod).BAC):
        D.append(dict(ma=b['ma'], nhom=nhom, ten=f"{i+1}. {b['ten']}" if mod.startswith('thang') else b['ten'], ghi=b['ghi'], w=576, h=864))
json.dump(D, open('danh_sach.json', 'w'), ensure_ascii=False, indent=1)
print(len(D))
