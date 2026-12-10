"""Original score + sound design for the v2 proof, synthesized here (no samples, so no licence questions),
then mixed under the locked narration to -14 LUFS integrated, -1.5 dBTP.

Everything is driven by src/v2/proofCut.json (the same cut the picture uses):
  segments -> which master-narration spans play where; pause -> picture-only breath
  sfx      -> [t, type, gain_dB, (dur)]
  music    -> mood sections (night, tension, chase, reveal, swell, theme, scroll, empire, match)

Score idea: D Hijaz (D Eb F# G A Bb C), the Levantine mode: a plucked oud-like line (Karplus-Strong),
low drone, detuned-saw pads, frame drum, cinematic booms and risers. The music ducks under the voice.

usage (from video/):
  python3 tools/make_proof_audio.py MASTER.wav OUT_DIR [CUT_JSON] [--bgm FILE_OR_DIR] [--bgm-level -18] [--synth-score]

DEFAULT MIX = narration + sound effects only (no music), -14.0 LUFS integrated, <= -1.5 dBTP.
  --bgm FILE        add a music bed (any format ffmpeg reads): resampled to 48 kHz stereo, trimmed to the cut
                    (looped only if it is shorter), 2 s fade in / 3 s fade out, ducked under the voice (about
                    -9.6 dB while he speaks), lifted ~1.5 dB through each picture-only chapter pause, and set
                    --bgm-level LU relative to the narration (default -18). Then the whole mix is re-normalised.
  --bgm DIR         same, picking DIR/<cut id>.{wav,flac,mp3,m4a}; tools/make_bgm_bed.py writes these to
                    audio/bgm/beds/ (proof, b1, b2, b3) from the 12 bespoke tracks, never looped
  --synth-score     the earlier synthesized Hijaz score (kept for reference only; off by default)
Writes OUT_DIR/proof_mix.wav (the mix), stem_sfx.wav, and stem_music.wav when there is music.
"""
import json
import math
import os
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import butter, oaconvolve, sosfilt

SR = 48000
ARGS = [a for a in sys.argv[1:]]
def _flag(name, default=None, has_value=True):
    if name not in ARGS:
        return default
    i = ARGS.index(name)
    v = ARGS[i + 1] if has_value else True
    del ARGS[i:i + (2 if has_value else 1)]
    return v
BGM = _flag("--bgm")
BGM_LEVEL = float(_flag("--bgm-level", "-18"))
SYNTH_SCORE = bool(_flag("--synth-score", False, has_value=False))
SFX_REF = _flag("--sfx-ref-cut")           # level the effects against this (earlier) cue list's bus ...
SFX_TRIM = float(_flag("--sfx-trim-db", "0"))  # ... minus this many dB, instead of normalising the new bus
sys.argv = [sys.argv[0]] + ARGS
CUT = json.load(open(sys.argv[3] if len(sys.argv) > 3 else "src/v2/proofCut.json"))
BATCH = "id" in CUT
WORDS = json.load(open("../audio/master/words.json"))
WORDS = WORDS["words"] if isinstance(WORDS, dict) else WORDS
MASTER, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
DUR = CUT["duration"]
N = int(DUR * SR)
rng = np.random.default_rng(1869)

# ───────────────────────── helpers ─────────────────────────
def t2i(t):
    return int(round(t * SR))

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)

def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)

def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)

def env_adsr(n, a, d, s, r):
    e = np.ones(n) * s
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    A = min(A, n); e[:A] = np.linspace(0, 1, A)
    D = min(D, max(0, n - A)); e[A:A + D] = np.linspace(1, s, D)
    R = min(R, n); e[n - R:] *= np.linspace(1, 0, R)
    return e

def place(bus, sig, t, pan=0.0, gain=1.0):
    """Add mono or stereo `sig` into stereo `bus` at time t, equal-power pan (-1..1)."""
    i = t2i(t)
    if i >= len(bus):
        return
    if sig.ndim == 1:
        L = math.cos((pan + 1) * math.pi / 4)
        R = math.sin((pan + 1) * math.pi / 4)
        sig = np.stack([sig * L, sig * R], 1)
    j = min(len(bus), i + len(sig))
    if i < 0:
        sig = sig[-i:]; i = 0
    bus[i:j] += gain * sig[: j - i]

def db(g):
    return 10 ** (g / 20)

def noise(n):
    return rng.standard_normal(n)

# reverb: decaying stereo noise IR
def make_ir(sec, decay):
    n = int(sec * SR)
    t = np.arange(n) / SR
    e = np.exp(-t / decay)
    ir = np.stack([lp(noise(n), 6000) * e, lp(noise(n), 6000) * e], 1)
    ir[: int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))[:, None]
    return ir / np.sqrt((ir ** 2).sum(0))

IR_HALL = make_ir(3.2, 0.9)
IR_ROOM = make_ir(1.2, 0.3)

def reverb(x, ir, wet):
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    out = x * (1 - wet)
    for c in range(2):  # one channel at a time, overlap-add: a 31-min film fits in memory
        out[:, c] += oaconvolve(x[:, c], ir[:, c].astype(x.dtype))[: len(x)] * (wet * 2.2)
    return out

# ───────────────────────── instruments ─────────────────────────
NOTE = {"D2": 73.42, "A2": 110.0, "Bb2": 116.54, "C3": 130.81, "D3": 146.83, "Eb3": 155.56, "F#3": 185.0, "G3": 196.0, "A3": 220.0,
        "Bb3": 233.08, "C4": 261.63, "D4": 293.66, "Eb4": 311.13, "F#4": 369.99, "G4": 392.0, "A4": 440.0, "Bb4": 466.16, "D5": 587.33,
        "F#5": 739.99, "A5": 880.0, "D6": 1174.66, "A6": 1760.0}

def pluck(freq, dur=2.2, bright=0.5, decay=0.996):
    """Karplus-Strong string, a little body resonance: reads as an oud/lute."""
    n = int(dur * SR)
    p = int(SR / freq)
    buf = noise(p) * 0.5
    buf = lp(buf, 1500 + 5000 * bright)
    out = np.zeros(n)
    for k in range(n):
        out[k] = buf[k % p]
        buf[k % p] = decay * 0.5 * (buf[k % p] + buf[(k + 1) % p])
    out = bp(out, 90, 5000) + 0.6 * bp(out, freq * 0.9, freq * 1.3, 1)
    out *= env_adsr(n, 0.002, 0.05, 1, 0.3)
    return out / (np.abs(out).max() + 1e-9)

PLUCK_CACHE = {}

def pl(note, dur=2.2, bright=0.5):
    k = (note, round(dur, 2), round(bright, 2))
    if k not in PLUCK_CACHE:
        PLUCK_CACHE[k] = pluck(NOTE[note], dur, bright)
    return PLUCK_CACHE[k]

def pad(notes, dur, a=1.5, r=2.0, cutoff=1400, detune=0.006):
    n = int(dur * SR)
    t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    for nm in notes:
        f = NOTE[nm]
        for k, d in enumerate((-detune, 0, detune)):
            ph = rng.random()
            saw = 2 * ((t * f * (1 + d) + ph) % 1) - 1
            if k == 0: L += saw
            elif k == 2: R += saw
            else: L += 0.7 * saw; R += 0.7 * saw
    sig = np.stack([lp(L, cutoff, 4), lp(R, cutoff, 4)], 1)
    sig *= env_adsr(n, a, 0.1, 1, r)[:, None]
    return sig / (np.abs(sig).max() + 1e-9)

def drone(dur, root="D2", cutoff=500):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = NOTE[root]
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t)
    x = np.sin(2 * np.pi * f * t) + 0.35 * (2 * ((t * f) % 1) - 1) + 0.25 * np.sin(2 * np.pi * f * 1.5 * t)
    x = lp(x, cutoff * (0.7 + 0.6 * lfo.mean()), 2) * (0.75 + 0.25 * lfo)
    x *= env_adsr(n, 2.0, 0.1, 1, 2.5)
    return x / (np.abs(x).max() + 1e-9)

def frame_drum(vel=1.0, low=True):
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    f = (68 if low else 140) * np.exp(-t * 6) + (42 if low else 90)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (7 if low else 14))
    slap = bp(noise(n), 300, 2500) * np.exp(-t * 60) * 0.5
    return vel * (body + slap)

def boom(dur=3.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 58 * np.exp(-t * 1.2) + 26
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.4)
    rumble = lp(noise(n), 180, 4) * np.exp(-t * 2.2) * 0.8
    attack = bp(noise(n), 80, 1200) * np.exp(-t * 30) * 0.6
    return sub + rumble + attack

def riser(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = noise(n)
    out = np.zeros(n)
    step = int(0.05 * SR)
    for i in range(0, n, step):
        p = i / n
        lo = 300 + 3500 * p ** 2
        seg = bp(x[i:i + step + 2000], lo, lo * 2.2)[: min(step, n - i)]
        out[i:i + len(seg)] = seg
    tone = np.sin(2 * np.pi * np.cumsum(110 + 330 * (t / dur) ** 2) / SR) * 0.25
    return (out + tone) * (t / dur) ** 2.2

def whoosh(dur=0.7):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = noise(n)
    out = np.zeros(n)
    step = int(0.02 * SR)
    for i in range(0, n, step):
        p = i / n
        c = 2400 * (1 - p) + 350
        seg = bp(x[i:i + step + 1500], c * 0.6, c * 1.6)[: min(step, n - i)]
        out[i:i + len(seg)] = seg
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    s = out * e
    pan = np.linspace(-0.7, 0.7, n)
    return np.stack([s * np.cos((pan + 1) * np.pi / 4), s * np.sin((pan + 1) * np.pi / 4)], 1)

def crackle(dur, rate=25, lo=1800, hi=9000):
    n = int(dur * SR)
    x = np.zeros(n)
    k = rng.poisson(rate * dur)
    for p in rng.integers(0, n - 400, k):
        g = rng.random() ** 2
        L = int(rng.integers(40, 400))
        x[p:p + L] += g * noise(L) * np.exp(-np.arange(L) / (L / 5))
    return bp(x, lo, hi)

def fire_bed(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    roar = lp(noise(n), 380, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.31 * t) * np.sin(2 * np.pi * 0.13 * t))
    x = 0.5 * roar + 1.4 * crackle(dur, 22)
    return x * env_adsr(n, 0.8, 0.1, 1, 1.2)

def wind_bed(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    L = lp(noise(n), 520, 2) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.05 * t + 1))
    R = lp(noise(n), 520, 2) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.043 * t))
    return np.stack([L, R], 1) * env_adsr(n, 3, 0.1, 1, 3)[:, None]

def steam(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = hp(noise(n), 2800, 2) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t))
    sizzle = crackle(dur, 120, 3000, 12000) * 0.8
    return (x + sizzle) * env_adsr(n, 0.05, 0.3, 0.7, 1.0)

def crack():
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    snap = bp(noise(n), 900, 5000) * np.exp(-t * 35)
    thump = lp(noise(n), 160) * np.exp(-t * 9) * 1.5
    return snap * 1.3 + thump + crackle(0.9, 60, 1500, 7000) * np.exp(-t * 4)

def shatter():
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for p in (rng.random(70) ** 1.8 * (n - 3000)).astype(int):
        L = int(rng.integers(80, 900))
        x[p:p + L] += rng.random() * bp(noise(L), 1200, 7000) * np.exp(-np.arange(L) / (L / 4))
    return x * 1.6 + boom(1.4)[:n] * 0.5 + bp(noise(n), 200, 3000) * np.exp(-t * 6) * 0.6

def hit(soft=False):
    b = boom(1.6 if not soft else 1.0) * (0.9 if not soft else 0.45)
    d = frame_drum(1.0)
    n = len(b)
    d = np.pad(d, (0, n - len(d)))
    return b + d * (0.8 if not soft else 0.6)

def glitch():
    n = int(0.36 * SR)
    x = bp(noise(n), 500, 7000)
    gate = np.repeat(rng.random(n // 1200 + 1) > 0.45, 1200)[:n]
    return x * gate * np.exp(-np.arange(n) / SR * 4)

def paper_slide():
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    return bp(noise(n), 700, 3200) * np.sin(np.pi * t / 0.5) ** 2 * 0.8

def tear():
    n = int(0.75 * SR)
    t = np.arange(n) / SR
    grains = crackle(0.75, 420, 900, 6500) * 2.2
    rip = bp(noise(n), 300, 1800) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 23 * t)))
    return (grains + 0.6 * rip) * env_adsr(n, 0.01, 0.1, 0.9, 0.25)

def dab():
    n = int(0.2 * SR)
    t = np.arange(n) / SR
    return lp(noise(n), 350) * np.exp(-t * 28) * 2 + bp(noise(n), 2000, 6000) * np.exp(-t * 80) * 0.3

def run(dur):
    out = np.zeros(int(dur * SR))
    t = 0.0
    while t < dur - 0.2:
        i = t2i(t)
        st = lp(noise(int(0.12 * SR)), 250) * np.exp(-np.arange(int(0.12 * SR)) / SR * 30) * 2.2
        gr = crackle(0.12, 300, 1500, 6000) * 0.9
        seg = st + gr
        out[i:i + len(seg)] += seg[: len(out) - i]
        t += 0.27 + rng.random() * 0.04
    return out

def scratch():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    return bp(noise(n), 2000, 6500) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * t)) * np.exp(-t * 6)

def stamp():
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    return lp(noise(n), 220) * np.exp(-t * 16) * 2.5 + bp(noise(n), 800, 4000) * np.exp(-t * 50) * 0.8 + boom(0.9) * 0.4

def shimmer(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * NOTE[k] * t + rng.random() * 6) for k in ("D6", "A6", "F#5")) / 3
    return x * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * t)) * env_adsr(n, 0.3, 0.2, 0.8, 0.8)

def rustle(dur):
    """Parchment handled: dry crackle with two or three soft swells."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    sw = sum(np.exp(-((t - c) / (0.18 + 0.1 * rng.random())) ** 2) for c in np.linspace(0.15, dur - 0.25, max(2, int(dur / 0.6))))
    return (crackle(dur, 70, 1400, 7000) * 0.7 + bp(noise(n), 2500, 8000) * 0.25) * (0.25 + sw) * env_adsr(n, 0.05, 0.1, 1.0, 0.3)

def stone():
    """A block of limestone set down: low knock, a little grit."""
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    knock = lp(noise(n), 160) * np.exp(-t * 22) * 3.0 + np.sin(2 * np.pi * 62 * t) * np.exp(-t * 9) * 0.6
    grit = bp(noise(n), 700, 3200) * np.exp(-t * 14) * 0.45 * (0.6 + 0.4 * (rng.random(n) > 0.7))
    return knock + grit

def clock(dur):
    """Restrained clock: soft tick/tock once a second over a low heartbeat-like pulse."""
    n = int(dur * SR)
    out = np.zeros(n)
    m = int(0.06 * SR)
    tt = np.arange(m) / SR
    for i, c in enumerate(np.arange(0.05, dur - 0.05, 1.0)):
        f0 = 2600 if i % 2 == 0 else 1900
        tk = bp(noise(m), f0 * 0.8, f0 * 1.25) * np.exp(-tt * 90) + np.sin(2 * np.pi * f0 * 0.5 * tt) * np.exp(-tt * 120) * 0.3
        j = int(c * SR)
        out[j:j + m] += tk[: n - j]
        pm = min(int(0.4 * SR), n - j)
        tp = np.arange(pm) / SR
        out[j:j + pm] += np.sin(2 * np.pi * 52 * tp) * np.exp(-tp * 11) * 0.35
    return out * env_adsr(n, 0.4, 0.1, 1.0, 0.6)

# ── soft texture pool (v2 effects): quiet, natural, each instance pitch/EQ-varied by vary() at placement
def _hann_bump(n, centre, width):
    t = np.arange(n) / SR
    return np.exp(-((t - centre) / width) ** 2)

def tx_parchment(d):
    """gentle parchment brush"""
    d = max(0.7, min(d, 1.2)); n = int(d * SR)
    grain = 0.7 + 0.3 * lp(noise(n), 25) / 0.05
    return bp(noise(n), 1800, 7000) * _hann_bump(n, 0.38 * d, 0.22 * d) * np.clip(grain, 0.2, 1.6)

def tx_scroll(d):
    """soft cloth / scroll turn"""
    d = max(0.8, min(d, 1.3)); n = int(d * SR)
    body = bp(noise(n), 400, 2800) * (_hann_bump(n, 0.25 * d, 0.12 * d) + 0.8 * _hann_bump(n, 0.62 * d, 0.16 * d))
    t = np.arange(n) / SR
    return body + 0.25 * np.sin(2 * np.pi * 120 * t) * _hann_bump(n, 0.62 * d, 0.05)

def tx_stone(d):
    """muted stone / ceramic tap"""
    n = int(0.55 * SR); t = np.arange(n) / SR; f0 = rng.uniform(520, 760)
    ring = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * k) for a, m, k in ((0.5, 1.0, 26), (0.25, 2.32, 38), (0.12, 4.1, 55)))
    click = lp(noise(n), 3000) * np.exp(-t * 300) * 0.6
    thump = np.sin(2 * np.pi * 90 * t) * np.exp(-t * 18) * 0.5
    return ring + click + thump

def tx_air(d):
    """subtle low air swell"""
    d = max(1.4, min(d, 2.6)); n = int(d * SR)
    return hp(lp(noise(n), 380), 55) * _hann_bump(n, 0.5 * d, 0.3 * d)

def tx_wood(d):
    """soft wooden / archive thud"""
    n = int(0.6 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * rng.uniform(135, 170) * t) * np.exp(-t * 14) + bp(noise(n), 300, 1200) * np.exp(-t * 35) * 0.5
            + np.sin(2 * np.pi * 380 * t) * np.exp(-t * 30) * 0.12)

def tx_stylus(d):
    """delicate quill / stylus scratch"""
    n = int(0.9 * SR); out = np.zeros(n); t0 = 0.05
    for _ in range(int(rng.integers(3, 5))):
        m = int(rng.uniform(0.06, 0.12) * SR); i = int(t0 * SR)
        if i + m >= n:
            break
        out[i:i + m] += bp(noise(m), 2500, 7000) * np.hanning(m) * rng.uniform(0.6, 1.0)
        t0 += m / SR + rng.uniform(0.04, 0.12)
    return out

def tx_linen(d):
    """soft linen / cloth rub"""
    d = max(0.8, min(d, 1.4)); n = int(d * SR); t = np.arange(n) / SR
    return bp(noise(n), 600, 3000) * (0.6 + 0.4 * np.sin(2 * np.pi * rng.uniform(3, 5) * t)) * np.hanning(n)

def click(d):
    """a crisp UI / mouse click: press then release, ~70 ms apart"""
    n = int(0.25 * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for c, g in ((0.0, 1.0), (0.07, 0.6)):
        i = int(c * SR); m = int(0.03 * SR); tt = t[:m]
        out[i:i + m] += g * (hp(noise(m), 2500) * np.exp(-tt * 900) + np.sin(2 * np.pi * 3100 * tt) * np.exp(-tt * 400) * 0.5)
    return out

TEXTURES = {"tx_parchment": tx_parchment, "tx_scroll": tx_scroll, "tx_stone": tx_stone, "tx_air": tx_air, "tx_wood": tx_wood, "tx_stylus": tx_stylus, "tx_linen": tx_linen}

def vary(sig, cents, tilt=True):
    """per-instance pitch (resample by up to +/- cents) and a gentle random high-frequency tilt"""
    f = 2 ** (rng.uniform(-cents, cents) / 1200)
    out = np.interp(np.arange(int(len(sig) / f)) * f, np.arange(len(sig)), sig)
    if tilt:
        w = rng.uniform(0.2, 0.6)
        out = lp(out, rng.uniform(3500, 9000)) * w + out * (1 - w)
    return out

SFX = {
    **{k: (lambda d, fn=fn: fn(d)) for k, fn in TEXTURES.items()},
    "click": lambda d: click(d),
    "rustle": lambda d: rustle(d), "stone": lambda d: stone(), "clock": lambda d: clock(d),
    "fire_bed": lambda d: fire_bed(d), "wind_bed": lambda d: wind_bed(d), "lantern_bed": lambda d: crackle(d, 8, 2500, 9000) * 0.8 + lp(noise(int(d * SR)), 300) * 0.15,
    "whoosh": lambda d: whoosh(), "riser": lambda d: riser(d), "steam": lambda d: steam(d), "crack": lambda d: crack(),
    "shatter": lambda d: shatter(), "boom": lambda d: boom(3.4), "hit": lambda d: hit(), "hit_soft": lambda d: hit(True),
    "glitch": lambda d: glitch(), "paper_slide": lambda d: paper_slide(), "tear": lambda d: tear(), "dab": lambda d: dab(),
    "run": lambda d: run(d), "scratch": lambda d: scratch(), "stamp": lambda d: stamp(), "shimmer": lambda d: shimmer(d),
}

# ───────────────────────── voice ─────────────────────────
master, msr = sf.read(MASTER, dtype="float32")
assert msr == SR
if master.ndim > 1:
    master = master.mean(1)
voice = np.zeros(N, np.float32)
for seg in CUT["segments"]:
    m0, m1 = seg["master"]
    a = master[t2i(m0):t2i(m1)].copy()
    f = int(0.012 * SR)  # tiny fades at the splice points (they sit in word gaps)
    a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    i = t2i(seg["at"])
    voice[i:i + len(a)] += a[: N - i]

def proof_t(m):
    for seg in CUT["segments"]:
        m0, m1 = seg["master"]
        if m0 <= m < m1:
            return seg["at"] + (m - m0)
    return None

# speech envelope (for ducking): words mapped into proof time, 0.12 s attack / 0.5 s release
speech = np.zeros(N, np.float32)
for w in WORDS:
    a, b = proof_t(w["t0"]), proof_t(min(w["t1"], w["t0"] + 2))
    if a is None or b is None:
        continue
    speech[t2i(a - 0.08):t2i(b + 0.15)] = 1
k_a, k_r = int(0.12 * SR), int(0.5 * SR)
sm = np.zeros(N, np.float32)
lvl = 0.0
step = 240
for i in range(0, N, step):
    tgt = speech[i:i + step].max()
    lvl += (tgt - lvl) * (step / (k_a if tgt > lvl else k_r))
    sm[i:i + step] = lvl
del speech
duck = (1 - 0.62 * sm) if SYNTH_SCORE else None  # synth score only: music sits ~8 dB lower under the voice

# ───────────────────────── score ─────────────────────────
mus = np.zeros((N, 2), np.float32) if SYNTH_SCORE else None
moods = {m["mood"]: (m["from"], m["to"]) for m in CUT["music"]}

def ostinato(t0, t1, bpm, notes, gain, bright=0.45, swing=0.0, every=1):
    beat = 60 / bpm / 2  # eighth notes
    t, k = t0, 0
    while t < t1 - 0.05:
        if k % every == 0:
            nt = notes[k % len(notes)]
            if nt:
                place(mus, pl(nt, 1.8, bright), t + (swing * beat if k % 2 else 0), pan=rng.uniform(-0.35, 0.35), gain=gain * (1.0 if k % 4 == 0 else 0.72))
        t += beat
        k += 1

def drums(t0, t1, bpm, pattern, gain):
    beat = 60 / bpm / 2
    t, k = t0, 0
    while t < t1 - 0.05:
        v = pattern[k % len(pattern)]
        if v:
            place(mus, frame_drum(v, low=v > 0.6), t, pan=0, gain=gain)
        t += beat
        k += 1

HIJAZ = ["D3", "Eb3", "F#3", "G3", "A3", "G3", "F#3", "Eb3"]
RIFF = ["D3", None, "D3", "Eb3", "F#3", None, "Eb3", None, "D3", None, "A2", None, "Bb2", "A2", None, None]

def section(a, b, mood, k):
    """One mood section, generic (for batch cuts). Every section breathes in/out at its edges."""
    d = b - a
    if d < 0.4:
        return
    if mood == "swell":
        place(mus, pad(["D3", "F#3", "A3", "D4", "F#4", "A4"], d + 1.2, a=0.4, r=1.8, cutoff=2600), a - 0.05, gain=db(-6))
        place(mus, drone(d + 1.5, "D2", 800), a, gain=db(-5))
        for i, nt in enumerate(["D5", "A4", "F#5", "D5"]):
            place(mus, pl(nt, 2.4, 0.7), a + 0.4 + i * 0.6, pan=rng.uniform(-0.5, 0.5), gain=db(-9))
    elif mood == "night":
        place(mus, drone(d + 2, "D2", 500), a, gain=db(-6))
        place(mus, pad(["D3", "A3"], d + 1.5, a=3, cutoff=700), a, gain=db(-16))
        t = a + 0.8
        while t < b - 0.5:
            place(mus, pl(["D4", "A3", "Eb4", "D4", "F#4", "Eb4"][int(t * 7) % 6], 2.4, 0.35), t, pan=rng.uniform(-0.4, 0.4), gain=db(-11))
            t += 1.6 + rng.random() * 0.8
    elif mood == "tension":
        place(mus, drone(d + 1, "D2", 700), a, gain=db(-5))
        place(mus, pad(["D3", "Eb3", "A3"], d + 0.5, a=2.5, r=0.6, cutoff=1100), a, gain=db(-12))
        drums(a, b, 104, [1, 0, 0, 0.5, 1, 0, 0.5, 0], db(-10))
    elif mood == "chase":
        place(mus, drone(d + 1.5, "D2", 600), a, gain=db(-8))
        ostinato(a + 0.3, b, 96, RIFF, db(-11), 0.55)
        drums(a + 0.3, b, 96, [1, 0, 0, 0.45, 0, 0.45, 0.8, 0], db(-11))
    elif mood == "reveal":
        place(mus, pad(["D3", "F#3", "A3", "D4"], d + 1.0, a=2.0, r=1.2, cutoff=1600), a, gain=db(-13))
        place(mus, drone(d + 1, "D2", 500), a, gain=db(-9))
        ostinato(a + 0.5, b, 84, ["A4", None, "F#4", None, "G4", None, "F#4", "Eb4", "D4", None, None, None], db(-13), 0.6)
    elif mood == "theme":
        place(mus, drone(d + 1.5, "D2", 450), a, gain=db(-9))
        chords = [["D3", "A3"], ["Bb2", "F#3", "D4"], ["C3", "G3", "Eb4"], ["D3", "A3", "D4"]]
        i = 0
        while a + i * 3.1 < b:
            place(mus, pad(chords[i % 4], min(3.4, b - a - i * 3.1 + 1.2), a=1.0, r=1.0, cutoff=1300), a + i * 3.1, gain=db(-17))
            i += 1
        ostinato(a + 0.3, b - 0.3, 88, HIJAZ, db(-15), 0.45)
        drums(a + 0.3, b - 0.3, 88, [0.8, 0, 0, 0, 0.45, 0, 0, 0.3], db(-15))
    elif mood == "scroll":
        place(mus, pad(["A3", "D4", "F#4"], d + 1, a=1.5, r=1.5, cutoff=2200), a, gain=db(-10))
        place(mus, drone(d + 1, "D2", 380), a, gain=db(-13))
        for i in range(int(d / 1.4)):
            place(mus, pl(["D5", "A4", "F#5", "G4", "A4", "D5", "Eb4"][(i + k) % 7], 2.6, 0.75), a + 0.4 + i * 1.4 + (0.2 if i % 3 == 0 else 0), pan=rng.uniform(-0.5, 0.5), gain=db(-8))
    elif mood == "empire":
        place(mus, drone(d + 1, "D2", 600), a, gain=db(-7))
        place(mus, pad(["D3", "Eb3", "A3"], d, a=2.5, r=0.4, cutoff=1000), a, gain=db(-14))
        ostinato(a + 0.4, b - 0.2, 100, RIFF, db(-12), 0.5)
        drums(a + 0.4, b - 0.2, 100, [1, 0, 0, 0.45, 0, 0.45, 0.8, 0], db(-12))
    elif mood == "match":
        place(mus, pad(["D3", "F#3", "A3", "D4", "F#4"], d + 1.5, a=0.5, r=2.5, cutoff=2400), a, gain=db(-9))
        place(mus, drone(d + 1, "D2", 700), a, gain=db(-7))
        t, i = a + 0.4, 0
        while t < b - 0.6:
            place(mus, pl(["D5", "A4", "F#5", "D5", "A5", "F#5", "D5", "A4"][i % 8], 2.6, 0.7), t, pan=rng.uniform(-0.5, 0.5), gain=db(-12))
            t += 0.85 + 0.35 * (i % 2)
            i += 1

if SYNTH_SCORE and BATCH:
    for k, m in enumerate(CUT["music"]):
        section(m["from"], m["to"], m["mood"], k)
elif SYNTH_SCORE:
    # night
    a, b = moods["night"]
    place(mus, drone(b - a + 2), a, gain=db(-6))
    place(mus, pad(["D3", "A3"], b - a + 1.5, a=4, cutoff=700), a, gain=db(-16))
    for t, nt in [(5.7, "D4"), (7.3, "A3"), (8.9, "Eb4"), (10.5, "D4"), (11.6, "F#4"), (12.4, "Eb4"), (13.2, "D4")]:
        place(mus, pl(nt, 2.4, 0.35), t, pan=rng.uniform(-0.4, 0.4), gain=db(-10))
    # tension
    a, b = moods["tension"]
    place(mus, drone(6.4, "D2", 700), a, gain=db(-5))
    place(mus, pad(["D3", "Eb3", "A3"], 5.9, a=3.5, r=0.4, cutoff=1100), a, gain=db(-12))
    drums(a, 19.9, 104, [1, 0, 0, 0.5, 1, 0, 0.5, 0], db(-9))
    # chase
    a, b = moods["chase"]
    place(mus, drone(b - a + 1.5, "D2", 600), a, gain=db(-8))
    ostinato(a + 0.6, b, 96, RIFF, db(-11), 0.55)
    drums(a + 0.6, 31.95, 96, [1, 0, 0, 0.45, 0, 0.45, 0.8, 0], db(-11))
    drums(31.95, 38.2, 96, [1, 0.4, 0.5, 0.45, 0.9, 0.45, 0.8, 0.4], db(-9))
    place(mus, pad(["D3", "A3", "D4"], 6.5, a=2, r=1.5, cutoff=1500), 31.95, gain=db(-15))
    # reveal
    a, b = moods["reveal"]
    place(mus, pad(["D3", "F#3", "A3", "D4"], b - a + 1.0, a=2.5, r=1.2, cutoff=1600), a, gain=db(-13))
    place(mus, drone(b - a + 1, "D2", 500), a, gain=db(-9))
    ostinato(a + 0.5, 54.8, 84, ["A4", None, "F#4", None, "G4", None, "F#4", "Eb4", "D4", None, None, None], db(-13), 0.6)
    drums(48.75, 54.8, 84, [0.7, 0, 0, 0, 0.5, 0, 0, 0], db(-12))
    # swell (picture-only pause): the score breathes
    a, b = moods["swell"]
    place(mus, pad(["D3", "F#3", "A3", "D4", "F#4", "A4"], 4.2, a=0.4, r=1.8, cutoff=2600), a - 0.05, gain=db(-6))
    place(mus, drone(4.5, "D2", 800), a, gain=db(-5))
    for t, nt in [(57.1, "D5"), (57.7, "A4"), (58.3, "F#5"), (58.9, "D5")]:
        place(mus, pl(nt, 2.4, 0.7), t, pan=rng.uniform(-0.5, 0.5), gain=db(-9))
    # theme
    a, b = moods["theme"]
    place(mus, drone(b - a + 1.5, "D2", 450), a, gain=db(-9))
    for i, ch in enumerate([["D3", "A3"], ["Bb2", "F#3", "D4"], ["C3", "G3", "Eb4"], ["D3", "A3", "D4"]] * 2):
        place(mus, pad(ch, 3.4, a=1.2, r=1.2, cutoff=1300), a + i * 3.1, gain=db(-17))
    ostinato(a + 0.3, b - 0.3, 88, HIJAZ, db(-15), 0.45, every=1)
    drums(a + 0.3, b - 0.3, 88, [0.8, 0, 0, 0, 0.45, 0, 0, 0.3], db(-15))
    # scroll: paper world, light and open
    a, b = moods["scroll"]
    place(mus, pad(["A3", "D4", "F#4"], b - a + 1, a=2.0, r=1.5, cutoff=2200), a, gain=db(-10))
    place(mus, drone(b - a + 1, "D2", 380), a, gain=db(-13))
    for i in range(int((b - a) / 1.4)):
        nt = ["D5", "A4", "F#5", "G4", "A4", "D5", "Eb4"][i % 7]
        place(mus, pl(nt, 2.6, 0.75), a + 0.4 + i * 1.4 + (0.2 if i % 3 == 0 else 0), pan=rng.uniform(-0.5, 0.5), gain=db(-8))
    # empire: darker, building to FOREVER
    a, b = moods["empire"]
    place(mus, drone(b - a + 1, "D2", 600), a, gain=db(-7))
    place(mus, pad(["D3", "Eb3", "A3"], b - a - 1.0, a=3, r=0.3, cutoff=1000), a, gain=db(-14))
    ostinato(a + 0.4, 120.7, 100, RIFF, db(-12), 0.5)
    drums(a + 0.4, 115.9, 100, [1, 0, 0, 0.45, 0, 0.45, 0.8, 0], db(-12))
    drums(115.9, 120.7, 100, [1, 0.5, 0.6, 0.5, 1, 0.5, 0.8, 0.6], db(-9))
    # match: resolve to the bright chord on "Omri", hold, settle
    a, b = moods["match"]
    place(mus, pad(["D3", "F#3", "A3", "D4", "F#4"], b - 122.5, a=0.6, r=3.0, cutoff=2400), 122.5, gain=db(-9))
    place(mus, drone(b - a, "D2", 700), a, gain=db(-7))
    for t, nt in [(122.6, "D5"), (123.4, "A4"), (124.2, "F#5"), (125.0, "D5"), (126.2, "A5"), (127.4, "F#5"), (128.6, "D5"), (129.6, "A4"), (130.6, "D4")]:
        place(mus, pl(nt, 2.6, 0.7), t, pan=rng.uniform(-0.5, 0.5), gain=db(-12))
def load_bgm(path):
    """Any audio file -> 48 kHz stereo float, looped/trimmed to N samples, faded, ducked under the voice."""
    import subprocess
    import tempfile
    if os.path.isdir(path):
        cid = CUT.get("id", "proof")
        cands = [os.path.join(path, f"{cid}{ext}") for ext in (".wav", ".flac", ".mp3", ".m4a", ".ogg")]
        found = [c for c in cands if os.path.exists(c)]
        if not found:
            raise SystemExit(f"--bgm {path}: no {cid}.(wav|flac|mp3|m4a|ogg) in that folder")
        path = found[0]
    tmp = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-ac", "2", "-ar", str(SR), "-c:a", "pcm_f32le", tmp], check=True)
    x, _ = sf.read(tmp, dtype="float32")
    os.remove(tmp)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    if len(x) < N - SR:  # (a bed built by tools/make_bgm_bed.py already covers the cut: never looped)
        print(f"bgm: {path} is {len(x) / SR:.1f} s for a {N / SR:.1f} s cut: looping")
    if len(x) < N - SR:  # loop with a 2 s equal-power crossfade
        xf = int(2 * SR)
        out = x.copy()
        while len(out) < N:
            fade = np.sin(np.linspace(0, np.pi / 2, xf))[:, None]
            out[-xf:] = out[-xf:] * fade[::-1] + x[:xf] * fade
            out = np.concatenate([out, x[xf:]])
        x = out
    x = np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N].copy()
    x[: int(2 * SR)] *= np.linspace(0, 1, int(2 * SR))[:, None]
    x[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None]
    print(f"bgm: {path}")
    return x

HAS_MUSIC = False
if BGM:
    mus = load_bgm(BGM)
    mus *= (1 - 0.67 * sm)[:, None]  # duck about -9.6 dB under the narration
    # breathe up ~1.5 dB through each picture-only chapter pause (1 s ramps either side)
    br = np.zeros(N)
    for a_, b_ in CUT.get("pauses") or ([CUT["pause"]] if isinstance(CUT.get("pause"), list) else []):
        br[t2i(a_):t2i(b_)] = 1
    k = int(1.0 * SR)
    from scipy.ndimage import uniform_filter1d as _uf
    br = _uf(br, size=k)
    mus *= (1 + (10 ** (1.5 / 20) - 1) * br)[:, None]
    HAS_MUSIC = True
elif SYNTH_SCORE:
    mus = reverb(mus, IR_HALL, 0.32)
    mus *= duck[:, None]
    HAS_MUSIC = True

# ───────────────────────── sound effects ─────────────────────────
def build_fx(rows):
    bus = np.zeros((N, 2), np.float32)
    for row in rows:
        t, kind, g = row[0], row[1], row[2]
        d = row[3] if len(row) > 3 else 1.0
        sig = SFX[kind](d)
        if kind in TEXTURES:
            sig = vary(sig, 90)
        elif kind in ("stamp", "boom"):
            sig = vary(sig, 35, tilt=False)  # no two stamps quite identical
        pan = 0.0 if kind in ("boom", "hit", "stamp", "wind_bed", "riser") else rng.uniform(-0.3, 0.3)
        place(bus, sig / (np.abs(sig).max() + 1e-9), t, pan=pan, gain=db(g))
    bus = reverb(bus, IR_ROOM, 0.18)
    bus *= (1 - 0.3 * sm)[:, None]  # effects step back a little under the voice too
    return bus

fx = build_fx(CUT["sfx"])

# ───────────────────────── mix & loudness ─────────────────────────
from scipy.signal import lfilter, lfilter_zi
_KW = [(f.b, f.a) for f in pyln.Meter(SR)._filters.values()]

class _Meter:
    """pyloudnorm's integrated loudness (BS.1770-4: K-weighting, 400 ms blocks, 75 % overlap, -70 / -10 gates),
    computed in chunks with carried filter state."""
    def integrated_loudness(self, x, chunk=30 * SR):
        hop = int(0.1 * SR)
        e = np.zeros((2, len(x) // hop))
        for c in range(2):
            zs = [np.zeros(max(len(a), len(b)) - 1) for b, a in _KW]
            tail = np.zeros(0)
            k = 0
            for i in range(0, len(x), chunk):
                y = x[i:i + chunk, c].astype(np.float64)
                for j, (b, a) in enumerate(_KW):
                    y, zs[j] = lfilter(b, a, y, zi=zs[j])
                y = np.concatenate([tail, y ** 2])
                n = len(y) // hop
                e[c, k:k + n] = y[: n * hop].reshape(n, hop).sum(1)[: e.shape[1] - k]
                k += n
                tail = y[n * hop:]
        nb = int(round(((len(x) / SR) - 0.4) / 0.1)) + 1
        z = np.array([e[:, j:j + 4].sum(1) / (0.4 * SR) for j in range(min(nb, e.shape[1] - 3))]).T
        l = -0.691 + 10 * np.log10(z.sum(0) + 1e-30)
        g1 = l >= -70.0
        zg = z[:, g1].mean(1)
        gr = -0.691 + 10 * np.log10(zg.sum()) - 10.0
        g2 = g1 & (l > gr)
        return -0.691 + 10 * np.log10(z[:, g2].mean(1).sum())

meter = _Meter()
v2 = np.stack([voice, voice], 1) * np.float32(0.7071)  # mono voice, centred (equal power)
L_v = meter.integrated_loudness(v2)
# set the beds relative to the voice: music ~11 LU under, effects ~8 LU under (measured on their own)
def set_rel(x, rel):
    L = meter.integrated_loudness(x)
    x *= np.float32(db((L_v + rel) - L))
    return x
if HAS_MUSIC:
    mus = set_rel(mus, BGM_LEVEL if BGM else -11.0)
if SFX_REF:
    # fixed gain: the earlier cue list's bus, normalised as before (-8 LU re voice), sets the gain; the new bus
    # gets that same gain minus SFX_TRIM dB (no re-normalisation, so fewer cues never get louder)
    ref = build_fx(json.load(open(SFX_REF))["sfx"])
    g_ref = (L_v - 8.0) - meter.integrated_loudness(ref)
    del ref
    fx *= np.float32(db(g_ref - SFX_TRIM))
else:
    fx = set_rel(fx, -8.0)
mix = v2
del v2
mix += fx
if HAS_MUSIC:
    mix += mus
# fade the very end
fo = t2i(1.2)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
# loudness to -14.0 LUFS with a look-ahead true-peak limiter at -1.5 dBTP (iterated: limit, re-measure, re-gain)
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly

def os_env(x, chunk=20 * SR, pad=256):
    """4x-oversampled peak envelope per input sample, in chunks (a whole film fits in memory this way)."""
    env = np.empty(len(x), np.float32)
    for i in range(0, len(x), chunk):
        a, b = max(0, i - pad), min(len(x), i + chunk + pad)
        e = np.max([np.abs(resample_poly(x[a:b, c], 4, 1)).reshape(-1, 4).max(1) for c in range(2)], axis=0)
        n = min(chunk, len(x) - i)
        env[i:i + n] = e[i - a:i - a + n]
    return env

def true_peak(x):
    return os_env(x).max()

def limit(x, ceil_db=-1.6, look_ms=1.5, rel_ms=60):
    """Gain-computer on a 4x-oversampled peak envelope; look-ahead min-hold, smoothed release."""
    ceil = db(ceil_db)
    env = os_env(x)
    g0 = np.minimum(np.float32(1.0), np.float32(ceil) / np.maximum(env, np.float32(1e-9)))
    del env
    la = max(1, int(look_ms * SR / 1000))
    h = -maximum_filter1d(-g0, size=2 * la + 1)                # hold the lowest gain across the look-ahead
    g = uniform_filter1d(h, size=max(1, int(rel_ms * SR / 1000)))  # smooth (attack happens inside the hold)
    np.minimum(g, h, out=g)
    del h, g0
    x *= g[:, None]
    return x

for _ in range(4):
    L = meter.integrated_loudness(mix)
    mix *= db(-14.0 - L)
    mix = limit(mix)
    if abs(meter.integrated_loudness(mix) + 14.0) < 0.02:
        break
tp2 = true_peak(mix)
if tp2 > db(-1.5):  # last-resort safety (should not trigger)
    mix *= db(-1.5) / tp2 * 0.998
L2 = meter.integrated_loudness(mix)
tp2 = true_peak(mix)
sf.write(f"{OUT}/proof_mix.wav", mix, SR, subtype="PCM_24")
if HAS_MUSIC:
    sf.write(f"{OUT}/stem_music.wav", (mus * db(-14.0 - L)).astype(np.float32), SR, subtype="PCM_24")
elif os.path.exists(f"{OUT}/stem_music.wav"):
    os.remove(f"{OUT}/stem_music.wav")
sf.write(f"{OUT}/stem_sfx.wav", (fx * db(-14.0 - L)).astype(np.float32), SR, subtype="PCM_24")
print(json.dumps({"music": (BGM or "synth-score") if HAS_MUSIC else "none", "integrated_lufs": round(L2, 2), "true_peak_dbtp": round(20 * math.log10(tp2), 2), "voice_lufs_raw": round(L_v, 2), "duration_s": DUR}))
