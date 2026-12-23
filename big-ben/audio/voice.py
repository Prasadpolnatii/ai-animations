"""Cut the narration take into phrases and lay them on shot 1's timeline.

    python audio/voice.py            # audio/takes/hook.mp3 -> public/audio/hook-voice.wav

Natural speed; only the pause between the phrases is shortened. To swap in a new take, replace the
file and update PHRASES (cut points come from the quietest spots in the waveform).
"""
import pathlib
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
HERE = pathlib.Path(__file__).resolve().parent
#          from  to    placed at (seconds)
PHRASES = [(0.17, 1.10, 0.38), (1.46, 2.46, 1.42)]
DURATION = 4.0

raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(HERE / "takes" / "hook.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                     check=True, capture_output=True).stdout
x = np.frombuffer(raw, np.float32).astype(float)
x = sosfilt(butter(2, 75, "high", fs=SR, output="sos"), x)
out = np.zeros(int(DURATION * SR))
for a, b, at in PHRASES:
    seg = x[int(a * SR) : int(b * SR)].copy()
    n = int(0.03 * SR)
    seg[:n] *= np.linspace(0, 1, n)
    seg[-n:] *= np.linspace(1, 0, n)
    # gentle 3:1 compression above -24 dBFS, then level each phrase alike
    env = np.sqrt(sosfilt(butter(1, 12, "low", fs=SR, output="sos"), seg**2).clip(1e-9))
    seg *= np.minimum(1, (env / 0.063) ** (1 / 3 - 1))
    loud = seg[np.abs(seg) > 0.01]
    seg *= 0.16 / np.sqrt(np.mean(loud**2))
    i = int(at * SR)
    out[i : i + len(seg)] += seg
out = np.tanh(out * 1.05)
sf.write(HERE.parent / "public" / "audio" / "hook-voice.wav", out, SR, subtype="PCM_16")
print("hook-voice.wav peak", round(float(np.abs(out).max()), 2))
