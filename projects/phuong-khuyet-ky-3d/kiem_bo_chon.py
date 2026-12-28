import sys, os, itertools, cv2
sys.path.insert(0, '.')
import mat
mat.nap()
bo = sys.argv[1].split(',')
thu = sys.argv[2].split(',') if len(sys.argv) > 2 else []
E = {}
for k in set(bo + thu):
    im = cv2.imread(f'mat_goc/ung_vien/{k}.png')
    fc = mat.mat_lon(im)
    if fc is None:
        h, w = im.shape[:2]
        fc = mat.mat_lon(cv2.copyMakeBorder(im, h//2, h//2, w//2, w//2, cv2.BORDER_REPLICATE))
    if fc is None:
        print('KHONG_THAY', k); continue
    E[k] = fc.normed_embedding
bo = [k for k in bo if k in E]; thu = [k for k in thu if k in E]
r = sorted(((float(E[a] @ E[b]), a, b) for a, b in itertools.combinations(bo, 2)), reverse=True)
print('BO top:', ' '.join(f'{a}-{b} {s:.2f}' for s, a, b in r[:6]))
for t in thu:
    m = max(((float(E[t] @ E[b]), b) for b in bo if b.split('_')[0] != t.split('_')[0]))
    print('THU', t, 'max', f'{m[0]:.2f}', m[1])
