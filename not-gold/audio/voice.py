"""The narrator on the film's clock: every passage whole, as he spoke it, at one level.

    python audio/score.py && python audio/voice.py     # audio/takes -> public/audio/voice.wav

The narrator is the channel's own: Chatterbox's built-in voice, exaggeration 0.55, cfg 0.35 (see narrate.py), with the channel's "voice B" tone.
"""
import json
import pathlib
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
TAKES = HERE / "takes"
TONE = "highpass=f=50,lowshelf=g=6:f=170:w=0.7,equalizer=f=3200:t=q:w=1:g=1.5"
SOFT = {"K1"}                                                  # spoken softly: it stays quieter than the rest


def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(TAKES / f"{name}.wav"), "-af", f"aresample={SR},{TONE}", "-ac", "1", "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def gentle_s(x, limit=0.085):
    """Holds back only the sharpest "s" sounds: the 4.3-10 kHz band, and only where it rises above `limit`."""
    band = sosfiltfilt(butter(2, [4300, 10000], "band", fs=SR, output="sos"), x); level = np.sqrt(sosfiltfilt(butter(1, 45, "low", fs=SR, output="sos"), band**2).clip(1e-9)); return x + band * (np.minimum(1, (limit / level) ** 0.75) - 1)


def even(x):
    """The end of a sentence may not sink away: a slow hand on the fader, a third of the way to the middle, never more than 5 dB. Rests are left alone."""
    h = SR // 200; e = np.sqrt(np.convolve(x**2, np.ones(36 * h) / (36 * h), "same")[::h] + 1e-14); on = e > .02 * np.percentile(e, 98); mid = np.median(e[e > .15 * np.percentile(e, 98)]); g = np.where(on, np.clip((e / mid) ** -.36, .62, 1.75), np.nan); i = np.arange(len(g)); g = np.interp(i, i[on], g[on]); w = np.hanning(61); g = np.convolve(np.pad(g, 30, "edge"), w / w.sum(), "valid"); return x * np.interp(np.arange(len(x)) / h, i, g)


def whole(take):
    """One take at the level of all the others."""
    x = load(take); env = np.sqrt(sosfilt(butter(1, 4, "low", fs=SR, output="sos"), x**2).clip(1e-9)); x = x * np.minimum(1, (np.maximum(env, 0.02) / 0.07) ** (1 / 2.2 - 1)); x = x * 0.16 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)); x = even(x); x = x * 0.16 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2))
    if take in SOFT: dark = sosfiltfilt(butter(1, 2600, "low", fs=SR, output="sos"), x); x = (0.45 * x + 0.55 * dark) * 0.80
    return x


def main():
    n = round(SCORE["duration"] * SR); out = np.zeros(n); level, takes = {}, {}
    for take, a, b, at in SCORE["voice"]:                      # some passages are laid in two or three parts: only the silence between two sentences grows
        if take not in takes: takes[take] = whole(take); level[take] = round(20 * np.log10(np.sqrt(np.mean(takes[take][np.abs(takes[take]) > 0.01] ** 2))), 1)
        x = takes[take][int(a * SR) : None if b is None else int(b * SR)].copy(); f = int(0.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); k = int(at * SR); m = min(len(x), n - k); out[k : k + m] += x[:m]
    out = gentle_s(np.tanh(out * 1.05)); (ROOT / "public" / "audio").mkdir(parents=True, exist_ok=True); sf.write(ROOT / "public" / "audio" / "voice.wav", out, SR, subtype="FLOAT"); print("voice peak", round(float(np.abs(out).max()), 2), level)


if __name__ == "__main__":
    main()
