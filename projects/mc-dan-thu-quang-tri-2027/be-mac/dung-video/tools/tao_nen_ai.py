import time,torch
from diffusers import StableDiffusionXLPipeline,DPMSolverMultistepScheduler
neg="people, person, audience, text, letters, words, logo, watermark, cartoon, illustration, 3d render, painting, lowres, deformed, oversaturated, dark, gloomy, horror, neon, harsh light"
torch.set_num_threads(4)
p=StableDiffusionXLPipeline.from_pretrained("SG161222/RealVisXL_V5.0_Lightning",torch_dtype=torch.bfloat16,variant="fp16");p.scheduler=DPMSolverMultistepScheduler.from_config(p.scheduler.config,use_karras_sigmas=True,algorithm_type="sde-dpmsolver++")
P={"A":"photo of an elegant gala ceremony stage backdrop, huge LED screen showing golden sunrise over calm river and soft misty limestone mountains, warm golden stage lights, fresh white and yellow flowers along the bottom, soft shallow depth of field, creamy bokeh, bright, warm, inviting, television broadcast, 85mm lens",
"B":"photo of a bright elegant award ceremony stage background out of focus, warm golden bokeh lights, soft cream and teal gradient LED wall, gentle light beams, luxury event, television broadcast, 85mm lens, shallow depth of field, clean, airy",
"C":"photo of a modern television studio stage, large curved LED wall with soft turquoise to warm peach gradient and subtle flowing silk waves, warm rim lights, glossy floor, clean, bright, elegant, blurred background, 85mm lens"}
for k,q in P.items():
    for s in (5,18):
        t=time.time();i=p(q,negative_prompt=neg,width=1344,height=768,num_inference_steps=6,guidance_scale=1.5,generator=torch.Generator().manual_seed(s)).images[0];i.save(f"bg/{k}{s}.png");print(k,s,round(time.time()-t),flush=True)
