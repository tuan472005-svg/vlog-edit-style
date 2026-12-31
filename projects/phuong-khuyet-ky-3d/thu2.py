from gen import i2i, NEG
from PIL import Image, ImageFilter
import numpy as np
S='/tmp/claude-0/s/510861199362/scratchpad/'
P = ("photorealistic full body photo of a 17-year-old Manchu imperial consort of the Qing dynasty standing in a palace room, gentle oval face, watchful calm eyes, "
     "black hair combed flat with two low buns at the back of the head decorated with small white silk flowers, pearl earrings, "
     "straight loose ankle-length Manchu robe of pale aqua-blue silk, round collar, white embroidered trim along the curved side opening and hem, narrow sleeves with white cuffs, hands folded, "
     "red lacquered pillars, paper lattice window, soft daylight, cinematic film still, natural skin texture, real person, highly detailed")
N = NEG + ", flat colors, vector art, drawing, digital painting"
im = Image.open('khung/van.png').convert('RGB').filter(ImageFilter.GaussianBlur(4))
a = np.asarray(im).astype(float) + np.random.default_rng(1).normal(0, 22, (864, 576, 3))
Image.fromarray(a.clip(0, 255).astype('uint8')).save(S + 'van_nhieu.png')
print('B', round(i2i(P, N, S + 'i2i_0.62.png', 78, S + 'i2i_pass2.png', strength=0.5, steps=10)), flush=True)
print('A', round(i2i(P, N, S + 'van_nhieu.png', 77, S + 'i2i_nhieu.png', strength=0.7, steps=9)), flush=True)
