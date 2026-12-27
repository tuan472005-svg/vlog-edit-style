import json, sys, base64, urllib.request, time, os
def gen(p, n, w, h, seed, out, steps=5, cfg=2.0):
    body = dict(prompt=p, negative_prompt=n, width=w, height=h, steps=steps, cfg_scale=cfg, seed=seed,
                sampler_name='dpm++2m', scheduler='karras', batch_size=1)
    t = time.time()
    r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8368/sdapi/v1/txt2img', json.dumps(body).encode(), {'Content-Type':'application/json'}), timeout=3600)
    d = json.load(r)
    open(out, 'wb').write(base64.b64decode(d['images'][0]))
    return time.time() - t
NEG = ("cartoon, anime, illustration, painting, plastic skin, deformed hands, extra fingers, bad anatomy, blurry, lowres, text, watermark, "
       "qipao, cheongsam, tight fitted dress, standing mandarin collar, Republican era, Ming dynasty, Han chinese hanfu, cross collar robe, "
       "(wide flowing sleeves:1.3), (belt, sash, obi, kimono:1.3), phoenix crown, tall black headboard, modern clothes, western clothes")
if __name__ == '__main__':
    p, out, w, h, seed = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
    steps = int(os.environ.get('STEPS', 5))
    print(out, round(gen(p, NEG, w, h, seed, out, steps), 1), 's', flush=True)

def i2i(p, n, init_png, seed, out, strength=0.7, steps=8, cfg=2.0):
    with open(init_png, 'rb') as f: b64 = base64.b64encode(f.read()).decode()
    from PIL import Image
    w, h = Image.open(init_png).size
    body = dict(prompt=p, negative_prompt=n, init_images=[b64], denoising_strength=strength, width=w, height=h,
                steps=steps, cfg_scale=cfg, seed=seed, sampler_name='dpm++2m', scheduler='karras', batch_size=1)
    t = time.time()
    r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8368/sdapi/v1/img2img', json.dumps(body).encode(), {'Content-Type':'application/json'}), timeout=3600)
    d = json.load(r)
    open(out, 'wb').write(base64.b64decode(d['images'][0]))
    return time.time() - t
