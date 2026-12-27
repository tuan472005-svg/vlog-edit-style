import sys; from gen import i2i, NEG
P = ("photorealistic full body photo of a 17-year-old Manchu imperial consort of the Qing dynasty standing in a palace room, gentle oval face, watchful calm eyes, "
     "black hair combed flat with two low buns at the back of the head decorated with small white silk flowers, pearl earrings, "
     "straight loose ankle-length Manchu robe of pale aqua-blue silk, round collar, white embroidered trim along the curved side opening and hem, narrow sleeves with white cuffs, hands folded, "
     "red lacquered pillars, paper lattice window, soft daylight, cinematic film still, natural skin texture, highly detailed")
for s in (0.62, 0.72):
    print(s, round(i2i(P, NEG + ", flat colors, vector art", 'khung/van.png', 77, f'/tmp/claude-0/s/510861199362/scratchpad/i2i_{s}.png', strength=s, steps=9)), flush=True)
