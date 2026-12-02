"""List stretches of loud audio with no transcribed words (Whisper skips) in each take."""
import json, os, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
for t in "ABCD":
    w = json.load(open(os.path.join(HERE, "takes", f"{t}.words.json")))["words"]
    y, sr = sf.read(os.path.join(HERE, "takes", f"{t}.wav"))
    edges = [(0.0, w[0]["s"])] + [(a["e"], b["s"]) for a, b in zip(w, w[1:])] + [(w[-1]["e"], len(y) / sr)]
    for a, b in edges:
        if b - a < 1.2: continue
        seg = y[int(a * sr):int(b * sr)]
        hop = int(0.05 * sr)
        loud = sum(1 for k in range(0, len(seg) - hop, hop) if 20 * np.log10(np.sqrt(np.mean(seg[k:k + hop] ** 2)) + 1e-9) > -32) * 0.05
        if loud > 0.6:
            print(f"{t}: {a:6.2f}-{b:6.2f}s  {loud:.1f}s of speech untranscribed")
print("gap check done")
