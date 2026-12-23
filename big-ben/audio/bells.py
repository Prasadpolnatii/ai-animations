"""Bells, rain and clockwork for Big Ben, synthesised from scratch (no recordings).

The tune is the Westminster Quarters (1793, public domain). The full-hour chime is
sixteen notes in four phrases, one note for each word of the prayer:

    All  through this hour   |  Lord be  my   guide
    E4   G#4     F#4  B3     |  E4   F#4 G#4  E4
    That by  Thy power       |  No   foot shall slide
    G#4  E4  F#4 B3          |  B3   F#4  G#4   E4

    python audio/bells.py            # writes public/audio/shot01.wav
"""
import pathlib

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
NOTE = {"B3": 246.94, "E4": 329.63, "F#4": 369.99, "G#4": 415.30, "E3": 164.81}
HOUR = [["E4", "G#4", "F#4", "B3"], ["E4", "F#4", "G#4", "E4"], ["G#4", "E4", "F#4", "B3"], ["B3", "F#4", "G#4", "E4"]]
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "audio"
rng = np.random.default_rng(12)


def band(x, lo, hi, order=2):
    if lo:
        x = sosfilt(butter(order, lo, "high", fs=SR, output="sos"), x)
    if hi:
        x = sosfilt(butter(order, hi, "low", fs=SR, output="sos"), x)
    return x


def bell(freq, dur=7.0, size=1.0):
    """Modal bell: hum, prime, minor-third tierce, quint, nominal and upper partials.

    Every partial is a slightly split pair, which gives the slow beating of a cast bell.
    """
    t = np.arange(int(dur * SR)) / SR
    #          ratio  level decay(s)
    partials = [(0.5, 0.42, 6.5), (1.0, 0.62, 4.2), (1.19, 0.50, 3.2), (1.5, 0.20, 2.2), (2.0, 1.00, 2.6),
                (2.51, 0.34, 1.5), (3.01, 0.42, 1.25), (4.17, 0.30, 0.8), (5.43, 0.20, 0.5), (6.8, 0.13, 0.32), (8.2, 0.08, 0.2)]
    x = np.zeros_like(t)
    for ratio, level, decay in partials:
        f = freq * ratio
        split = f * 0.0011
        ph = rng.uniform(0, 2 * np.pi, 2)
        x += level * np.exp(-t / (decay * size * 0.62)) * (
            0.6 * np.sin(2 * np.pi * (f - split) * t + ph[0]) + 0.4 * np.sin(2 * np.pi * (f + split) * t + ph[1]))
    # hammer: a short metallic knock
    knock = band(rng.normal(0, 1, len(t)), 900, 5200) * np.exp(-t / 0.012)
    attack = 1 - np.exp(-t / 0.0015)
    return (x * attack + 0.55 * knock) * 0.25


def space(x, seconds=2.6, wet=0.3, seed=3):
    """Open air over a city square: a sparse early echo and a dark tail, different left and right."""
    r = np.random.default_rng(seed)
    out = []
    for ch in range(2):
        t = np.arange(int(seconds * SR)) / SR
        ir = r.normal(0, 1, len(t)) * np.exp(-t / (seconds / 5.5))
        ir = band(ir, 180, 3200)
        ir /= np.sqrt(np.sum(ir**2))
        for d, g in ((0.083 + 0.017 * ch, 0.55), (0.171 - 0.02 * ch, 0.35)):
            ir[int(d * SR)] += g
        out.append(x + wet * fftconvolve(x, ir)[: len(x)])
    return np.stack(out, 1)


def rain(dur):
    n = int(dur * SR)
    ch = []
    for _ in range(2):
        bed = band(rng.normal(0, 1, n), 500, 7500) * 0.03 + band(rng.normal(0, 1, n), 60, 300) * 0.035
        drops = np.zeros(n)
        for _ in range(int(dur * 55)):
            i = rng.integers(0, n - 900)
            f = rng.uniform(1800, 5200)
            t = np.arange(800) / SR
            drops[i : i + 800] += rng.uniform(0.01, 0.07) ** 1.15 * np.sin(2 * np.pi * f * t) * np.exp(-t / rng.uniform(0.001, 0.004))
        ch.append(bed + drops)
    return np.stack(ch, 1)


def tick():
    """The great hand moving on: a heavy iron clunk."""
    t = np.arange(int(0.4 * SR)) / SR
    body = np.sin(2 * np.pi * (92 - 30 * t) * t) * np.exp(-t / 0.05)
    click = band(rng.normal(0, 1, len(t)), 700, 3600) * np.exp(-t / 0.009)
    ring = np.sin(2 * np.pi * 1230 * t) * np.exp(-t / 0.03) * 0.18
    x = 0.8 * body + 0.5 * click + ring
    x[int(0.055 * SR) :] += 0.35 * x[: -int(0.055 * SR)]  # the hand settles
    return x


def whoosh(dur=2.6):
    """Air rushing past as the camera pulls away."""
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    env = np.sin(np.pi * t**0.7) ** 2
    return band(rng.normal(0, 1, n), 90, 700) * env * 0.12


def put(mix, x, at, gain=1.0):
    i = int(at * SR)
    x = np.stack([x, x], 1) if x.ndim == 1 else x
    n = min(len(x), len(mix) - i)
    mix[i : i + n] += x[:n] * gain


def shot01(dur=4.0, notes=(0.10, 0.80, 1.50, 2.20)):
    """First phrase of the hour chime over rain, with the hand's tick under note one."""
    OUT.mkdir(parents=True, exist_ok=True)
    dry = np.zeros(int((dur + 3) * SR))
    for at, name in zip(notes, HOUR[0]):
        b = bell(NOTE[name])
        i = int(at * SR)
        n = min(len(b), len(dry) - i)
        dry[i : i + n] += b[:n]
    mix = space(dry) * 0.95
    put(mix, rain(dur + 3), 0, 0.85)
    put(mix, tick(), 0.0, 0.40)
    put(mix, tick(), 2.0, 0.22)
    put(mix, whoosh(), 0.35, 0.9)
    mix = mix[: int(dur * SR)]
    fade = int(0.25 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 0.7
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix *= 0.8 / np.abs(mix).max()
    sf.write(OUT / "shot01.wav", mix, SR, subtype="PCM_16")
    print("shot01.wav", mix.shape[0] / SR, "s, peak", round(float(np.abs(mix).max()), 3))


if __name__ == "__main__":
    shot01()
