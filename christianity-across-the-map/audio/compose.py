"""Original soundtrack + sound effects for "How Christianity Moved Across the Map".

Everything is synthesised here (no samples), so the audio is fully owned and reproducible.

    python3 -m venv .venv && .venv/bin/pip install numpy scipy
    .venv/bin/python audio/compose.py          # writes public/audio/*.mp3 / *.wav

The score's sections follow the video timeline. TIMING below mirrors src/timeline.ts
(slot lengths and which beats are major); update both together.
"""

from __future__ import annotations

import os
import subprocess
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 48000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "audio")
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- timing (mirrors src/timeline.ts)
FPS = 30
OFFSET = 84  # TIMELINE_OFFSET
TRAVEL, SLOT, MAJOR_SLOT = 20, 62, 84
MAJORS = {0, 5, 7, 9, 15, 19, 20}
N_BEATS = 21
TOTAL = 60.0


def beat_births() -> list[float]:
    t, out = 0, []
    for i in range(N_BEATS):
        out.append((t + (10 if i == 0 else TRAVEL) + OFFSET) / FPS)
        t += MAJOR_SLOT if i in MAJORS else SLOT
    return out


BIRTH = beat_births()
OUTRO = BIRTH[-1] + MAJOR_SLOT / FPS  # last beat's `next` = outro start (52.0 s)
# Sections (seconds)
S_INTRO = (0.0, BIRTH[0])
S_HOLY = (BIRTH[0], BIRTH[8])  # 33 .. 380
S_EUROPE = (BIRTH[8], BIRTH[15])  # 432 .. 1387 (incl. China and the Arab conquests)
S_GLOBAL = (BIRTH[15], BIRTH[19])  # 1492 .. 1784
S_AFRICA = (BIRTH[19], OUTRO)  # 1900 -> 2020, centre of gravity
S_OUTRO = (OUTRO, TOTAL)
ARAB = BIRTH[10]

BPM = 96
BEAT = 60 / BPM

# ---------------------------------------------------------------- helpers
N = int(TOTAL * SR)


def buf() -> np.ndarray:
    return np.zeros((N, 2))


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


# ---------------------------------------------------------------- score
def score() -> np.ndarray:
    mix = buf()
    pads, choirs, perc, lead = buf(), buf(), buf(), buf()

    # Intro: drone + choir swell + riser into the first beat
    place(pads, drone(hz(note("D2")), S_HOLY[1] + 2), 0.0, 0.35)
    place(choirs, choir(["D4", "A4"], S_INTRO[1] + 1.5, attack=1.6, release=1.4), 0.0, 0.9)
    place(mix, noise_riser(1.6), S_INTRO[1] - 1.6, 0.12)

    # Holy Land & Rome: Hijaz colour (D Eb F# G A Bb C), frame drum, oud plucks
    chords = [["D3", "F#3", "A3"], ["Eb3", "G3", "Bb3"], ["C3", "Eb3", "G3"], ["D3", "F#3", "A3"]]
    t, k = S_HOLY[0], 0
    while t < S_HOLY[1]:
        d = min(BEAT * 8, S_HOLY[1] - t + 1.0)
        place(pads, pad(chords[k % 4], d + 1.2, cutoff=900 + 300 * k / 6), t, 0.34)
        k += 1
        t += BEAT * 8
    hijaz = ["D4", "Eb4", "F#4", "G4", "A4", "G4", "F#4", "Eb4", "D4", "A3", "D4", "F#4", "Eb4", "D4"]
    t, i = S_HOLY[0] + BEAT * 4, 0
    while t < S_HOLY[1] - 0.5:
        place(lead, pluck(hz(note(hijaz[i % len(hijaz)]))), t, 0.3, pan=0.25)
        i += 1
        t += BEAT * (1.5 if i % 3 == 0 else 1)
    # maqsum-ish pulse: doum . tek tek doum . tek .
    pattern = ["doum", None, "tek", "tek", "doum", None, "tek", None]
    t, i = S_HOLY[0], 0
    while t < S_HOLY[1]:
        kind = pattern[i % 8]
        if kind:
            grow = 0.5 + 0.5 * (t - S_HOLY[0]) / (S_HOLY[1] - S_HOLY[0])
            place(perc, frame_drum(kind), t, 0.38 * grow, pan=-0.2 if kind == "tek" else 0)
        i += 1
        t += BEAT / 2

    # Europe & medieval world: minor, choir + strings + taiko pulse
    chords = [["D3", "F3", "A3"], ["Bb2", "D3", "F3"], ["C3", "E3", "G3"], ["D3", "F3", "A3"],
              ["G2", "Bb2", "D3"], ["Bb2", "D3", "F3"], ["A2", "C#3", "E3"], ["D3", "F3", "A3"]]
    t, k = S_EUROPE[0], 0
    while t < S_EUROPE[1]:
        d = min(BEAT * 4, S_EUROPE[1] - t + 0.6)
        ch = chords[k % 8]
        place(pads, pad(ch, d + 1.0, cutoff=1500, attack=0.6, release=1.0), t, 0.85)
        place(choirs, choir([n[:-1] + str(int(n[-1]) + 1) for n in ch[:2]], d + 1.0, attack=0.8, release=1.2), t, 0.8)
        k += 1
        t += BEAT * 4
    t, i = S_EUROPE[0], 0
    while t < S_EUROPE[1]:
        if i % 4 in (0, 3):
            place(perc, taiko(0.55 if i % 4 == 0 else 0.3), t, 0.85)
        i += 1
        t += BEAT
    # darker swell for the Arab conquests
    place(pads, pad(["D2", "Eb2", "A2"], 3.2, cutoff=500, attack=0.8, release=1.6), ARAB - 0.3, 0.6)

    # Global: epic i-VI-III-VII, brass stabs, driving drums, shaker
    chords = [["D3", "F3", "A3"], ["Bb2", "D3", "F3"], ["F3", "A3", "C4"], ["C3", "E3", "G3"]]
    t, k = S_GLOBAL[0], 0
    while t < S_GLOBAL[1]:
        d = min(BEAT * 4, S_GLOBAL[1] - t + 0.6)
        ch = chords[k % 4]
        place(pads, pad(ch, d + 0.8, cutoff=2000, attack=0.3, release=0.8), t, 0.8)
        place(choirs, choir([n[:-1] + str(int(n[-1]) + 1) for n in ch], d + 0.8, attack=0.4, release=1.0), t, 0.7)
        place(lead, brass([n[:-1] + str(int(n[-1]) + 1) for n in ch], BEAT * 1.5), t, 0.5)
        place(lead, brass([n[:-1] + str(int(n[-1]) + 1) for n in ch], BEAT * 0.9), t + BEAT * 2.5, 0.35)
        k += 1
        t += BEAT * 4
    t, i = S_GLOBAL[0], 0
    while t < S_GLOBAL[1]:
        place(perc, taiko(0.6 if i % 2 == 0 else 0.35), t, 0.85)
        place(perc, shaker(), t + BEAT / 2, 0.8, pan=0.4)
        place(perc, shaker(), t, 0.5, pan=0.4)
        i += 1
        t += BEAT

    # Africa: D major lift, 12/8 bell pattern + djembe
    chords = [["D3", "F#3", "A3"], ["G3", "B3", "D4"], ["B2", "D3", "F#3"], ["A2", "C#3", "E3"]]
    t, k = S_AFRICA[0], 0
    while t < S_AFRICA[1]:
        d = min(BEAT * 4, S_AFRICA[1] - t + 0.6)
        ch = chords[k % 4]
        place(pads, pad(ch, d + 0.8, cutoff=2400, attack=0.3, release=0.8), t, 0.8)
        place(choirs, choir([n[:-1] + str(int(n[-1]) + 1) for n in ch], d + 0.8, attack=0.4, release=1.0), t, 0.85)
        k += 1
        t += BEAT * 4
    bell_pattern = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1]  # standard 12/8 bell
    djembe_pattern = ["bass", None, "tone", "tone", "slap", None, "bass", "tone", None, "slap", "tone", None]
    step = BEAT / 3  # 12 pulses per 4-beat bar (12/8 feel)
    t, i = S_AFRICA[0], 0
    while t < S_AFRICA[1]:
        if bell_pattern[i % 12]:
            place(perc, bell(), t, 0.35, pan=0.35)
        if djembe_pattern[i % 12]:
            place(perc, djembe(djembe_pattern[i % 12]), t, 0.8, pan=-0.25)
        i += 1
        t += step

    # Outro: full D major resolution
    od = S_OUTRO[1] - S_OUTRO[0]
    place(pads, pad(["D3", "F#3", "A3", "E4"], od, cutoff=2600, attack=0.4, release=3.0), S_OUTRO[0], 0.65)
    place(choirs, choir(["D4", "F#4", "A4", "D5"], od, attack=0.5, release=3.0), S_OUTRO[0], 0.8)
    place(pads, drone(hz(note("D2")), od), S_OUTRO[0], 0.35)
    place(perc, taiko(1.0), S_OUTRO[0], 0.9)

    mix += pads + choirs * 0.9 + perc * 0.8 + lead * 0.7
    mix = highpass(mix, 30)
    mix = reverb(mix, 2.8, 0.32)
    # gentle end fade + soft limiter
    fade = np.ones(N)
    fade[-int(2.5 * SR):] = np.linspace(1, 0, int(2.5 * SR)) ** 1.5
    mix *= fade[:, None]
    mix /= np.max(np.abs(mix)) + 1e-9
    return np.tanh(mix * 1.4) / np.tanh(1.4) * 0.8


# ---------------------------------------------------------------- sound effects
def sfx_whoosh(variant: int) -> np.ndarray:
    """Camera-flight whoosh. Variants differ in sweep range, peak position, length and pan
    direction so 17 flights in a row never sound identical."""
    r = np.random.default_rng(100 + variant)
    lo = 380 + 90 * variant  # Hz at the edges of the sweep
    hi = 2600 + 450 * ((variant * 3) % 4)  # Hz at the peak
    peak = 0.42 + 0.06 * variant  # where in the sweep it peaks (0..1)
    dur = 0.8 + 0.07 * variant
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = r.standard_normal(n)
    out = np.zeros(n)
    steps = 30
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps
        p = k / steps
        shape = np.sin(np.pi * min(1.0, p / (2 * peak))) if p < peak else np.sin(np.pi * (0.5 + 0.5 * (p - peak) / (1 - peak)))
        fc = lo + (hi - lo) * max(0.0, shape)
        out[a:b] = bandpass(x, fc * 0.65, fc * 1.35)[a:b]
    out = lowpass(out, 5500)  # take the hiss off the top
    e = np.sin(np.pi * t / dur) ** 2
    sweep = 0.6 if variant % 2 == 0 else -0.6
    pan = np.linspace(-sweep, sweep, n)
    return np.stack([out * e * np.cos((pan + 1) * np.pi / 4), out * e * np.sin((pan + 1) * np.pi / 4)], axis=1)


def sfx_chime() -> np.ndarray:
    """Soft, warm bell for turning points (no sharp high 'ding')."""
    dur = 2.4
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(69)  # A4: lower and rounder than the old D5-B5 chimes
    x = sum(g * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, g, d in [(1, 1, 1.6), (2, 0.22, 2.6), (3.01, 0.06, 4.0)])
    x *= np.minimum(1, t / 0.012)  # gentle attack, no click
    x = lowpass(x, 1800)
    return reverb(np.stack([x, x], axis=1), 2.0, 0.4)


def sfx_boom() -> np.ndarray:
    n = int(2.2 * SR)
    t = np.arange(n) / SR
    f = 38 + 70 * np.exp(-t * 9)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8)
    hit = lowpass(rng.standard_normal(n), 1200) * np.exp(-t * 14) * 0.5
    x = sub + hit
    return reverb(np.stack([x, x], axis=1), 2.5, 0.25)


def sfx_pop() -> np.ndarray:
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    f = 500 + 900 * (1 - np.exp(-t * 40))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22)
    return np.stack([x, x], axis=1)


def sfx_riser() -> np.ndarray:
    x = noise_riser(1.8)
    return reverb(np.stack([x, x], axis=1), 1.2, 0.3)


# ---------------------------------------------------------------- write
def write(name: str, x: np.ndarray, peak: float = 0.89, mp3: bool = False) -> None:
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    path = os.path.join(OUT, name + ".wav")
    wavfile.write(path, SR, (x * 32767).astype(np.int16))
    if mp3:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-b:a", "192k", path[:-4] + ".mp3"], check=True)
        os.remove(path)
    print("wrote", name)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if "--sfx-only" not in sys.argv:
        write("score", score(), peak=0.8, mp3=True)
    for v in range(4):
        write(f"whoosh-{v}", sfx_whoosh(v), 0.8)
    write("chime", sfx_chime(), 0.6)
    write("boom", sfx_boom(), 0.95)
    write("pop", sfx_pop(), 0.7)
    write("riser", sfx_riser(), 0.7)
    print("sections:", dict(intro=S_INTRO, holy=S_HOLY, europe=S_EUROPE, glob=S_GLOBAL, africa=S_AFRICA, outro=S_OUTRO))
