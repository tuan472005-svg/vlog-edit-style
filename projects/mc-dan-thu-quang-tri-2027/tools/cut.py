# Tách người khỏi nền (BiRefNet portrait) -> PNG có kênh alpha: cut.py in.png out.png
import sys, time
from rembg import new_session, remove
from PIL import Image
t = time.time(); s = new_session('birefnet-portrait')
im = Image.open(sys.argv[1]).convert('RGB')
out = remove(im, session=s, post_process_mask=False)
out.save(sys.argv[2]); print('ok', sys.argv[2], out.size, round(time.time() - t, 1), 's')
