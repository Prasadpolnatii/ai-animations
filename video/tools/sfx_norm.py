"""Peak-normalise the ElevenLabs effects (public/sfx/elevenlabs/*.mp3) to wav files a reel can place by their loudest
moment: writes public/sfx/elevenlabs/norm/<name>.wav (peak -3 dBFS, 48 kHz) and norm/peaks.json {name: {peak_ms, dur_ms}}.
Usage: /home/user/tools/tts-venv/bin/python tools/sfx_norm.py [name ...]   (default: every mp3)
"""
import json
import os
import subprocess
import sys

import numpy as np

SRC = "public/sfx/elevenlabs"
OUT = os.path.join(SRC, "norm")
os.makedirs(OUT, exist_ok=True)
names = sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(SRC)) if f.endswith(".mp3")]
peaks = json.load(open(os.path.join(OUT, "peaks.json"))) if os.path.exists(os.path.join(OUT, "peaks.json")) else {}
SR = 48000
for n in names:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{SRC}/{n}.mp3", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    env = np.convolve(np.abs(x), np.ones(SR // 100) / (SR // 100), "same")  # 10 ms envelope
    pk = int(np.argmax(env))
    gain = 10 ** (-3 / 20) / max(1e-6, float(np.abs(x).max()))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{SRC}/{n}.mp3", "-af", f"volume={gain:.4f}", "-ar", str(SR), f"{OUT}/{n}.wav"], check=True)
    peaks[n] = {"peak_ms": round(pk / SR * 1000), "dur_ms": round(len(x) / SR * 1000), "gain_db": round(20 * np.log10(gain), 1)}
    print(n, peaks[n])
json.dump(peaks, open(os.path.join(OUT, "peaks.json"), "w"), indent=1)
