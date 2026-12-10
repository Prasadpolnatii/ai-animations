"""Voice-over with Chatterbox (Resemble AI, MIT): drop-in for tts.py (Kokoro), with expressive delivery and
zero-shot voice cloning from a ~10 s reference clip.

Usage (its own venv, see README "Audio tools"):
  /home/user/tools/tts-venv/bin/python tools/tts_chatterbox.py <script.json> <out_dir> [--seed 7] [--only 3,5]

script.json is the same file tts.py reads. Chatterbox ignores "voices"/"speed" (Kokoro voice names) and reads
an optional "chatterbox" block per speaker instead:
  "chatterbox": {
    "N":      {"ref": "assets/voices/narrator.wav", "exaggeration": 0.5, "cfg": 0.5},
    "SAILOR": {"ref": "assets/voices/sailor.wav",   "exaggeration": 0.8, "cfg": 0.3},
    "JONAH":  {"exaggeration": 0.6}
  }
  ref           10-15 s of clean speech from ONE speaker (wav/mp3); omit for Chatterbox's built-in voice.
  exaggeration  0.25 flat ... 0.5 natural ... 0.7-1.0 dramatic (shouting, panic).
  cfg           pacing/adherence: 0.5 default; ~0.3 slows and steadies delivery, useful with high exaggeration.
  temperature   optional, default 0.8.
  pitch         optional semitones (e.g. -2 / +2) to tell characters apart when they share the built-in voice.
A line may override any of these: {"who": "SAILOR", "text": "...", "exaggeration": 0.9}.

Writes <out_dir>/vo.wav and <out_dir>/lines.json (same format as tts.py). --only re-renders just those line
indices into <out_dir>/lines/<i>.wav (cached per line; the full vo.wav is reassembled from the cache).
Only clone voices you have the right to use. Output carries Resemble's inaudible Perth watermark.
"""
import argparse
import json
import os

import numpy as np
import soundfile as sf
import torch
from chatterbox.tts import ChatterboxTTS

ap = argparse.ArgumentParser()
ap.add_argument("script")
ap.add_argument("out")
ap.add_argument("--seed", type=int, default=7)
ap.add_argument("--only", default="", help="comma-separated line indices to (re)generate")
args = ap.parse_args()

script = json.load(open(args.script))
cfg_all = script.get("chatterbox", {})
base = os.path.dirname(os.path.abspath(args.script))
cache = os.path.join(args.out, "lines")
os.makedirs(cache, exist_ok=True)
only = {int(i) for i in args.only.split(",") if i.strip()}

device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
torch.set_num_threads(os.cpu_count() or 4)
model = ChatterboxTTS.from_pretrained(device=device)
SR = model.sr
print(f"chatterbox on {device}, {SR} Hz")


def ref_path(p):
    if not p:
        return None
    for cand in (p, os.path.join(base, p), os.path.join(os.getcwd(), p)):
        if os.path.exists(cand):
            return cand
    raise FileNotFoundError(p)


audio, meta, t = [], [], 0.0
for i, ln in enumerate(script["lines"]):
    who = ln["who"]
    opt = {**cfg_all.get(who, {}), **{k: v for k, v in ln.items() if k in ("ref", "exaggeration", "cfg", "temperature", "pitch")}}
    path = os.path.join(cache, f"{i}.wav")
    if not os.path.exists(path) or not only or i in only:
        torch.manual_seed(args.seed + i)
        wav = model.generate(
            ln["text"],
            audio_prompt_path=ref_path(opt.get("ref")),
            exaggeration=opt.get("exaggeration", 0.5),
            cfg_weight=opt.get("cfg", 0.5),
            temperature=opt.get("temperature", 0.8),
        ).squeeze(0).numpy()
        if opt.get("pitch"):
            import librosa
            wav = librosa.effects.pitch_shift(wav.astype(np.float32), sr=SR, n_steps=float(opt["pitch"]))
        # trim leading/trailing near-silence so timings are tight (as tts.py)
        nz = np.where(np.abs(wav) > 0.01)[0]
        wav = wav[max(0, nz[0] - 240): nz[-1] + 480] if len(nz) else wav
        sf.write(path, wav, SR)
        print(f"[{i}] {who}: {len(wav) / SR:.2f}s  {ln['text'][:60]}")
    wav = sf.read(path, dtype="float32")[0]
    start = t
    audio.append(wav)
    t += len(wav) / SR * 1000
    meta.append(dict(i=i, who=who, text=ln["text"], start_ms=round(start), end_ms=round(t)))
    gap = ln.get("gap", 180)
    audio.append(np.zeros(int(SR * gap / 1000), dtype=np.float32))
    t += gap

full = np.concatenate(audio)
full = full / (np.max(np.abs(full)) + 1e-9) * 0.89
sf.write(os.path.join(args.out, "vo.wav"), full, SR)
json.dump(meta, open(os.path.join(args.out, "lines.json"), "w"), indent=1)
print(f"total {t / 1000:.1f}s, {len(meta)} lines")
