"""Original score for "Jonah: Sent East, Ran West" (sound effects: earshot).

Everything is synthesised here (no samples), so the audio is fully owned and reproducible.

    python3 -m venv .venv && .venv/bin/pip install numpy scipy
    .venv/bin/python audio/compose.py          # writes public/audio/score.mp3

The score's sections follow the video timeline. TIMING below mirrors src/timeline.ts
(slot lengths and which beats are major); update both together.
"""

from __future__ import annotations

import json
import math
import os
import subprocess

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 48000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "audio")
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- timing (mirrors src/timeline.ts)
# Beat lengths follow the narration (src/narration.json), exactly as timeline.ts computes them.
FPS = 30
TRAVEL, SLOT, MAJOR_SLOT = 20, 108, 120
VO_LEAD, VO_GAP = 3, 17
MAJORS = {2, 5, 8, 10}  # Tarshish, the fish, the walk, the repentance (`major` in src/data.ts)
N_BEATS = 11
_VO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "narration.json")))


def _vo_frames(lid: str) -> int:
    return math.ceil(_VO.get(lid, {}).get("seconds", 0) * FPS)


OFFSET = max(84, 1 + _vo_frames("intro") + 4)  # INTRO_TAIL
OUTRO_FRAMES = max(240, 6 + _vo_frames("outro") + 45)  # TIMELINE_OFFSET


def _slot(i: int) -> int:
    base = max(MAJOR_SLOT if i in MAJORS else SLOT, VO_LEAD + _vo_frames(f"b{i:02d}") + VO_GAP)
    if i != 4:
        return base
    # the overboard beat runs until "swallowed" meets the swallow in the underwater shot (timeline.ts)
    deep_cut = VO_LEAD + _vo_frames("b04") + 5
    swallowed = VO_LEAD + round(_VO["b05"]["marks"]["swallowed"] * FPS)
    return max(base, deep_cut + round(4.85 * FPS) - swallowed)


def beat_births() -> list[float]:
    t, out = 0, []
    for i in range(N_BEATS):
        out.append((t + (10 if i == 0 else TRAVEL) + OFFSET) / FPS)
        t += _slot(i)
    return out


_LAST_START = sum(_slot(i) for i in range(N_BEATS - 1))
OUTRO_F = _LAST_START + _slot(N_BEATS - 1) + 20  # last beat's `next` = outro start (timeline frames)
TOTAL_FRAMES = OFFSET + OUTRO_F + OUTRO_FRAMES
TOTAL = TOTAL_FRAMES / FPS


BIRTH = beat_births()
OUTRO = (OFFSET + OUTRO_F) / FPS
# Sections follow the story (beat indices from src/data.ts)
_MARK_AND = _VO.get("b04", {}).get("marks", {}).get("and", 2.0)
STORM_T = BIRTH[3] + 40 / FPS  # the cut to the 3D storm (timeline.ts STORM_IN)
SPLASH_T = BIRTH[4] + (3 + round(_MARK_AND * FPS)) / FPS  # he hits the water
S_INTRO = (0.0, BIRTH[0])
S_CALL = (BIRTH[0], BIRTH[2])  # the call, Joppa
S_RUN = (BIRTH[2], BIRTH[3] + 0.6)  # running west across the sea
S_STORM = (BIRTH[3] + 0.6, SPLASH_T)  # the storm: a low drone under the storm's own sound
S_DEEP = (SPLASH_T, BIRTH[7])  # overboard, the fish, three days, dry land
S_AGAIN = (BIRTH[7], BIRTH[9])  # the second call, the walk east
S_NINEVEH = (BIRTH[9], OUTRO)  # Nineveh, and the city repents
S_OUTRO = (OUTRO, TOTAL)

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
def up(ch: list[str]) -> list[str]:
    return [n[:-1] + str(int(n[-1]) + 1) for n in ch]


def holy(pads, choirs, perc, lead, t0: float, t1: float, gain: float = 1.0, chord_offset: int = 0) -> None:
    """Hijaz colour (D Eb F# G A Bb C): pads, oud-like plucks, a maqsum-ish frame drum."""
    chords = [["D3", "F#3", "A3"], ["Eb3", "G3", "Bb3"], ["C3", "Eb3", "G3"], ["D3", "F#3", "A3"]]
    t, k = t0, 0
    while t < t1:
        d = min(BEAT * 8, t1 - t + 1.0)
        place(pads, pad(chords[(k + chord_offset) % 4], d + 1.2, cutoff=900 + 300 * k / 6), t, 0.34 * gain)
        k += 1
        t += BEAT * 8
    hijaz = ["D4", "Eb4", "F#4", "G4", "A4", "G4", "F#4", "Eb4", "D4", "A3", "D4", "F#4", "Eb4", "D4"]
    t, i = t0 + BEAT * 2, 0
    while t < t1 - 0.5:
        place(lead, pluck(hz(note(hijaz[i % len(hijaz)]))), t, 0.3 * gain, pan=0.25)
        i += 1
        t += BEAT * (1.5 if i % 3 == 0 else 1)
    pattern = ["doum", None, "tek", "tek", "doum", None, "tek", None]
    t, i = t0, 0
    while t < t1:
        kind = pattern[i % 8]
        if kind:
            grow = 0.6 + 0.4 * (t - t0) / (t1 - t0)
            place(perc, frame_drum(kind), t, 0.38 * grow * gain, pan=-0.2 if kind == "tek" else 0)
        i += 1
        t += BEAT / 2


def west(pads, choirs, perc, lead, t0: float, t1: float) -> None:
    """Rome and the Greek world: minor, choir + strings + taiko pulse."""
    chords = [["D3", "F3", "A3"], ["Bb2", "D3", "F3"], ["C3", "E3", "G3"], ["D3", "F3", "A3"],
              ["G2", "Bb2", "D3"], ["Bb2", "D3", "F3"], ["A2", "C#3", "E3"], ["D3", "F3", "A3"]]
    t, k = t0, 0
    while t < t1:
        d = min(BEAT * 4, t1 - t + 0.6)
        ch = chords[k % 8]
        place(pads, pad(ch, d + 1.0, cutoff=1500, attack=0.6, release=1.0), t, 0.85)
        place(choirs, choir(up(ch[:2]), d + 1.0, attack=0.8, release=1.2), t, 0.8)
        k += 1
        t += BEAT * 4
    t, i = t0, 0
    while t < t1:
        if i % 4 in (0, 3):
            place(perc, taiko(0.55 if i % 4 == 0 else 0.3), t, 0.85)
        i += 1
        t += BEAT


def africa(pads, choirs, perc, lead, t0: float, t1: float) -> None:
    """D major lift, standard 12/8 bell pattern + djembe."""
    chords = [["D3", "F#3", "A3"], ["G3", "B3", "D4"], ["B2", "D3", "F#3"], ["A2", "C#3", "E3"]]
    t, k = t0, 0
    while t < t1:
        d = min(BEAT * 4, t1 - t + 0.6)
        ch = chords[k % 4]
        place(pads, pad(ch, d + 0.8, cutoff=2400, attack=0.3, release=0.8), t, 0.8)
        place(choirs, choir(up(ch), d + 0.8, attack=0.4, release=1.0), t, 0.85)
        k += 1
        t += BEAT * 4
    bell_pattern = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1]
    djembe_pattern = ["bass", None, "tone", "tone", "slap", None, "bass", "tone", None, "slap", "tone", None]
    t, i = t0, 0
    while t < t1:
        if bell_pattern[i % 12]:
            place(perc, bell(), t, 0.35, pan=0.35)
        if djembe_pattern[i % 12]:
            place(perc, djembe(djembe_pattern[i % 12]), t, 0.8, pan=-0.25)
        i += 1
        t += BEAT / 3


def finale(pads, choirs, perc, lead, t0: float, t1: float) -> None:
    """Epic i-VI-III-VII: brass stabs, driving drums, shaker."""
    chords = [["D3", "F3", "A3"], ["Bb2", "D3", "F3"], ["F3", "A3", "C4"], ["C3", "E3", "G3"]]
    t, k = t0, 0
    while t < t1:
        d = min(BEAT * 4, t1 - t + 0.6)
        ch = chords[k % 4]
        place(pads, pad(ch, d + 0.8, cutoff=2000, attack=0.3, release=0.8), t, 0.8)
        place(choirs, choir(up(ch), d + 0.8, attack=0.4, release=1.0), t, 0.7)
        place(lead, brass(up(ch), BEAT * 1.5), t, 0.5)
        place(lead, brass(up(ch), BEAT * 0.9), t + BEAT * 2.5, 0.35)
        k += 1
        t += BEAT * 4
    t, i = t0, 0
    while t < t1:
        place(perc, taiko(0.6 if i % 2 == 0 else 0.35), t, 0.85)
        place(perc, shaker(), t + BEAT / 2, 0.8, pan=0.4)
        place(perc, shaker(), t, 0.5, pan=0.4)
        i += 1
        t += BEAT


def score() -> np.ndarray:
    mix = buf()
    pads, choirs, perc, lead = buf(), buf(), buf(), buf()
    parts = (pads, choirs, perc, lead)

    # Intro: drone + choir swell + riser into the commission
    place(pads, drone(hz(note("D2")), S_CALL[1] + 2), 0.0, 0.35)
    place(choirs, choir(["D4", "A4"], S_INTRO[1] + 1.5, attack=1.6, release=1.4), 0.0, 0.9)
    place(mix, noise_riser(1.6), S_INTRO[1] - 1.6, 0.12)

    holy(*parts, *S_CALL, gain=0.85)
    west(*parts, *S_RUN)
    # the storm: dark low drone and distant drums; the thunder and rain carry it
    sd = S_STORM[1] - S_STORM[0]
    place(pads, drone(hz(note("D1")), sd + 1.5), S_STORM[0], 0.55)
    place(choirs, choir(["D3", "A3"], sd + 1.0, attack=0.8, release=1.2), S_STORM[0], 0.45)
    t = S_STORM[0]
    while t < S_STORM[1] - 0.3:
        place(perc, taiko(0.5), t, 0.6)
        t += BEAT * 2
    # the deep: still, dark, suspended (D minor with an added 9th), a slow heartbeat
    dd = S_DEEP[1] - S_DEEP[0]
    place(pads, pad(["D3", "F3", "A3", "E4"], dd + 1.0, cutoff=700, attack=1.2, release=1.5), S_DEEP[0], 0.7)
    place(choirs, choir(["D4", "F4"], dd + 1.0, attack=1.8, release=1.8), S_DEEP[0], 0.55)
    place(pads, drone(hz(note("D2")), dd + 1.0), S_DEEP[0], 0.35)
    t = S_DEEP[0] + 1.0
    while t < S_DEEP[1] - 0.5:
        place(perc, frame_drum("doum"), t, 0.35)
        t += BEAT * 2
    holy(*parts, *S_AGAIN, chord_offset=1)
    finale(*parts, *S_NINEVEH)

    # Outro: full D major resolution
    od = S_OUTRO[1] - S_OUTRO[0]
    place(pads, pad(["D3", "F#3", "A3", "E4"], od, cutoff=2600, attack=0.4, release=3.0), S_OUTRO[0], 0.65)
    place(choirs, choir(["D4", "F#4", "A4", "D5"], od, attack=0.5, release=3.0), S_OUTRO[0], 0.8)
    place(pads, drone(hz(note("D2")), od), S_OUTRO[0], 0.35)
    place(perc, taiko(1.0), S_OUTRO[0], 0.9)

    mix += pads + choirs * 0.9 + perc * 0.8 + lead * 0.7
    mix = highpass(mix, 30)
    mix = reverb(mix, 2.8, 0.32)
    fade = np.ones(N)
    fade[-int(2.5 * SR):] = np.linspace(1, 0, int(2.5 * SR)) ** 1.5
    mix *= fade[:, None]
    mix /= np.max(np.abs(mix)) + 1e-9
    return np.tanh(mix * 1.4) / np.tanh(1.4) * 0.8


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
    write("score", score(), peak=0.8, mp3=True)
    print("total frames:", TOTAL_FRAMES)
    print("sections:", dict(intro=S_INTRO, call=S_CALL, run=S_RUN, storm=S_STORM, deep=S_DEEP, again=S_AGAIN, nineveh=S_NINEVEH, outro=S_OUTRO))
