# Tạo ảnh nền sân khấu chụp thật bằng RealVisXL V5 Lightning (CPU, bf16)
# gen_plate.py <out_prefix> <seed1,seed2,..> "<prompt>" [w h steps cfg]
import sys, time, torch
from diffusers import StableDiffusionXLPipeline, DPMSolverMultistepScheduler
out, seeds, prompt = sys.argv[1], [int(s) for s in sys.argv[2].split(',')], sys.argv[3]
w, h, steps, cfg = (int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), float(sys.argv[7])) if len(sys.argv) > 7 else (1344, 768, 6, 1.5)
neg = ("text, letters, words, typography, logo, watermark, signature, cartoon, illustration, 3d render, cgi, painting, "
       "lowres, deformed, distorted, oversaturated, empty seats")
torch.set_num_threads(4)
pipe = StableDiffusionXLPipeline.from_pretrained("SG161222/RealVisXL_V5.0_Lightning", torch_dtype=torch.bfloat16, variant="fp16")
pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config, use_karras_sigmas=True, algorithm_type="sde-dpmsolver++")
for s in seeds:
    t = time.time()
    img = pipe(prompt, negative_prompt=neg, width=w, height=h, num_inference_steps=steps, guidance_scale=cfg,
               generator=torch.Generator().manual_seed(s)).images[0]
    img.save(f"{out}_{s}.png"); print(f"{out}_{s}.png", round(time.time() - t, 1), "s", flush=True)
