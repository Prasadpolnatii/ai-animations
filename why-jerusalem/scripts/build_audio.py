"""Procedural sound design + score for the cold open (no licensing issues).

Writes public/sfx/*.wav and public/music/coldopen_score.wav.
The score follows src/data/timeline.json so it re-times with the narration.

This is a placeholder-quality but fully original score. For the final episode,
swap in a licensed track (e.g. Epidemic/Artlist) or keep these stems as a bed.
"""
import json, math, pathlib
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000
rng = np.random.default_rng(7)
SFX = ROOT / "public/sfx"
MUS = ROOT / "public/music"
SFX.mkdir(parents=True, exist_ok=True)
MUS.mkdir(parents=True, exist_ok=True)


def t_(d):
    return np.arange(int(d * SR)) / SR


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def svf_sweep(x, f_curve, q=4.0):
    """State-variable band-pass with a time-varying centre frequency."""
    lo = bd = 0.0
    out = np.zeros_like(x)
    damp = 1.0 / q
    for i in range(len(x)):
        f = 2 * math.sin(math.pi * min(f_curve[i], SR / 6) / SR)
        hi_ = x[i] - lo - damp * bd
        bd += f * hi_
        lo += f * bd
        out[i] = bd
    return out


def env(n, a, d, curve=3.0):
    """Attack (s) then exponential-ish decay to the end."""
    e = np.ones(n)
    na = max(1, int(a * SR))
    e[:na] = np.linspace(0, 1, na) ** 1.5
    rest = n - na
    if rest > 0:
        e[na:] = np.exp(-curve * np.linspace(0, 1, rest) * (len(e) / SR) / max(d, 1e-3))
    return e


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9
    return x / m * peak


def stereo(x, width=0.0, pan=0.0):
    l = x * (1 - max(0, pan))
    r = x * (1 + min(0, pan))
    if width:
        d = int(width * SR)
        r = np.concatenate([np.zeros(d), r[:-d]]) if d else r
    return np.stack([l, r], axis=1)


def save(name, x, peak=0.9):
    if x.ndim == 1:
        x = stereo(x)
    sf.write(SFX / f"{name}.wav", norm(x, peak), SR)


# ---------- SFX ----------
def whoosh(d, f0, f1, f2):
    n = int(d * SR)
    x = rng.standard_normal(n)
    k = np.linspace(0, 1, n)
    fc = np.where(k < 0.6, f0 + (f1 - f0) * (k / 0.6) ** 2, f1 + (f2 - f1) * ((k - 0.6) / 0.4))
    y = svf_sweep(x, fc, q=2.2)
    e = np.sin(np.pi * np.clip(k, 0, 1) ** 0.8) ** 2
    y = y * e
    pan = np.linspace(-0.6, 0.6, n)
    return np.stack([y * (1 - np.clip(pan, 0, 1)), y * (1 + np.clip(pan, -1, 0))], axis=1)


save("whoosh_short", whoosh(0.45, 400, 2600, 700))
save("whoosh_long", whoosh(1.1, 250, 1800, 400))


def paper(d=0.55, density=900):
    n = int(d * SR)
    y = np.zeros(n)
    k = np.linspace(0, 1, n)
    dens = np.sin(np.pi * k) ** 0.6
    for i in range(n):
        if rng.random() < density / SR * dens[i]:
            L = int(rng.uniform(0.002, 0.012) * SR)
            if i + L < n:
                y[i : i + L] += rng.standard_normal(L) * rng.uniform(0.2, 1) * np.exp(-np.linspace(0, 5, L))
    y = hp(y, 1200) + 0.25 * bp(rng.standard_normal(n), 2000, 7000) * dens * 0.15
    return y


save("paper", paper())
save("paper_long", paper(1.2, 700))


def marker(d=1.0):
    n = int(d * SR)
    t = t_(d)
    x = bp(rng.standard_normal(n), 1400, 5200)
    stroke = 0.55 + 0.45 * np.sin(2 * np.pi * 6.5 * t + rng.uniform(0, 6)) ** 2
    squeak = 0.12 * np.sin(2 * np.pi * (2550 + 60 * np.sin(2 * np.pi * 5 * t)) * t)
    e = np.minimum(1, np.minimum(t / 0.04, (d - t) / 0.08))
    return (x * stroke + squeak) * e


save("marker", marker(1.0), 0.7)
save("marker_long", marker(2.4), 0.7)


def pop():
    t = t_(0.16)
    f = 950 * np.exp(-t * 18) + 260
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28)
    y[:60] += rng.standard_normal(60) * 0.6
    return y


save("pop", pop())


def type_click():
    t = t_(0.09)
    click = hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 400)
    ping = np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 90) * 0.35
    thunk = np.sin(2 * np.pi * 140 * t) * np.exp(-t * 60) * 0.6
    return click + ping + thunk


save("type", type_click(), 0.6)


def thud():
    t = t_(0.6)
    f = 95 * np.exp(-t * 6) + 42
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    slap = lp(rng.standard_normal(len(t)), 1800) * np.exp(-t * 45) * 0.8
    return np.tanh((body + slap) * 1.6)


save("thud", thud())


def boom():
    t = t_(3.0)
    f = 58 * np.exp(-t * 1.5) + 27
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.3)
    rumble = lp(rng.standard_normal(len(t)), 220) * np.exp(-t * 1.8) * 1.2
    return np.tanh((sub + rumble) * 1.4)


save("boom", boom())


def braam(d=4.5):
    t = t_(d)
    y = np.zeros(len(t))
    for f, a in [(36.71, 1.0), (73.42, 0.8), (110.0, 0.45), (146.8, 0.3), (77.78, 0.25)]:
        for det in (-0.6, 0.0, 0.7):
            ph = rng.uniform(0, 1)
            saw = 2 * (((f + det) * t + ph) % 1) - 1
            y += saw * a
    cutoff = 2400 * np.exp(-t * 1.1) + 180
    y = svf_sweep(y / 6, cutoff, q=1.3) * 2.5
    y = np.tanh(y * 2.2)
    e = np.minimum(1, t / 0.03) * np.exp(-t * 0.55)
    sub = np.sin(2 * np.pi * 36.71 * t) * np.exp(-t * 0.7)
    return y * e + sub * 0.7


b = braam()
save("braam", np.stack([b, np.concatenate([np.zeros(240), b[:-240]])], axis=1))


def riser(d=3.2):
    t = t_(d)
    k = t / d
    nz = svf_sweep(rng.standard_normal(len(t)), 300 + 7000 * k**2.2, q=3)
    tone = np.sin(2 * np.pi * np.cumsum(180 + 900 * k**2) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + 14 * k) * t))
    return (nz * 0.8 + tone * 0.25) * k**1.8


save("riser", riser())


def tick():
    t = t_(0.03)
    return hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 300) + np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 200) * 0.4


save("tick", tick(), 0.5)


def projector(d=4.0):
    t = t_(d)
    flutter = (np.sin(2 * np.pi * 18 * t) > 0.92).astype(float)
    clicks = hp(rng.standard_normal(len(t)), 1500) * lp(flutter, 400) * 3
    hum = np.sin(2 * np.pi * 50 * t) * 0.05 + np.sin(2 * np.pi * 100 * t) * 0.03
    hiss = hp(rng.standard_normal(len(t)), 4000) * 0.05
    return clicks + hum + hiss


save("projector", projector(), 0.5)


def heartbeat():
    t = t_(0.9)
    def thump(t0, a):
        tt = np.clip(t - t0, 0, None)
        return np.sin(2 * np.pi * 52 * tt) * np.exp(-tt * 18) * (t >= t0) * a
    return np.tanh((thump(0, 1) + thump(0.24, 0.7)) * 2)


save("heartbeat", heartbeat())


def stamp_hit():
    return np.concatenate([thud()[: int(0.4 * SR)] * 0.9]) + np.pad(paper(0.2, 2000), (0, int(0.2 * SR)))[: int(0.4 * SR)] * 0.4


save("stamp", stamp_hit())

# ---------- SCORE ----------
tl = json.loads((ROOT / "src/data/timeline.json").read_text())
S = tl["scenes"]
TOTAL = tl["total"]
N = int(TOTAL * SR)
mix = np.zeros((N, 2))

NOTE = {"D2": 73.42, "A2": 110.0, "D3": 146.83, "Eb3": 155.56, "F#3": 185.0, "G3": 196.0, "A3": 220.0,
        "Bb3": 233.08, "C4": 261.63, "D4": 293.66, "Eb4": 311.13, "F#4": 369.99, "G4": 392.0,
        "A4": 440.0, "Bb4": 466.16, "D1": 36.71, "F3": 174.61}


def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    if sig.ndim == 1:
        sig = np.stack([sig * (1 - max(0, pan)), sig * (1 + min(0, pan))], axis=1)
    j = min(N, i + len(sig))
    mix[i:j] += sig[: j - i] * gain


def pad(freqs, d, bright=900):
    t = t_(d)
    y = np.zeros(len(t))
    for f in freqs:
        for det in (-0.25, 0.25):
            y += np.sin(2 * np.pi * (f + det) * t + rng.uniform(0, 6)) + 0.3 * np.sin(2 * np.pi * 2 * (f + det) * t)
    y = lp(y, bright)
    e = np.minimum(1, np.minimum(t / 2.0, (d - t) / 2.0)).clip(0, 1)
    return y * e / len(freqs)


def pluck(f, d=1.6, bright=0.5):
    """Karplus-Strong plucked string (oud-ish)."""
    n = int(d * SR)
    L = int(SR / f)
    buf = rng.uniform(-1, 1, L) * bright + lp(rng.uniform(-1, 1, L), 2000) * (1 - bright)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % L]
        buf[i % L] = 0.996 * 0.5 * (buf[i % L] + buf[(i + 1) % L])
    return out * np.exp(-np.linspace(0, 3, n))


def kick(t0, a=1.0):
    t = t_(0.5)
    f = 70 * np.exp(-t * 20) + 40
    add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9), t0, a)


# 1) Painting: dark drone + projector bed.
a, b = S["painting"]
add(pad([NOTE["D2"], NOTE["A2"], NOTE["D3"]], b - a + 1.0, 500), a, 0.55)

# 2) Empire: pulse at 80 bpm + Dm / Eb pad alternation.
a, b = S["empire"]
beat = 60 / 80
ch = [[NOTE["D3"], NOTE["F3"], NOTE["A3"]], [NOTE["Eb3"], NOTE["G3"], NOTE["Bb3"]]]
k = 0
t = a
while t < b:
    add(pad(ch[k % 2], beat * 4 + 1.5, 1100), t, 0.5)
    t += beat * 4
    k += 1
t = a
while t < b:
    kick(t, 0.5)
    t += beat

# 3) Tacitus: thin, high shimmering tension.
a, b = S["tacitus"]
add(pad([NOTE["A4"], NOTE["D4"]], b - a + 1.0, 2500), a, 0.25)
add(pad([NOTE["D2"]], b - a + 1.0, 300), a, 0.5)
for i, nn in enumerate(["D4", "Eb4", "F#4", "G4"]):
    add(pluck(NOTE[nn], 2.0), a + 1.0 + i * 1.6, 0.35, pan=-0.3 + 0.2 * i)

# 4) Galilee: curious oud-like ostinato in D phrygian dominant at 92 bpm.
a, b = S["galilee"]
add(pad([NOTE["D2"], NOTE["A2"]], b - a + 1.0, 400), a, 0.45)
motif = ["D3", "Eb3", "F#3", "G3", "A3", "G3", "F#3", "Eb3"]
step = 60 / 92 / 2
t = a + 0.3
i = 0
while t < b - 0.2:
    add(pluck(NOTE[motif[i % len(motif)]], 1.2, 0.6), t, 0.32 if i % 2 == 0 else 0.22, pan=0.25 if i % 2 else -0.25)
    t += step
    i += 1

# 5) Terrain / questions: tension build, heartbeat pulse doubling, riser into blackout.
a, b = S["terrain"]
add(pad([NOTE["D2"], NOTE["Eb3"], NOTE["A3"]], b - a + 0.6, 1400), a, 0.55)
t = a
while t < b:
    kick(t, 0.75)
    t += 0.5 if t < a + (b - a) * 0.6 else 0.25
r = sf.read(SFX / "riser.wav")[0]
add(r[: int(min(len(r) / SR, b - a) * SR)], b - min(len(r) / SR, b - a), 0.45)

# Hard silence for the blackout beat.
i0 = int(S["blackout"][0] * SR)
mix[i0:] = 0

# 6) Title: low sustain + motif resolve.
a, b = S["title"]
add(pad([NOTE["D1"] * 2, NOTE["A2"], NOTE["D3"]], b - a, 600), a, 0.6)
for i, nn in enumerate(["D3", "Eb3", "F#3", "D3"]):
    add(pluck(NOTE[nn], 2.4, 0.5), a + 1.6 + i * 0.55, 0.35)

# Space: synthetic hall reverb.
ir_t = t_(2.6)
ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t * 2.4)[:, None]
ir[:, 0] = lp(ir[:, 0], 5000)
ir[:, 1] = lp(ir[:, 1], 5000)
wet = np.stack([fftconvolve(mix[:, c], ir[:, c])[:N] for c in range(2)], axis=1)
out = mix * 0.75 + norm(wet, np.max(np.abs(mix)) + 1e-9) * 0.45

# Duck the music under narration (sidechain-style, smoothed).
duck = np.ones(N)
for line in tl["lines"]:
    i, j = int(line["start"] * SR), int((line["start"] + line["duration"]) * SR)
    duck[max(0, i - 4800) : j] = 0.55
duck = lp(duck, 3, order=1)
out *= duck[:, None]
out[i0 : int(S["title"][0] * SR)] = 0
fade = np.minimum(1, (TOTAL - t_(TOTAL)) / 2.0).clip(0, 1)
out *= fade[: len(out), None]
sf.write(MUS / "coldopen_score.wav", norm(out, 0.8), SR)
print("score", TOTAL, "s; sfx:", sorted(p.name for p in SFX.glob("*.wav")))
