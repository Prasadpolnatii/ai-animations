"""Re-transcribe windows where the audio has speech but Whisper returned no words.

usage: patch_gaps.py SOURCE_DIR TRANSCRIPT_DIR
Edits the transcript JSONs in place and keeps a .orig.json copy.
"""
import glob
import json
import os
import shutil
import sys

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import resample_poly

SRC, TX = sys.argv[1:3]
model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)


def speech_seconds(x, sr, a, b):
    seg = x[int(a * sr):int(b * sr)]
    hop = sr // 20
    n = len(seg) // hop
    if n == 0:
        return 0.0
    db = 20 * np.log10(np.sqrt(np.mean(seg[: n * hop].reshape(n, hop) ** 2, axis=1)) + 1e-12)
    return float((db > -32).sum()) / 20


for jf in sorted(glob.glob(os.path.join(TX, "0*_*.json"))):
    if jf.endswith(".orig.json"):
        continue
    name = os.path.basename(jf)[:-5]
    d = json.load(open(jf))
    x, sr = sf.read(os.path.join(SRC, name + ".wav"))
    words = d["words"]
    dur = len(x) / sr
    edges = [0.0] + [t for w in words for t in (w["s"], w["e"])] + [dur]
    gaps = [(edges[i], edges[i + 1]) for i in range(0, len(edges) - 1, 2) if edges[i + 1] - edges[i] > 1.2]
    patched = 0
    for a, b in gaps:
        if speech_seconds(x, sr, a, b) < 0.6:
            continue
        lo, hi = max(0.0, a - 0.3), min(dur, b + 0.3)
        seg = resample_poly(x[int(lo * sr):int(hi * sr)], 1, sr // 16000).astype(np.float32)
        segs, _ = model.transcribe(seg, word_timestamps=True, condition_on_previous_text=False, vad_filter=False)
        new = [{"w": w.word.strip(), "s": round(lo + w.start, 3), "e": round(lo + w.end, 3)}
               for s in segs for w in s.words if a - 0.05 <= lo + w.start and lo + w.end <= b + 0.05]
        if new:
            words += new
            patched += 1
            print(f"{name}: {a:.2f}-{b:.2f}s +{len(new)} words: {' '.join(w['w'] for w in new)[:90]}")
    if patched:
        shutil.copy(jf, jf[:-5] + ".orig.json")
        words.sort(key=lambda w: w["s"])
        d["words"] = words
        json.dump(d, open(jf, "w"))
print("done")
