# Contact sheet có mốc giây: sheet.py <video> <bước giây> <out.png> [cột]
import subprocess, sys, json
from PIL import Image, ImageDraw
v, step, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]; cols = int(sys.argv[4]) if len(sys.argv) > 4 else 6
dur = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',v],capture_output=True,text=True).stdout)
ts = [round(i*step,2) for i in range(int(dur/step)+1) if i*step < dur-0.05]
ims = []
for t in ts:
    raw = subprocess.run(['ffmpeg','-v','error','-ss',str(t),'-i',v,'-frames:v','1','-vf','scale=320:-2','-f','image2pipe','-vcodec','png','-'],capture_output=True).stdout
    import io; im = Image.open(io.BytesIO(raw)).convert('RGB'); d = ImageDraw.Draw(im)
    d.rectangle([0,0,64,22],fill=(0,0,0)); d.text((4,4),f'{t:.1f}s',fill=(255,255,0)); ims.append(im)
w,h = ims[0].size; rows = (len(ims)+cols-1)//cols
s = Image.new('RGB',(w*cols,h*rows))
for i,im in enumerate(ims): s.paste(im,((i%cols)*w,(i//cols)*h))
s.save(out); print(out, len(ims), s.size)
