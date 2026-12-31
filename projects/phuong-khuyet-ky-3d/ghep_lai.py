"""Ghép lại mặt gốc mới lên ảnh thô đã vẽ (không vẽ lại): python3 ghep_lai.py <ma_nv> [<ma_nv> ...]"""
import os, sys, subprocess
import mat, nv
GOC3D = '/tmp/claude-0/s/510861199362/scratchpad/goc3d'
for m in sys.argv[1:]:
    goc = f'mat_goc/{m}.png'
    for b in nv.BO[m]:
        tho = f"{GOC3D}/{b['ma']}.png"
        if not os.path.exists(tho):
            continue
        ra = f"{GOC3D}/{b['ma']}_mat.png"
        ok = mat.ghep(goc, tho, ra)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ra, '-q:v', '3', f"img/{b['ma']}.jpg"], check=True)
        print('ghep', b['ma'], 'ok' if ok else 'KHONG-MAT', flush=True)
