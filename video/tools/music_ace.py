"""Instrumental underscores with ACE-Step 1.5 (open weights, MIT), by mood, BPM and key.

Usage (ACE-Step's venv, see README "Audio tools"):
  /home/user/tools/ace-venv/bin/python tools/music_ace.py --preset reverent --bpm 72 --key "D minor" --duration 60 \
      --out public/music/jonah-reverent.wav
  ... --caption "dark cinematic storm underscore, low strings, taiko, rising tension" --bpm 90 --key "D minor"
  ... --takes 3 --seed 11           # three variations: <out>-1.wav, -2.wav, -3.wav

Hardware tier is automatic: on a CUDA GPU it uses ACE-Step's own tier table (LM "thinking" + offload/INT8 as the
VRAM allows); on CPU/MPS it runs the 2B turbo DiT only (no LM), which is the documented low-memory mode.
--lm on|off forces the language model. Always instrumental: lyrics are "[Instrumental]".

Note: we call the Python API directly. ACE-Step's own CLI/Gradio/API entry points clear HTTP(S)_PROXY at startup,
which breaks downloads in proxied environments.
"""
import argparse
import os
import shutil
import sys
import time

ACE_ROOT = os.environ.get("ACE_ROOT", "/home/user/tools/ACE-Step-1.5")
sys.path.insert(0, ACE_ROOT)

PRESETS = {
    "reverent": "reverent cinematic underscore, warm strings, soft choir pad, oud and frame drum, ancient Near East, gentle, documentary",
    "storm": "dark cinematic storm underscore, low strings ostinato, taiko and timpani hits, brass swells, rising tension",
    "tension": "suspenseful cinematic underscore, pulsing low synth, ticking percussion, sparse piano, unresolved",
    "wonder": "awe-filled cinematic underscore, shimmering strings, soft choir, slow build, hopeful",
    "triumph": "triumphant cinematic finale, full orchestra, choir, big drums, uplifting resolution",
    "sorrow": "sorrowful cinematic underscore, solo cello, duduk, sparse piano, slow and tender",
    "journey": "adventurous cinematic underscore, driving strings, hand percussion, middle eastern flute, forward motion",
}

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--preset", choices=sorted(PRESETS), help="mood preset (combined with --caption if both given)")
ap.add_argument("--caption", default="", help="free-text style/mood description (< 512 chars)")
ap.add_argument("--bpm", type=int, help="30-300; omit to let the model choose")
ap.add_argument("--key", default="", help='e.g. "D minor", "F# major", "Am"; omit for auto')
ap.add_argument("--time", default="", help="time signature: 2, 3, 4 or 6 (for 6/8)")
ap.add_argument("--duration", type=float, default=60, help="seconds, 10-600")
ap.add_argument("--takes", type=int, default=1, help="variations to generate in one batch")
ap.add_argument("--seed", type=int, default=7)
ap.add_argument("--steps", type=int, default=8, help="diffusion steps (turbo: 8)")
ap.add_argument("--lm", choices=["auto", "on", "off"], default="auto")
ap.add_argument("--model", default="acestep-v15-turbo", help="DiT config (see ACE-Step model zoo)")
ap.add_argument("--out", required=True, help="output .wav (with --takes > 1: <out>-N.wav)")
args = ap.parse_args()

caption = ", ".join(x for x in [PRESETS.get(args.preset, ""), args.caption] if x) or PRESETS["reverent"]
caption += ", instrumental, no vocals"

import torch  # noqa: E402
from acestep import gpu_config as gc  # noqa: E402
from acestep.handler import AceStepHandler  # noqa: E402
from acestep.inference import GenerationConfig, GenerationParams, generate_music  # noqa: E402
from acestep.llm_inference import LLMHandler  # noqa: E402

ckpt = os.path.join(ACE_ROOT, "checkpoints")
cuda = torch.cuda.is_available()
device = "cuda" if cuda else "mps" if torch.backends.mps.is_available() else "cpu"
if not cuda:
    torch.set_num_threads(os.cpu_count() or 4)

# ---- tier (ACE-Step's own table on CUDA; DiT-only on CPU/MPS) ----
if cuda:
    tier = gc.get_gpu_config(gc.get_gpu_memory_gb())
    use_lm = tier.init_lm_default if args.lm == "auto" else args.lm == "on"
    offload, quant = tier.offload_to_cpu_default, ("int8_weight_only" if tier.quantization_default else None)
    lm_model = tier.recommended_lm_model or "acestep-5Hz-lm-0.6B"
    backend = tier.recommended_backend
    desc = f"{tier.tier} ({tier.gpu_memory_gb:.0f} GB)"
else:
    use_lm, offload, quant = args.lm == "on", False, None
    lm_model, backend, desc = "acestep-5Hz-lm-0.6B", "pt", f"{device} (DiT only)"
print(f"[music] device {device}, tier {desc}, LM {'on: ' + lm_model if use_lm else 'off'}")

t0 = time.time()
dit = AceStepHandler()
msg, ok = dit.initialize_service(project_root=ACE_ROOT, config_path=args.model, device=device,
                                 offload_to_cpu=offload, quantization=quant)
if not ok:
    sys.exit(f"DiT init failed: {msg}")
if device == "cpu" and os.environ.get("ACE_CPU_DTYPE", "bfloat16") == "bfloat16":
    # ACE-Step loads in float32 on CPU (~11 GB of weights + activations: OOM on a 16 GB box). bfloat16 halves
    # that and is fast on CPUs with AVX-512 BF16 / AMX. ACE_CPU_DTYPE=float32 restores the library default.
    dit.dtype = torch.bfloat16
    for name in ("model", "text_encoder", "vae"):
        if getattr(dit, name, None) is not None:
            setattr(dit, name, getattr(dit, name).to(torch.bfloat16))
    if getattr(dit, "silence_latent", None) is not None:
        dit.silence_latent = dit.silence_latent.to(torch.bfloat16)
    print("[music] cpu: weights cast to bfloat16")
llm = LLMHandler()
if use_lm:
    msg, ok = llm.initialize(checkpoint_dir=ckpt, lm_model_path=lm_model, backend=backend, device=device, offload_to_cpu=offload)
    if not ok:
        print(f"[music] LM init failed ({msg}); continuing DiT-only")
        use_lm = False
print(f"[music] models ready in {time.time() - t0:.0f}s")

params = GenerationParams(
    caption=caption, lyrics="[Instrumental]", instrumental=True,
    bpm=args.bpm, keyscale=args.key, timesignature=args.time, duration=args.duration,
    inference_steps=args.steps, seed=args.seed,
    thinking=use_lm, use_cot_metas=use_lm, use_cot_caption=False, use_cot_language=False,
)
config = GenerationConfig(batch_size=args.takes, use_random_seed=False,
                          seeds=[args.seed + i for i in range(args.takes)], audio_format="wav")
tmp = os.path.join(os.path.dirname(os.path.abspath(args.out)) or ".", ".ace_tmp")
os.makedirs(tmp, exist_ok=True)
t1 = time.time()
res = generate_music(dit, llm if use_lm else None, params, config, save_dir=tmp)
if not res.success:
    sys.exit(f"generation failed: {res.error or res.status_message}")
base, ext = os.path.splitext(args.out)
os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
for i, a in enumerate(res.audios):
    dst = args.out if args.takes == 1 else f"{base}-{i + 1}{ext or '.wav'}"
    shutil.move(a["path"], dst)
    print(f"[music] wrote {dst}")
shutil.rmtree(tmp, ignore_errors=True)
print(f"[music] {args.takes} x {args.duration:.0f}s in {time.time() - t1:.0f}s  |  caption: {caption}")
