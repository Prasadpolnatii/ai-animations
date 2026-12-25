"""Per-frame loudness, 16 spectrum bands and phrase starts -> JSON for the animation."""
import json, sys, wave
import numpy as np

FPS, N = 30, 4096
w = wave.open(sys.argv[1])
sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).mean(1) / 32768
frames = int(len(x) / sr * FPS)
x = np.pad(x, (N // 2, N))
edges = np.geomspace(180, 5000, 17)
f = np.fft.rfftfreq(N, 1 / sr)
masks = [(f >= a) & (f < b) for a, b in zip(edges, edges[1:])]
win = np.hanning(N)
level, bands = [], []
for i in range(frames):
    s = x[int(i * sr / FPS):][:N]
    level.append(np.sqrt(np.mean(s ** 2)))
    m = np.abs(np.fft.rfft(s * win))
    bands.append([m[k].mean() for k in masks])
db = 20 * np.log10(np.array(level) + 1e-6)
lv = np.clip((db + 42) / 30, 0, 1)
b = 20 * np.log10(np.array(bands) + 1e-6)
b = np.clip((b - np.percentile(b, 35, axis=0)) / (np.percentile(b, 98, axis=0) - np.percentile(b, 35, axis=0)), 0, 1) * lv[:, None]
talk, phrases, quiet = lv > 0.3, [], 99
for i, t in enumerate(talk):
    if t:
        if quiet >= 0.6 * FPS and (not phrases or i - phrases[-1] > 4 * FPS):
            phrases.append(i)
        quiet = 0
    else:
        quiet += 1
json.dump({"level": [round(float(v), 2) for v in lv], "bands": [[int(v * 99) for v in r] for r in b], "phrases": phrases}, open(sys.argv[2], "w"), separators=(",", ":"))
print(frames, "frames;", len(phrases), "phrases at", [round(p / FPS, 1) for p in phrases])
