"""Is the sound one piece? Prints the largest changes of loudness within 0.8 s and the seam of the loop.

    python audio/soundtrack.py --parts && python checks/flow.py      (numpy, soundfile)
"""
import json, pathlib, sys
import numpy as np, soundfile as sf
R = pathlib.Path(__file__).resolve().parents[1]; bed, sr = sf.read(R / "out/bed.wav"); music, _ = sf.read(R / "out/music.wav"); voice, _ = sf.read(R / "out/voice.wav"); mix, _ = sf.read(R / "public/audio/mix.wav")
h = sr // 10


def level(a):
    e = np.r_[0, np.cumsum(a.mean(1) ** 2)]; i = np.arange(len(a) // h - 4) * h; return 10 * np.log10((e[i + 4 * h] - e[i]) / (4 * h) + 1e-12)


for name, a in (("music alone", music), ("music and effects as heard", bed)):
    b = level(a); d = b[8:] - b[:-8]; far = np.argsort(-np.abs(d)); pick = []
    for k in far:
        if all(abs(k - p) > 12 for p in pick): pick.append(k)
        if len(pick) == 6: break
    print(f"{name}: median {np.median(b):.1f} dB, quietest {b.min():.1f} at {b.argmin() / 10:.1f} s | largest changes within 0.8 s:", ", ".join(f"{d[k]:+.1f} dB at {k / 10 + 0.6:.1f}" for k in pick))
print(f"seam of the loop: {level(bed)[-1]:.1f} dB before, {level(bed)[0]:.1f} after")
