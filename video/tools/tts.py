"""Generate the voice-over with Kokoro (open-weight, Apache-2.0) line by line.

Usage: python tts.py <script.json> <out_dir>
script.json: {"voices": {"N": "af_heart", ...}, "speed": {"N": 1.1}, "lines": [{"who": "N", "text": "...", "gap": 200}]}
Writes <out_dir>/vo.wav and <out_dir>/lines.json (start/end ms of every line).
"""
import json
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

SR = 24000
script = json.load(open(sys.argv[1]))
out = sys.argv[2]
pipe = KPipeline(lang_code="a")
audio, meta, t = [], [], 0
for i, ln in enumerate(script["lines"]):
    who = ln["who"]
    voice = script["voices"][who]
    speed = script["speed"].get(who, 1.0)
    chunks = [a.numpy() if hasattr(a, "numpy") else np.asarray(a) for _, _, a in pipe(ln["text"], voice=voice, speed=speed)]
    wav = np.concatenate(chunks)
    # trim leading/trailing near-silence so timings are tight
    nz = np.where(np.abs(wav) > 0.01)[0]
    wav = wav[max(0, nz[0] - 240): nz[-1] + 480] if len(nz) else wav
    start = t
    audio.append(wav)
    t += len(wav) / SR * 1000
    meta.append(dict(i=i, who=who, text=ln["text"], start_ms=round(start), end_ms=round(t)))
    gap = ln.get("gap", 180)
    audio.append(np.zeros(int(SR * gap / 1000), dtype=np.float32))
    t += gap
full = np.concatenate(audio)
full = full / (np.max(np.abs(full)) + 1e-9) * 0.89
sf.write(f"{out}/vo.wav", full, SR)
json.dump(meta, open(f"{out}/lines.json", "w"), indent=1)
print(f"total {t/1000:.1f}s, {len(meta)} lines")
