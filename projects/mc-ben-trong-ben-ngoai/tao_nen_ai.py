import torch
from diffusers import StableDiffusionXLPipeline,DPMSolverMultistepScheduler
neg="text, letters, words, logo, watermark, cartoon, illustration, 3d render, painting, lowres, deformed, oversaturated, dark, gloomy, horror, neon, close-up face"
torch.set_num_threads(4)
p=StableDiffusionXLPipeline.from_pretrained("SG161222/RealVisXL_V5.0_Lightning",torch_dtype=torch.bfloat16,variant="fp16");p.scheduler=DPMSolverMultistepScheduler.from_config(p.scheduler.config,use_karras_sigmas=True,algorithm_type="sde-dpmsolver++")
P={"san":"photo of a company year-end gala dinner stage, empty stage, wide LED screen with abstract warm golden and soft red light waves, yellow apricot blossom branches and peach blossoms on both sides, warm golden spotlights, elegant, bright, festive, shallow depth of field, television broadcast",
"ban":"photo of an elegant hotel ballroom set for a company gala dinner, round banquet tables with white tablecloths and flowers, empty chairs, warm chandeliers, golden bokeh, bright, festive, blurred background, 50mm lens, no people"}
for k,q in P.items():
    p(q,negative_prompt=neg,width=1344,height=768,num_inference_steps=6,guidance_scale=1.5,generator=torch.Generator().manual_seed(7)).images[0].save(f"tn/{k}.png");print(k,flush=True)
