"""The channel's own synthesised instruments (from jonah/audio/compose.py). No samples."""
from __future__ import annotations

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 48000
rng = np.random.default_rng(7)

def hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def note(name: str) -> int:
    names = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6,
             "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}
    return names[name[:-1]] + 12 * (int(name[-1]) + 1)


def env(n: int, a: float, r: float, curve: float = 1.0) -> np.ndarray:
    t = np.arange(n) / SR
    dur = n / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, (dur - t) / max(r, 1e-4))
    return np.clip(e, 0, 1) ** curve


def lowpass(x: np.ndarray, f: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, min(f, SR * 0.45), "low", fs=SR, output="sos"), x, axis=0)


def highpass(x: np.ndarray, f: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x, axis=0)


def bandpass(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, [lo, min(hi, SR * 0.45)], "band", fs=SR, output="sos"), x, axis=0)


def place(dst: np.ndarray, sig: np.ndarray, t: float, gain: float = 1.0, pan: float = 0.0) -> None:
    """Mix a mono or stereo signal into dst at time t (seconds)."""
    i = int(t * SR)
    if i >= len(dst):
        return
    if sig.ndim == 1:
        lg, rg = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * lg * 1.414, sig * rg * 1.414], axis=1)
    n = min(len(sig), len(dst) - i)
    dst[i:i + n] += sig[:n] * gain


def saw(f: float, n: int, detune_cents: float = 0.0, vibrato: float = 0.0) -> np.ndarray:
    t = np.arange(n) / SR
    ff = f * 2 ** (detune_cents / 1200) * (1 + vibrato * np.sin(2 * np.pi * 5.1 * t + rng.random() * 6))
    phase = np.cumsum(ff) / SR + rng.random()
    return 2 * (phase % 1.0) - 1


def reverb(x: np.ndarray, seconds: float = 2.8, wet: float = 0.3) -> np.ndarray:
    n = int(seconds * SR)
    t = np.arange(n) / SR
    decay = np.exp(-t * 6.9 / seconds)
    ir = np.stack([rng.standard_normal(n) * decay, rng.standard_normal(n) * decay], axis=1)
    ir = lowpass(ir, 6000)
    ir /= np.sqrt((ir ** 2).sum(axis=0))
    out = np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], axis=1)
    return x * (1 - wet) + out * wet


# ---------------------------------------------------------------- instruments
def pad(notes: list[str], dur: float, cutoff: float = 1400, attack: float = 1.2, release: float = 1.6) -> np.ndarray:
    n = int(dur * SR)
    out = np.zeros((n, 2))
    for k, nm in enumerate(notes):
        f = hz(note(nm))
        for d, side in ((-8, -0.6), (0, 0.0), (8, 0.6)):
            v = saw(f, n, d)
            v = lowpass(v, cutoff, 2)
            lg, rg = np.cos((side + 1) * np.pi / 4), np.sin((side + 1) * np.pi / 4)
            out[:, 0] += v * lg
            out[:, 1] += v * rg
    out *= env(n, attack, release)[:, None] / (len(notes) * 3)
    return out


FORMANTS_AH = [(730, 1.0), (1090, 0.32), (2440, 0.12)]


def choir(notes: list[str], dur: float, attack: float = 1.5, release: float = 2.0) -> np.ndarray:
    n = int(dur * SR)
    out = np.zeros((n, 2))
    for nm in notes:
        f = hz(note(nm))
        for voice in range(4):
            src = saw(f, n, rng.uniform(-12, 12), vibrato=0.004) + 0.05 * rng.standard_normal(n)
            v = sum(g * bandpass(src, fc * 0.78, fc * 1.25) for fc, g in FORMANTS_AH)
            pan = rng.uniform(-0.7, 0.7)
            out[:, 0] += v * np.cos((pan + 1) * np.pi / 4)
            out[:, 1] += v * np.sin((pan + 1) * np.pi / 4)
    out *= env(n, attack, release)[:, None] / (len(notes) * 4)
    return out * 2.2


def drone(f: float, dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    x *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.2 * t)
    return x * env(n, 2.0, 2.5)


def pluck(f: float, dur: float = 1.2, bright: float = 0.6) -> np.ndarray:
    """Karplus-Strong string (oud-like)."""
    n = int(dur * SR)
    period = int(SR / f)
    exc = np.zeros(n)
    exc[:period] = rng.uniform(-1, 1, period)
    exc = lowpass(exc, 1500 + 5000 * bright)
    a = np.zeros(period + 2)
    a[0] = 1
    a[period] = -0.497
    a[period + 1] = -0.497
    y = lfilter([1.0], a, exc)
    return y * env(n, 0.002, 0.3) * 0.6


def taiko(gain: float = 1.0) -> np.ndarray:
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    f = 45 + 55 * np.exp(-t * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
    skin = lowpass(rng.standard_normal(n), 900) * np.exp(-t * 30) * 0.6
    return (body + skin) * gain


def frame_drum(kind: str) -> np.ndarray:
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    if kind == "doum":
        f = 80 + 40 * np.exp(-t * 25)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) * 0.9
    x = bandpass(rng.standard_normal(n), 1800, 6000) * np.exp(-t * 55)
    return x * 0.5 + np.sin(2 * np.pi * 520 * t) * np.exp(-t * 60) * 0.25


def djembe(kind: str) -> np.ndarray:
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    if kind == "bass":
        f = 70 + 50 * np.exp(-t * 30)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    if kind == "tone":
        return (np.sin(2 * np.pi * 240 * t) * 0.7 + bandpass(rng.standard_normal(n), 300, 1500) * 0.4) * np.exp(-t * 18)
    return bandpass(rng.standard_normal(n), 1500, 7000) * np.exp(-t * 45) * 0.8  # slap


def bell(f: float = 820, dur: float = 0.5) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    parts = [(1, 1.0), (2.76, 0.4), (5.4, 0.18)]
    return sum(g * np.sin(2 * np.pi * f * m * t) for m, g in parts) * np.exp(-t * 9) * 0.5


def shaker() -> np.ndarray:
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    return highpass(rng.standard_normal(n), 6000) * np.minimum(1, t / 0.01) * np.exp(-t * 40) * 0.35


def brass(notes: list[str], dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for nm in notes:
        out += sum(saw(hz(note(nm)), n, d) for d in (-5, 5))
    # filter opens with the swell, a little like a horn section's "bwaah"
    cutoff_env = 500 + 2200 * np.minimum(1, t / 0.25) * np.exp(-t * 1.2)
    out = lowpass(out, 2200) * (cutoff_env / 2700)
    return out * env(n, 0.05, 0.6) / (len(notes) * 2)


def noise_riser(dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    out = np.zeros(n)
    steps = 24
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps
        fc = 400 * (12000 / 400) ** (k / steps)
        out[a:b] = bandpass(x, fc * 0.7, fc * 1.3)[a:b]
    return out * (t / dur) ** 2


