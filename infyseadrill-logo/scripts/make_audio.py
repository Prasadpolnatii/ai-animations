"""Synthesises the soundtrack (needs numpy). Beat times mirror src/timeline.ts."""
import pathlib
import wave

import numpy as np

SR, FPS, DUR = 44100, 30, 480 / 30
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))


def add(sig, frame, gain=1.0, pan=0.0):
    a = int(frame / FPS * SR)
    sig = sig[: N - a]
    mix[a : a + len(sig), 0] += sig * gain * (1 - max(pan, 0))
    mix[a : a + len(sig), 1] += sig * gain * (1 + min(pan, 0))


def env(frames, vals):
    return np.interp(t * FPS, frames, vals)


def noise(lo, hi):
    spec = np.fft.rfft(rng.standard_normal(N))
    fr = np.fft.rfftfreq(N, 1 / SR)
    spec *= 1 / (1 + (fr / hi) ** 4) * (fr**2 / (fr**2 + lo**2))
    x = np.fft.irfft(spec, N)
    return x / np.abs(x).max()


def tone(freq, dur, decay, harm=(1, 0.3, 0.1)):
    s = np.arange(int(dur * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * freq * (i + 1) * s) for i, a in enumerate(harm))
    return x * np.exp(-s / decay) * np.minimum(s / 0.004, 1)


# Pad: D major, thinning out under water and opening on the lockup
for fr, late in ((73.4, 0), (110, 0), (146.8, 0), (220, 0), (293.7, 1), (370, 1), (440, 1)):
    e = env([0, 30, 170, 240, 300, 392, 400, 440, 479], [0, 0.4, 0.5, 0.3, 0.5, 0.6, 1, 0.8, 0] if not late else [0, 0, 0, 0, 0, 0.1, 1, 0.8, 0])
    for ch, det in ((0, 0.997), (1, 1.003)):
        mix[:, ch] += 0.05 * e * (np.sin(2 * np.pi * fr * det * t) + 0.3 * np.sin(4 * np.pi * fr * det * t))

# Technology: data ticks, then the signal running to the rig
for i in range(26):
    add(tone([1174.7, 1480, 1760, 2349][rng.integers(4)], 0.12, 0.03), 6 + i * 3.2, 0.09, rng.uniform(-0.7, 0.7))
for i in range(12):
    add(tone(587 * 2 ** (i / 12), 0.15, 0.05), 100 + i * 5.5, 0.1, -0.6 + i * 0.1)
add(tone(1174.7, 0.8, 0.25), 166, 0.16)

# Ocean surf, then the drain
surf = noise(200, 1600)
mix += (surf * env([90, 135, 170, 200, 345, 370, 402, 430], [0, 0.22, 0.2, 0.05, 0.05, 0.42, 0.2, 0]))[:, None]
# Underwater rumble and drill grind
mix += (noise(30, 160) * env([170, 200, 242, 277, 279, 300], [0, 0.18, 0.4, 0.6, 0.1, 0]))[:, None]
grind = noise(300, 2400) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 17 * t)))
mix += (grind * env([174, 180, 240, 243, 277, 278], [0, 0.03, 0.05, 0.16, 0.22, 0]))[:, None]
# Sonar pings
for fr in (238, 254, 270):
    add(tone(880, 0.9, 0.22, (1,)), fr, 0.13, -0.4)


def boom(f0, f1, dur, decay):
    s = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-s / 0.06)) / SR) * np.exp(-s / decay)


add(boom(150, 42, 1.6, 0.4), 278, 0.7)
for i, fr in enumerate((587.3, 740, 880, 1174.7)):
    add(tone(fr, 1.2, 0.35), 279 + i * 2, 0.12)
# Star rising
s = np.arange(int(74 / FPS * SR)) / SR
p = s / s[-1]
add(np.sin(2 * np.pi * np.cumsum(180 * 2 ** (p * 2.6)) / SR) * p * (1 - p) * 4, 298, 0.09)
# Landing chord
add(boom(120, 55, 1.2, 0.28), 394, 0.6)
for i, fr in enumerate((587.3, 740, 880, 1174.7, 1480)):
    add(tone(fr, 2.6, 0.9), 394 + i * 0.8, 0.11, (i - 2) * 0.25)
add(tone(2349, 1.2, 0.4), 430, 0.05)

mix *= np.minimum(1, (DUR - t) / 0.5)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.4)
mix *= 0.84 / np.abs(mix).max()
out = pathlib.Path(__file__).parent.parent / "public" / "soundtrack.wav"
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
