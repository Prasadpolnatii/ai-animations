"""Synthesize a royalty-free music bed and SFX kit (no samples, pure numpy).

Usage: python audio.py <out_dir> <music_seconds>
"""
import sys

import numpy as np
import soundfile as sf

SR = 44100
out, secs = sys.argv[1], float(sys.argv[2])
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(SR * d)) / SR


def env(n, a=0.01, r=0.3):
    e = np.ones(n)
    na, nr = int(SR * a), int(SR * r)
    e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lowpass(x, cutoff):
    # one-pole low-pass, cutoff may be an array (sweep)
    cutoff = np.broadcast_to(cutoff, x.shape)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        a = 1 - np.exp(-2 * np.pi * cutoff[i] / SR)
        acc += a * (x[i] - acc)
        y[i] = acc
    return y


def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def save(name, x):
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    sf.write(f"{out}/{name}.wav", x.astype(np.float32), SR)


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


# ---------- SFX ----------
d = 0.55
n = rng.standard_normal(int(SR * d))
sweep = np.geomspace(300, 5000, len(n)) * np.sin(np.linspace(0, np.pi, len(n))) + 200
w = lowpass(n, sweep) - lowpass(n, sweep * 0.25)
save("whoosh", norm(w * np.sin(np.linspace(0, np.pi, len(n))) ** 2, 0.7))

tt = t(0.12)
f = np.geomspace(1200, 380, len(tt))
save("pop", norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 38), 0.6))

tt = t(1.6)
boom = np.sin(2 * np.pi * np.cumsum(np.geomspace(90, 38, len(tt))) / SR) * np.exp(-tt * 3.2)
boom += lowpass(rng.standard_normal(len(tt)), 400) * np.exp(-tt * 9) * 2
save("boom", norm(boom, 0.85))

tt = t(3.0)
th = lowpass(rng.standard_normal(len(tt)), np.geomspace(3000, 150, len(tt)))
th *= (np.exp(-tt * 1.4) + 0.6 * np.exp(-((tt - 0.35) ** 2) / 0.01))
save("thunder", norm(th, 0.9))

tt = t(10.0)
# soft rain (no harsh hiss above ~3.5 kHz) under a rolling wind; loops cleanly with 10 s fades in the reel
rain = lowpass(rng.standard_normal(len(tt)), 3500) - lowpass(rng.standard_normal(len(tt)), 900)
wind = lowpass(rng.standard_normal(len(tt)), 300 + 200 * np.sin(2 * np.pi * 0.17 * tt) ** 2)
save("storm", norm(rain * 0.25 + wind * 3.0, 0.7))

tt = t(1.2)
spl = lowpass(rng.standard_normal(len(tt)), np.geomspace(5000, 400, len(tt))) * np.exp(-tt * 4)
spl += np.sin(2 * np.pi * np.cumsum(np.geomspace(500, 120, len(tt))) / SR) * np.exp(-tt * 10) * 0.4
save("splash", norm(spl, 0.8))

tt = t(0.5)
gulp = np.sin(2 * np.pi * np.cumsum(140 + 90 * np.sin(2 * np.pi * 6 * tt)) / SR) * np.exp(-tt * 5)
save("gulp", norm(gulp, 0.8))

tt = t(0.07)
save("tick", norm(np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt * 90), 0.4))

tt = t(2.2)
sting = sum(np.sin(2 * np.pi * hz(m) * tt) for m in (62, 65, 69, 74)) * env(len(tt), 1.6, 0.4)
save("swell", norm(sting, 0.5))

# ---------- MUSIC BED (D minor, ~100 bpm, i-VI-III-VII) ----------
T = t(secs)
bpm = 100
beat = 60 / bpm
chords = [(50, 53, 57), (46, 50, 53), (53, 57, 60), (48, 52, 55)]  # Dm Bb F C
bar = beat * 4
music = np.zeros(len(T))
# pad
for k in range(int(secs / bar) + 1):
    c = chords[k % 4]
    s0 = int(k * bar * SR)
    seg = t(bar + 0.6)
    pad = sum(np.sin(2 * np.pi * hz(m) * seg) + 0.3 * np.sin(2 * np.pi * hz(m + 12) * seg + 0.3) for m in c)
    pad *= env(len(seg), 0.5, 0.6) * 0.06
    e = min(len(music), s0 + len(seg))
    music[s0:e] += pad[: e - s0]
    # bass
    bs = t(bar)
    b = np.sin(2 * np.pi * hz(c[0] - 12) * bs) * env(len(bs), 0.02, 0.3) * 0.12
    e = min(len(music), s0 + len(bs))
    music[s0:e] += b[: e - s0]
# plucked arpeggio (8ths) + soft kick on beats
pat = [0, 2, 1, 2, 0, 2, 1, 2]
for i in range(int(secs / (beat / 2))):
    st_ = i * beat / 2
    c = chords[int(st_ / bar) % 4]
    m = c[pat[i % 8] if pat[i % 8] < 3 else 0] + 12
    seg = t(0.6)
    pl = (np.sin(2 * np.pi * hz(m) * seg) + 0.4 * np.sin(4 * np.pi * hz(m) * seg)) * np.exp(-seg * 7) * 0.07
    s0 = int(st_ * SR)
    e = min(len(music), s0 + len(seg))
    music[s0:e] += pl[: e - s0]
    if i % 2 == 0:
        ks = t(0.25)
        kick = np.sin(2 * np.pi * np.cumsum(np.geomspace(110, 45, len(ks))) / SR) * np.exp(-ks * 18) * 0.18
        e = min(len(music), s0 + len(ks))
        music[s0:e] += kick[: e - s0]
music *= env(len(music), 0.05, 2.0)
save("music", norm(music, 0.8))
print("ok")
