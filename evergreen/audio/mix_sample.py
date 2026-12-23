"""EVERGREEN sample - sound design mix. Every cue is placed against picture (24 fps, cuts on 2.5 s bars).
Usage: python3 mix_sample.py out.wav [music.wav|mp3]   -> optional music bed is ducked under key effects."""
import subprocess, sys, os
import numpy as np
SR = 48000; DUR = 57.5; HERE = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(12)
A, Bt, C, D, E, F = 0, 10, 17.5, 25, 35, 42.5
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
def sfx(n, db=-20.0):                      # load and level by its loud passages, so gains below are comparable
    x = load(f"{HERE}/sfx/{n}.mp3"); w = SR // 10; e = np.sqrt((x[: len(x) // w * w] ** 2).mean(1).reshape(-1, w).mean(1))
    return x * (10 ** (db / 20) / max(np.percentile(e, 90), 1e-6))
def rate(x, r): i = np.arange(0, len(x) - 1, r); k = i.astype(int); f = (i - k)[:, None]; return x[k] * (1 - f) + x[k + 1] * f
def lp(x, fc):                             # zero-phase low-pass in the frequency domain
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (f / fc) ** 4)[:, None], len(x), axis=0)
def hp(x, fc): return x - lp(x, fc)
def pan(x, p): g = np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * 1.414; return x * g
def conv(x, h): n = len(x) + len(h) - 1; m = 1 << int(np.ceil(np.log2(n))); return np.fft.irfft(np.fft.rfft(x, m, axis=0) * np.fft.rfft(h, m, axis=0), m, axis=0)[:n]
def hall(t60, bright): n = int(t60 * SR); t = np.arange(n) / SR; h = rng.standard_normal((n, 2)) * (10 ** (-3 * t / t60))[:, None]; h[: int(.012 * SR)] = 0; h = lp(h, bright); return h / np.sqrt((h ** 2).sum(0)).mean()
N = int(DUR * SR); mix = np.zeros((N, 2)); wet = np.zeros((N, 2))
def env(n, pts, t0): t = t0 + np.arange(n) / SR; return np.interp(t, *zip(*pts))[:, None]
def put(x, t, g=0.0, send=0.0, fi=0.005, fo=0.05):
    x = x * 10 ** (g / 20); n = len(x); a, b = int(fi * SR), int(fo * SR); x = x.copy(); x[:a] *= np.linspace(0, 1, a)[:, None]; x[n - b:] *= np.linspace(1, 0, b)[:, None]
    i = int(t * SR); j = max(0, -i); i = max(0, i); m = min(len(x) - j, N - i)
    if m > 0: mix[i:i + m] += x[j:j + m]; wet[i:i + m] += x[j:j + m] * send
def loop(x, dur): xf = SR // 4; y = x.copy(); r = np.linspace(0, 1, xf)[:, None]; y = x[: len(x) - xf].copy(); y[:xf] = x[:xf] * r + x[len(x) - xf:] * (1 - r); return np.tile(y, (int(np.ceil(dur * SR / len(y))), 1))[: int(dur * SR)]
# ---- beds
w = loop(sfx("wind"), DUR); put(w * env(len(w), [(0, 0), (1.5, .9), (9.5, .9), (10.5, .35), (17, .3), (18, .22), (24.5, .25), (26, .8), (34, 1.0), (35.3, .5), (37.4, .3), (39, .5), (43, .8), (52, .8), (57.4, 0)], 0), 0, -7)
tr = sfx("train_close")
# shot A: the locomotive passes the lens on the right at ~2.4 s; pitch drops as it recedes, highs fall away with distance
n = int(10.1 * SR); tt = np.arange(n) / SR; st = np.clip((tt - 1.9) / 1.3, 0, 1); st = st * st * (3 - 2 * st)
pos = np.cumsum(1.07 - .13 * st); src = loop(tr, 12); k = pos.astype(int); fr = (pos - k)[:, None]; t = src[k] * (1 - fr) + src[k + 1] * fr
near = env(n, [(0, .02), (.8, .10), (1.6, .55), (2.2, 1), (3.3, 1), (4.2, .42), (5.5, .16), (7.5, .06), (10, .02)], 0); far = env(n, [(0, 0), (.8, .35), (2.2, .6), (4.5, .7), (7, .5), (9.6, .30), (10.05, 0)], 0)
put(pan(t, .42) * near, 0, -1, .10, .01, .05); put(pan(lp(t, 700), .12) * far, 0, -8, .5, .01, .05)
put(pan(sfx("whistle_far"), .15), 5.2, -9, .6)
t = loop(rate(tr, 1.06), 12); put(t * env(len(t), [(9.85, 0), (10.0, .55), (13.5, 1.0), (17.4, .75), (17.6, .36), (20.5, .16), (21.8, 0)], 9.85), 9.85, -5, .06)
ec = loop(sfx("ember_crackle"), 5.8); put(ec * env(len(ec), [(12, 0), (15, .8), (17.4, 1), (17.7, 0)], 12), 12, -13)
# ---- bulbs waking: one clean glass tink, re-pitched and scattered along each wave of light
tk = sfx("bulbs_on")[int(1.13 * SR): int(2.1 * SR)]
def tinks(t0, t1, n, g, p0, p1):
    for k in range(n):
        u = (k + rng.random()) / n; put(pan(rate(tk, rng.choice([.84, 1, 1.12, 1.26, 1.5, 1.68])), p0 + (p1 - p0) * u + rng.uniform(-.25, .25)), t0 + (t1 - t0) * u, g + rng.uniform(-7, 0), .30, .001, .3)
tinks(Bt + .6, Bt + 7.0, 15, -15, .5, -.4); tinks(C + .55, C + 4.6, 30, -13, -.3, .2)
m = sfx("market_crowd"); put(m[: int(7.9 * SR)] * env(int(7.9 * SR), [(17.4, .15), (18.6, .5), (20, 1), (24.6, 1), (25.3, 0)], 17.4), 17.4, -7, .12, .1, .3)
put(pan(sfx("sleigh_bells")[SR:], -.5), C + 3.2, -23, .4, .5, .8)
# ---- time-lapse climb
ws = rate(sfx("timelapse_whoosh"), .78); put(ws, D - .9, -7, .15, .4, .6)
t = loop(tr, 14); t = rate(t, 1.45); t = hp(lp(t, 2600), 160); put(t[: int(9.6 * SR)] * env(int(9.6 * SR), [(25, 0), (26, .5), (33, .8), (34.6, .1)], 25), 25, -13, .2)
lc = sfx("light_cascade"); put(pan(rate(lc, 1.18)[::-1], .1), D + 1.2, -19, .4, .5, .5); put(rate(lc, 1.33)[::-1], D + 5.0, -15, .4, .5, .5); tinks(D + .5, D + 9.2, 22, -19, -.6, .6)
# ---- the ember rises, the star wakes
t = loop(rate(tr, .72), 2.6); put(t * env(len(t), [(35, .7), (37.0, 0), (38, 0)], 35), 35, -10, .15)
put(sfx("ember_rise"), E - .2, -9, .5, .02, .4); put(ec[: int(2.4 * SR)], E + .1, -17, .3, .1, .5)
put(sfx("star_ignite"), E + 2.5, 1.0, .35, .001, .8); put(lc, E + 3.0, -10, .45, .1, .8); put(pan(rate(lc, .84), -.2), E + 4.4, -14, .45, .3, .8)
# ---- one light wakes the world: chimes on a pentatonic ladder, fanning out and receding
ch = sfx("tree_chime"); ladder = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 3 / 4, 5 / 6]
for k in range(17):
    u = k / 16; put(pan(rate(ch, ladder[int(rng.integers(8))] * .84), (-1) ** k * (.25 + .6 * rng.random())), F + .95 + 5.9 * u ** .8, -9 - 9 * u + rng.uniform(-2, 1), .55 + .4 * u, .002, .6)
put(sfx("sleigh_bells"), F + 8.1 - 3.15, -13, .55, .4, .8)
b = lp(sfx("church_bell"), 3200); put(pan(b, -.1), F + 10.0, -15, .6, .005, 1.5)
# ---- space, optional music, glue
out = mix + conv(wet, hall(2.6, 5200))[:N] * .9
if len(sys.argv) > 2:
    mu = load(sys.argv[2]); mu = np.pad(mu, ((0, max(0, N - len(mu))), (0, 0)))[:N]; e = np.abs(out).max(1); a = np.convolve(e, np.ones(SR // 5) / (SR // 5), "same"); out = out * .8 + mu * (1 - .35 * np.clip(a / .25, 0, 1))[:, None] * .8
fo = int(1.2 * SR); out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
pk = np.abs(out).max(); print("raw peak %.2f" % pk); out = np.tanh(out * 1.25) / 1.25
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-18:TP=-1.5:LRA=14", "-ar", str(SR), "-c:a", "pcm_s24le", sys.argv[1]], input=out.astype(np.float32).tobytes(), check=True)
