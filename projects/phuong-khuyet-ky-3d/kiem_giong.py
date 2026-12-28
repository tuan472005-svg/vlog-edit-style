import sys, glob, os, itertools, numpy as np, cv2
sys.path.insert(0, '.')
import mat
mat.nap()
E = {}
for f in sorted(glob.glob('mat_goc/ung_vien/*.png')):
    k = os.path.basename(f)[:-4]
    if k.split('_')[0] in ('thaihau', 'ht'): continue
    fc = mat.mat_lon(cv2.imread(f))
    if fc is not None: E[k] = fc.normed_embedding
moi = set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None
r = []
for a, b in itertools.combinations(E, 2):
    if a.split('_')[0] == b.split('_')[0]: continue
    if moi and a.split('_')[0] not in moi and b.split('_')[0] not in moi: continue
    r.append((float(E[a] @ E[b]), a, b))
r.sort(reverse=True)
for s, a, b in r[:14]: print(f'{a}-{b} {s:.2f}')
print('tb', round(np.mean([x[0] for x in r]), 2), 'n', len(r))
