#!/usr/bin/env python3
"""Run image-to-video jobs on a free Kaggle GPU (T4) and fetch the clips.

The Kaggle API token is NOT read here: the session's network proxy adds the
`Authorization: Bearer KGAT_...` header to every request to api.kaggle.com.

Usage:
  kaggle_video.py push   <user> <slug> <notebook.py>   # create/run a private GPU script kernel
  kaggle_video.py status <user> <slug>
  kaggle_video.py fetch  <user> <slug> <out_dir>        # download output files
  kaggle_video.py quota

The notebook itself (see make_notebook below) builds stable-diffusion.cpp with
CUDA for sm_75, downloads FastWan2.2 TI2V 5B (q8_0), UMT5-XXL and the Wan 2.2
VAE from Hugging Face, and renders each job with the three-step preset.

Notes from testing (12/2026):
  * A brand-new Kaggle account gets "Your account is too new to run notebooks"
    even after phone + identity verification; retry later.
  * Weekly GPU quota on a fresh account: 30 h (GetAcceleratorQuotaStatistics).
  * On a 4-core CPU the same model needs ~15 min to sample 49 frames at
    480x832, and the full Wan 2.2 VAE needs ~1.5 h more to decode (use the
    tiny TAEHV decoder taew2_2 on CPU). Faces drift after ~1 s with this
    5B/3-step model, so lock identity with layered (cut-out) animation and
    keep AI video for shots where faces are small or absent.
"""
import base64
import json
import sys
import time
import urllib.request

API = "https://api.kaggle.com/v1/kernels.KernelsApiService/"
SHA = "75c49f8551fd1c9fb2b7747a78311a138a7e29e6"  # stable-diffusion.cpp commit tested locally


def call(name, body):
    req = urllib.request.Request(API + name, data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read() or b"{}")


NOTEBOOK_BODY = r'''
import subprocess, os, time, json, base64, glob, shutil
W = "/kaggle/working"; T = {}; t_all = time.time()
def sh(c, check=True):
    print("$", c, flush=True); r = subprocess.run(c, shell=True)
    if check and r.returncode: raise SystemExit(f"failed: {c}")
def mark(k, t0):
    T[k] = round(time.time() - t0, 1); json.dump(T, open(f"{W}/thoi_gian.json", "w"), indent=1)
sh("nvidia-smi", False)
t0 = time.time()
sh("mkdir -p /tmp/sd && cd /tmp/sd && git init -q && git remote add origin https://github.com/leejet/stable-diffusion.cpp "
   f"&& git fetch -q --depth 1 origin {SHA} && git checkout -q FETCH_HEAD")
sh("cd /tmp/sd && git submodule update --init --depth 1 ggml thirdparty/libwebm thirdparty/libwebp thirdparty/opus")
sh("export PATH=/usr/local/cuda/bin:$PATH && cd /tmp/sd && cmake -S . -B build -DSD_CUDA=ON -DCMAKE_CUDA_ARCHITECTURES=75 "
   "-DSD_CUDA_CUTLASS_PATH:PATH= -DCMAKE_BUILD_TYPE=Release > /tmp/cmake.log 2>&1 || (tail -60 /tmp/cmake.log; false)")
sh("cd /tmp/sd && cmake --build build -j4 --target sd-cli > /tmp/build.log 2>&1 || (tail -80 /tmp/build.log; false)")
os.makedirs(f"{W}/sdbin", exist_ok=True)
for f in glob.glob("/tmp/sd/build/bin/*"):
    if os.path.isfile(f): shutil.copy2(f, f"{W}/sdbin/")
mark("build", t0)
t0 = time.time(); M = "/tmp/m"; os.makedirs(M, exist_ok=True)
for u in ["https://huggingface.co/Green-Sky/FastWan2.2-TI2V-5B-FullAttn-GGUF/resolve/main/FastWan2.2-TI2V-5B-q8_0.gguf",
          "https://huggingface.co/city96/umt5-xxl-encoder-gguf/resolve/main/umt5-xxl-encoder-Q5_K_M.gguf",
          "https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/vae/wan2.2_vae.safetensors"]:
    sh(f"cd {M} && curl -sSL --fail --retry 4 -O '{u}'")
mark("download", t0)
BASE = (f"{W}/sdbin/sd-cli -M vid_gen --diffusion-model {M}/FastWan2.2-TI2V-5B-q8_0.gguf "
        f"--vae {M}/wan2.2_vae.safetensors --t5xxl {M}/umt5-xxl-encoder-Q5_K_M.gguf "
        "--sampling-method lcm --steps 3 --cfg-scale 1 --sigmas 1,0.757,0.522,0 "
        "--vae-tiling --vae-tile-size 256x256 --flash-attn off,diffusion=on --offload-to-cpu ")
for j in JOBS:
    t0 = time.time(); img = f"/tmp/{j['name']}.jpg"
    open(img, "wb").write(base64.b64decode(IMAGES[j["image"]]))
    sh(BASE + f"-i {img} -W {j['w']} -H {j['h']} --video-frames {j['frames']} --fps 16 -s {j.get('seed', 7)} "
       f"-p {json.dumps(j['prompt'])} -o {W}/{j['name']}.mp4 > {W}/{j['name']}.log 2>&1", False)
    mark(j["name"], t0)
mark("total", t_all)
'''


def make_notebook(jobs, images):
    """jobs: list of dicts {name, image, prompt, frames, w, h, seed}; images: {key: path}."""
    imgs = {k: base64.b64encode(open(p, "rb").read()).decode() for k, p in images.items()}
    return (f"SHA = {SHA!r}\nJOBS = {json.dumps(jobs)}\nIMAGES = {json.dumps(imgs)}\n" + NOTEBOOK_BODY)


def push(user, slug, notebook_path):
    body = {"slug": f"{user}/{slug}", "newTitle": slug.replace("-", " "), "text": open(notebook_path).read(),
            "language": "python", "kernelType": "script", "isPrivate": True, "enableGpu": True,
            "enableInternet": True, "machineShape": "NvidiaTeslaT4", "sessionTimeoutSeconds": 5400}
    print(json.dumps(call("SaveKernel", body), indent=1))


def main():
    cmd = sys.argv[1]
    if cmd == "push":
        push(*sys.argv[2:5])
    elif cmd == "status":
        print(call("GetKernelSessionStatus", {"userName": sys.argv[2], "kernelSlug": sys.argv[3]}))
    elif cmd == "fetch":
        out = call("ListKernelSessionOutput", {"userName": sys.argv[2], "kernelSlug": sys.argv[3]})
        for f in out.get("files", []):
            dest = f"{sys.argv[4]}/{f['fileName']}"
            urllib.request.urlretrieve(f["url"], dest)
            print("saved", dest)
    elif cmd == "quota":
        print(json.dumps(call("GetAcceleratorQuotaStatistics", {}), indent=1))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
