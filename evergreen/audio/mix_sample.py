"""EVERGREEN sample - sound design mix. Every cue is placed against picture (24 fps, cuts on 2.5 s bars).
Usage: python3 mix_sample.py out.wav [music.wav]
Pitched effects are tuned to the score (D major): whistle F#-B-E, bell B, glass tinks and chimes on D pentatonic."""
import subprocess, sys, os, re
import numpy as np
SR = 48000; DUR = 57.5; HERE = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(12)
A, Bt, C, D, E, F = 0, 10, 17.5, 25, 35, 42.5
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-map", "0:a", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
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
put(pan(rate(sfx("whistle_far"), 1.026), .15), 5.2, -9, .6)
t = loop(rate(tr, 1.06), 12); put(t * env(len(t), [(9.85, 0), (10.0, .55), (13.5, 1.0), (17.4, .75), (17.6, .36), (20.5, .16), (21.8, 0)], 9.85), 9.85, -5, .06)
ec = loop(sfx("ember_crackle"), 5.8); put(ec * env(len(ec), [(12, 0), (15, .8), (17.4, 1), (17.7, 0)], 12), 12, -13)
# ---- bulbs waking: one clean glass tink, re-pitched and scattered along each wave of light
tk = sfx("bulbs_on")[int(1.13 * SR): int(2.1 * SR)]
def tinks(t0, t1, n, g, p0, p1):
    for k in range(n):
        u = (k + rng.random()) / n; put(pan(rate(tk, .964 * rng.choice([5 / 6, 1, 9 / 8, 4 / 3, 3 / 2, 5 / 3])), p0 + (p1 - p0) * u + rng.uniform(-.25, .25)), t0 + (t1 - t0) * u, g + rng.uniform(-7, 0), .30, .001, .3)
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
    u = k / 16; put(pan(rate(ch, ladder[int(rng.integers(8))] * .977), (-1) ** k * (.25 + .6 * rng.random())), F + .95 + 5.9 * u ** .8, -9 - 9 * u + rng.uniform(-2, 1), .55 + .4 * u, .002, .6)
put(sfx("sleigh_bells"), F + 8.1 - 3.15, -13, .55, .4, .8)
b = lp(rate(sfx("church_bell"), .964), 3200); put(pan(b, -.1), F + 10.0, -15, .6, .005, 1.5)
# ---- space, music, master
out = mix + conv(wet, hall(2.6, 5200))[:N] * .9
db = lambda pts: 10 ** (env(N, pts, 0) / 20)
if len(sys.argv) > 2:
    # The score's downbeats sit at 0.395 s + 2.5 s * n. Sliding it by 0.395 s puts every bar line on a picture cut and the
    # orchestra's entry (37.895 s) exactly on the star at 37.5 s.
    SLIDE = 0.395
    mu = load(sys.argv[2])[int(SLIDE * SR):]; mu = np.pad(mu, ((0, max(0, N - len(mu))), (0, 0)))[:N]
    mu += conv(mu * env(N, [(0, 0), (51.5, 0), (53, 1), (57.5, 1)], 0), hall(6, 4200))[:N] * .28         # let the last note ring into the fade
    mu *= db([(0, 2), (9.5, 2), (11, 0), (24, 0), (26, -.5), (34, -1), (36, 3), (37.45, 3), (37.5, 0), (48.8, 0), (50.5, 3), (57.5, 3)])
    out *= db([(0, 0), (4.2, 0), (6.5, -2), (9.8, -3), (10.4, -4), (17.4, -5), (24.8, -5), (26, -4), (34, -4), (35.2, -1), (37.4, 0), (37.5, 3), (39.5, 1), (42.5, 3), (49.5, 2), (51.5, -3), (57.5, -3)])
    if os.environ.get("STEMS"): np.save(os.environ["STEMS"], np.stack([mu, out]).astype(np.float32))
    out = out + mu
fo = int(1.2 * SR); out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
def ff(x, af, *o): return subprocess.run(["ffmpeg", "-hide_banner", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", af, *o], input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
def lufs(x): return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", ff(x, "ebur128", "-f", "null", "-").stderr.decode())[-1])
TARGET = -15.0 if len(sys.argv) > 2 else -18.0; LIM = "aresample=192000,alimiter=limit=0.82:attack=4:release=120:level=0"   # limiter runs 4x oversampled
g = TARGET - lufs(out)
for _ in range(2):                         # the limiter costs a little loudness: measure once and make it up
    y = np.frombuffer(ff(out * 10 ** (g / 20), LIM, "-ar", str(SR), "-f", "f32le", "-").stdout, np.float32).reshape(-1, 2); e = TARGET - lufs(y); g += e
    if abs(e) < .15: break
print("gain %.1f dB, loudness %.1f LUFS, peak %.2f" % (g, lufs(y), np.abs(y).max()))
ff(y[:N], "anull", "-c:a", "pcm_s24le", sys.argv[1])
