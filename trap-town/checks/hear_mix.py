"""Can he be understood? How much louder the voice is than everything else, phrase by phrase, where words live (300 to 4000 Hz).   python checks/hear_mix.py   (after soundtrack.py --parts)"""
import json, pathlib, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
R = pathlib.Path(__file__).resolve().parent.parent; v, sr = sf.read(R / "out" / "voice.wav"); b, _ = sf.read(R / "out" / "bed.wav"); f = butter(3, [300, 4000], "band", fs=sr, output="sos"); v, b = (sosfiltfilt(f, x.mean(1)) for x in (v, b)); M = json.loads((R / "src" / "score.json").read_text())["marks"]; k = sorted(M.items(), key=lambda x: x[1]); worst = 99
for (n, a), (_, e) in zip(k[1:], k[2:]):
    s = slice(int(a * sr), int(e * sr)); x, y = v[s], b[s]; w = int(.05 * sr); m = len(x) // w; X = np.sqrt((x[: m * w].reshape(m, w) ** 2).mean(1)); Y = np.sqrt((y[: m * w].reshape(m, w) ** 2).mean(1)) + 1e-6; on = X > X.max() * .12; d = 20 * np.log10(X[on] / Y[on]); worst = min(worst, np.median(d)); print(f"{n:10s} voice over the rest: median {np.median(d):5.1f} dB, weakest tenth {np.percentile(d, 10):5.1f} dB")
r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(R / "public/audio/mix.wav"), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; print([l.strip() for l in r.splitlines() if "I:" in l or "Peak:" in l or "LRA:" in l][-3:]); sys.exit(int(worst < 6))
