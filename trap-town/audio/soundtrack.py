"""The whole soundtrack on the clock in src/score.json: one piece of music, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

24 bars of four beats, 100 beats a minute. One note, D, is struck from the first bar to the last and never leaves its place; everything
else bends round it: the line stays straight. At "nothing" nobody plays. The last bar leads into the first, and what still rings at the
end rings on at the beginning.
"""
import json
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, djembe, env, frame_drum, highpass, lowpass, place, pluck, reverb, rng, shaker, taiko
from orchestra import Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfiltfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR, BEAT, TAIL = SCORE["marks"], SCORE["duration"], 0.6, 6
N = round(DUR * SR)
MIX_LEVEL = 0.815
ease = lambda x: x * x * (3 - 2 * x)
# the same moments as in lens/shots.h
STORM, SILENT, WAVE, CRASH, RISE = M["squeeze"] - 0.22, M["then"] - 0.16, M["advice"] - 0.26, M["dont"] + 1.36, M["next"] - 0.52
SLAM, RULER, SETDOWN, DASH, TAP, KEYS = SILENT - 0.74, M["real"] + 2.2, M["karachi"] + 0.56, M["slip"] - 0.48, M["posted"] + 2.10, M["laptop"] - 0.34
LOST = [M["shortcut"] + x for x in (0.20, 0.52, 0.80, 1.04, 1.24, 1.42, 1.60)]
RING = M["advice"] - 0.55


def window(a, b, rise=0.15, fall=0.15):
    """0 outside a..b, 1 inside, with smooth shoulders; one value per sample."""
    t = np.arange(N + TAIL * SR) / SR; return ease(np.clip((t - a + rise) / rise, 0, 1)) * ease(np.clip((b + fall - t) / fall, 0, 1))


def curve(*points):
    """A smooth line through (second, value)."""
    t = np.arange(N + TAIL * SR) / SR; x = np.array([p[0] for p in points], float); y = np.array([p[1] for p in points], float); i = np.clip(np.searchsorted(x, t, "right") - 1, 0, len(x) - 2); u = np.clip((t - x[i]) / (x[i + 1] - x[i]), 0, 1); return y[i] + (y[i + 1] - y[i]) * ease(u)


def buf():
    return np.zeros((N + TAIL * SR, 2))


def circle(x):
    """What still rings after the end belongs to the beginning: the film runs in a circle."""
    y = x[:N].copy(); r = x[N:]; y[: len(r)] += r; return y


def secs(d):
    return np.arange(int(d * SR)) / SR


def rush(d, lo, hi, peak=0.6, pan=(0, 0)):
    """Air rushing past: noise whose colour rises and falls."""
    n = int(d * SR); t = np.arange(n) / n; x = rng.standard_normal(n); out = np.zeros(n); steps = 28
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps; c = lo * (hi / lo) ** np.exp(-((k / steps - peak) / 0.33) ** 2); out[a:b] = bandpass(x[max(0, a - 800) : b], c * 0.6, c * 1.7)[-(b - a) :]
    out *= np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.6); p = np.linspace(pan[0], pan[1], n); return np.stack([out * np.cos((p + 1) * np.pi / 4), out * np.sin((p + 1) * np.pi / 4)], 1) * 1.6


def burst(d, lo, hi, fall, attack=0.004):
    t = secs(d); return np.stack([bandpass(rng.standard_normal(len(t)), lo, hi) for _ in range(2)], 1) * (np.minimum(1, t / attack) * np.exp(-t * fall))[:, None]


def shimmer(a, b, count, gain, lo=2600, hi=7200):
    """Tiny bright sparks of sound: gold dust."""
    out = buf()
    for _ in range(count): x = secs(0.5); f = rng.uniform(lo, hi); place(out, (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 2.41 * x)) * np.exp(-x * rng.uniform(9, 22)), a + (b - a) * rng.random(), gain * rng.uniform(0.2, 1), rng.uniform(-0.9, 0.9))
    return out


def noise(d, lo, hi, order=2):
    n = int(d * SR); return np.stack([bandpass(rng.standard_normal(n + 2000), lo, hi, order)[2000:] for _ in range(2)], 1)


def slowly(n, speed, low=0.4):
    """A slow swell that never repeats, between `low` and 1."""
    k = np.arange(int(n / SR * speed) + 4); y = rng.random(len(k)); return low + (1 - low) * np.interp(np.arange(n) / SR * speed, k, np.convolve(y, np.ones(2) / 2, "same") * 1.0)


def sea(d, storm=1.0):
    """Open water: deep rolling, breaking crests, spray."""
    n = int(d * SR); return noise(d, 40, 260) * (slowly(n, 1.1, 0.35) * 1.7)[:, None] + noise(d, 260, 1500) * (slowly(n, 1.7, 0.15) ** 1.5 * 0.85 * storm)[:, None] + noise(d, 1800, 6500) * (slowly(n, 2.6, 0.02) ** 2.2 * 0.55 * storm)[:, None]


def splash(size=1.0):
    t = secs(1.3); return size * (bandpass(rng.standard_normal(len(t)), 260, 6200) * np.exp(-t * 7) * np.minimum(1, t / 0.008) + np.sin(2 * np.pi * np.cumsum(300 * np.exp(-t * 9) + 70) / SR) * np.exp(-t * 11) * 0.8 + 0.5 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.32) / 0.16) ** 2))


def creak(d, f=95, size=1.0):
    """Old timber under a heavy load: it sticks and slips."""
    t = secs(d); n = len(t); rate = f * (0.35 + 0.65 * np.interp(t, np.linspace(0, d, 9), rng.uniform(0.3, 1.0, 9))); ph = np.cumsum(rate) / SR; saw_ = 1 - 2 * (ph % 1); x = bandpass(saw_ ** 5, 180, 2600) + 0.6 * bandpass(saw_ ** 3, 420, 900); return size * x * np.sin(np.pi * np.minimum(1, t / d)) ** 0.6


# ---------------------------------------------------------------- the music
ROOTS = "D Bb G C D B G Bb C G D Eb D D G E B A G D D Bb C A".split()                 # one harmony a bar
KIND = "m M m M M m M M M M m M M s M m m M M M m M M s".split()
STEP = {"C": 0, "D": 2, "Eb": 3, "E": 4, "F": 5, "G": 7, "A": 9, "Bb": 10, "B": 11}


def tones(bar, low=48):
    """Root, third, fifth of a bar, as piano keys from `low` upward."""
    b = bar % 24; r = STEP[ROOTS[b]]; k = low + (r - low) % 12; return k, k + {"m": 3, "M": 4, "s": 5}[KIND[b]], k + 7


def music():
    names = "marimba pizz slow_strings strings tremolo cello bass horns trombones tuba choir oohs harp flute violins timpani bells celesta glock".split()
    p = {}
    for k in names:
        try: p[k] = Part(k)
        except KeyError: pass
    p.update(pizz2=Part("pizz"), slow2=Part("slow_strings"), cello2=Part("cello"))
    T = lambda bar, beat=0.0: (bar * 4 + beat) * BEAT
    hush = lambda t: SILENT - 0.02 <= t < M["ocean"] - 0.2 or M["dont"] - 0.05 <= t < CRASH + 0.35

    def tune(part, text, bar, beat=0.0, v=84, up=0, legato=0.98):
        """A melody, "|" between its bars."""
        out, t = [], T(bar, beat)
        for w in text.replace("|", " ").split():
            n, b = w.split(":"); out.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t)); t += float(b) * BEAT
        part.line(out + [(None, t)], v, legato)

    # 1 the line: one note, straight through the film
    loud = curve((0, 80), (2.4, 76), (4.8, 66), (7.2, 78), (9.5, 98), (9.7, 62), (11.8, 70), (14.4, 76), (16.6, 92), (19.6, 94), (20.1, 56), (21.6, 62), (22, 88), (24.4, 90), (SLAM, 104), (SILENT, 100), (31, 40), (33.4, 60), (34, 66), (38.4, 72), (42.3, 104), (42.5, 70), (44.4, 62), (47.2, 60), (48.6, 50), (50.6, 30), (52.9, 46), (55, 74), (57.6, 98))
    fast = lambda t: M["far"] - 0.1 <= t < 19.7 or STORM <= t < SILENT or M["sure"] <= t < 42.35 or t >= 55.2
    for s in range(round(DUR / (BEAT / 4))):
        t = s * BEAT / 4; q = s % 4
        if hush(t) or (q % 2 and not fast(t)): continue
        if 50 <= t < 52.8 and q: continue
        v = loud[int(t * SR)] * (1.10 if s % 16 == 0 else 1.0 if q == 0 else 0.72 if q == 2 else 0.58) * rng.uniform(0.96, 1.04); j = t + rng.uniform(0, 0.004)
        p["marimba"].note(74, j, BEAT * 0.45, v); p["pizz"].note(62, j, BEAT * 0.4, v * 0.9)
        if t < 2.3 or 9 < t < 19.7 or fast(t): p["pizz2"].note(74 if q else 86, j, BEAT * 0.3, v * 0.62)
    # 2 what bends round it
    sw = ((0, 78), (2.2, 76), (4.8, 62), (7.2, 78), (9.5, 112), (11.4, 88), (14.2, 72), (16.6, 92), (19.4, 104), (20.2, 52), (21.8, 66), (24.4, 90), (SLAM, 112), (SILENT, 118), (30.6, 30), (33.5, 84), (34.4, 54), (38.4, 66), (42.2, 112), (42.6, 62), (44.2, 84), (47.2, 66), (48.5, 60), (50.4, 50), (52.8, 70), (55.2, 88), (57.55, 108), (60, 92))
    for name in ("slow_strings", "slow2", "strings", "bass", "choir", "tremolo"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[name].swell(a, b, x, y)
    for b in range(24):
        r, th, f = tones(b, 50); a, e = T(b), T(b + 1) + 0.05
        if b == 11: e = SILENT
        if b == 12: a = M["ocean"] - 0.15
        if b == 20: e = M["dont"] - 0.08
        if b == 8:                                                  # half a bar C, then D: he has arrived
            [p["slow_strings"].note(k, a, 1.22, 78) for k in (r, f, r + 12)]; [p["bass"].note(36, a, 1.2, 88)]; r, th, f = 50, 54, 57; a = T(8, 2)
        [p["slow_strings"].note(k, a, e - a, 76) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, e - a, 68) for k in (th + 12, f + 12)]
        if b not in (12, 13, 14, 15, 21): p["bass"].note(tones(b, 28)[0] if b != 8 else 38, a, e - a, 84)
        if b in (0, 3, 4, 5, 7, 11, 17, 18, 22, 23): [p["strings"].note(k, a, e - a, 74) for k in (r + 12, th + 12, f + 12, r + 24)]
    for b in (0, 4, 5, 7, 13, 17, 23): [p["choir"].note(k, T(b), 4 * BEAT, 80 if b in (4, 5) else 64) for k in tones(b, 57)]
    # 3 the hook; and the world that rolls itself up
    tune(p["horns"], "D4:1 A4:1.5 G4:.5 F4:1 | D4:1 F4:1 Bb4:2", 0, 0, 92); tune(p["violins"], "D5:1 A5:1.5 G5:.5 F5:1 | D5:1 F5:1 Bb5:2", 0, 0, 80); [p["trombones"].note(k, T(0), BEAT * 1.6, 66) for k in tones(0, 43)]; [p["timpani"].note(k, t, 1.2, v) for k, t, v in ((38, 0, 80), (34, T(1), 84))]
    tune(p["cello2"], "G3:1 A3:.5 Bb3:.5 D4:1 G4:1 | C4:1 D4:.5 E4:.5 G4:1 C5:1", 2, 0, 88); tune(p["horns"], "G4:1 C5:1 E5:1 F5:1", 3, 0, 92, -1 + 1)
    for j in range(16): p["strings"].note((67, 72, 76, 79)[j % 4] + 12 * (j // 8), T(3, j / 4), BEAT * 0.3, 60 + 3 * j)
    # 4 straight: the light goes on
    tune(p["violins"], "F#5:2 A5:2 | D6:3 C#6:1", 4, 0, 92); tune(p["horns"], "F#4:2 A4:2 | F#4:3 E4:1", 4, 0, 88); [p["trombones"].note(k, T(4), 4 * BEAT * 0.98, 84) for k in tones(4, 45)]; p["tuba"].note(38, T(4), 4 * BEAT, 92); [p["harp"].note(k, T(4) + 0.045 * j, 2.4, 88) for j, k in enumerate((50, 57, 62, 66, 69, 74, 78, 81, 86, 90, 93))]; [p["glock"].note(k, T(4, x), 1.5, 58) for k, x in ((90, 0), (93, 1), (98, 2), (93, 3))]
    # 5 round the globe; the race
    tune(p["violins"], "B5:1 D6:1 F#5:1 A5:1", 6, 0, 74); tune(p["cello2"], "G3:.75 D4:.75 G4:.5 F#4:1 D4:1", 6, 0, 84)
    tune(p["horns"], "D4:1 F4:1 Bb4:1.5 C5:.5 | C5:1 E5:1 D5:2", 7, 0, 100); tune(p["violins"], "D5:1 F5:1 Bb5:1.5 C6:.5 | C6:1 E6:1 D6:1.2", 7, 0, 90); [p["trombones"].note(k, T(7, x), BEAT * 0.4, 90 if x % 1 == 0 else 72) for x in (0, 0.75, 1.5, 2, 2.75, 3.5) for k in tones(7, 45)]; [p["trombones"].note(k, T(8, x), BEAT * 0.4, 92) for x in (0, 0.75, 1.5) for k in tones(8, 45)]
    # 6 the hand; between Africa and Madagascar
    [p[n].note(k, SETDOWN - 0.86 + j * BEAT / 2, 1.0, v) for j, k in enumerate((78, 81, 86, 90, 93, 86)) for n, v in (("harp", 78), ("celesta", 56))]
    tune(p["flute"] if "flute" in p else p["violins"], "B5:1 D6:.5 C6:.5 B5:1 G5:.5 A5:.5", 9, 0, 84); tune(p["cello2"], "G3:.5 G3:.25 G3:.25 B3:.5 D4:.5 G3:.5 G3:.25 G3:.25 D4:.5 B3:.5", 9, 0, 92, legato=0.6)
    # 7 the storm; they close
    tune(p["cello2"], "D3:.25 D3:.25 F3:.25 D3:.25 A3:.25 D3:.25 F3:.25 D3:.25 D3:.25 D3:.25 F3:.25 D3:.25 Bb3:.25 A3:.25 F3:.25 D3:.25 | Eb3:.25 Eb3:.25 G3:.25 Eb3:.25 Bb3:.25 Eb3:.25 G3:.25 Eb3:.25", 10, 0, 104, legato=0.7); tune(p["horns"], "D4:1.5 Eb4:.5 F4:2 | G4:1 Bb4:.35", 10, 0, 104); [p["trombones"].note(k, a, b - a, 104) for a, b, ks in ((T(10), T(10, 1.4), (38, 45, 50)), (T(10, 2), T(10, 3.4), (41, 45, 53)), (T(11), SLAM - 0.02, (39, 46, 51)), (SLAM, SILENT, (38, 39, 45, 50, 51))) for k in ks]; p["tuba"].note(26, SLAM, SILENT - SLAM, 118)
    p["tremolo"].note(74, STORM, SLAM - STORM, 92); p["tremolo"].note(75, T(11), SILENT - T(11), 104); [p["choir"].note(k, T(11), SILENT - T(11), 104) for k in (62, 63, 69, 74)]
    # 8 only ocean
    [p["oohs"].note(k, M["ocean"] - 0.1, 33.7 - M["ocean"], v) for k, v in ((74, 52), (81, 44))] if "oohs" in p else None; tune(p["violins"], "D6:4 | E6:2 A6:2", 13, -1, 50)
    # 9 the telephone: on tiptoe
    tune(p["pizz2"], "G4:.5 -:.5 B4:.5 D5:.5 -:.5 G5:.5 D5:.5 B4:.5 | E4:.5 -:.5 G4:.5 B4:.5 -:.5 E5:.5 B4:.5 G4:.5", 14, 0, 88, legato=0.6); tune(p["celesta"], "-:2 G5:.5 B5:.5 D6:1 | -:2 E5:.5 G5:.5 B5:1", 14, 0, 70)
    # 10 all the lines at once; one after the other goes
    for j in range(44):
        t = M["sure"] + j * BEAT / 8 * (1 if j < 0 else 1); t = M["sure"] + (42.2 - M["sure"]) * (j / 44) ** 0.86; b = int(t / (4 * BEAT)); r, th, f = tones(b, 62); p["harp"].note((r, th, f, r + 12, th + 12, f + 12)[j % 6] + 12 * (j // 22), t, 0.8, 54 + j); p["celesta"].note((r, f, th + 12, f + 12)[j % 4] + 12, t + 0.03, 0.6, 40 + j * 0.8)
    tune(p["horns"], "B3:1 D4:1 F#4:2 | A4:1 C#5:1 E5:.5", 16, 0, 92); tune(p["violins"], "F#5:2 B5:2 | C#6:2 E6:.5", 16, 0, 84); [p["trombones"].note(k, T(17, x), BEAT * 0.4, 84 + 6 * x) for x in (0, 1, 1.5, 2) for k in tones(17, 45)]
    [p[n].note(k + u, t, 1.4, v) for t, k in zip(LOST, (90, 88, 86, 83, 81, 79, 74)) for n, u, v in (("pizz2", -12, 104), ("celesta", 0, 84), ("glock", 0, 50))]
    # 11 ten minutes
    tune(p["cello2"], "D4:1.5 E4:.5 F#4:1 A4:1", 19, -1, 74); tune(p["celesta"], "D6:1 A5:1 F#5:1", 19, 0, 60)
    # 12 one wave too many
    p["tuba"].note(26, T(20) - 0.4, M["dont"] - T(20) + 0.3, 84); p["tremolo"].note(50, WAVE, M["dont"] - WAVE - 0.1, 78); p["tremolo"].note(51, WAVE + 0.5, M["dont"] - WAVE - 0.6, 70)
    # 13 from below; up again; the line comes back
    tune(p["celesta"], "D6:1 F6:1 Bb5:1 A5:1", 21, 0, 58); tune(p["horns"], "E4:1 G4:1 C5:2 | A4:1 D5:1 E5:1 A4:1", 22, 0, 84); tune(p["violins"], "G5:2 C6:2 | D6:1 E6:1 G6:1 A6:1", 22, 0, 80); [p["trombones"].note(k, T(23, x), BEAT * 0.42, 78 + 6 * x) for x in (0, 1, 2, 2.5, 3, 3.5) for k in tones(23, 45)]; p["timpani"].note(45, T(23, 3), BEAT * 1.0, 92)

    # ---- drums
    drums = buf(); hit = taiko(); low = np.concatenate([hit, np.zeros(SR)]); doum, slap, tone = frame_drum("doum"), djembe("slap"), djembe("tone"); tick = shaker()
    big = lambda t, g=1.0: (place(drums, hit, t, 0.95 * g, 0), place(drums, lowpass(taiko(1.0), 90), t + 0.012, 0.8 * g, 0))
    for t, g in ((0, 0.75), (T(1), 0.7), (T(2), 0.55), (T(3), 0.8), (T(3, 2), 0.7), (T(3, 3), 0.8), (T(3, 3.5), 0.9), (T(4), 1.5), (T(5), 0.6), (T(7), 1.2), (T(8), 1.1), (T(8, 1.5), 1.0), (T(10), 1.1), (SLAM, 1.05), (T(16), 0.7), (T(17), 1.0), (T(17, 2), 0.9), (LOST[-1], 0.8), (T(23), 0.9), (T(23, 2), 0.8), (T(23, 3), 0.9), (T(23, 3.5), 1.0)): big(t, g)
    def groove(a, b, g, busy=1.0):
        for s in range(int(round(a / (BEAT / 4))), int(round(b / (BEAT / 4)))):
            t, q = s * BEAT / 4, s % 16
            if q in (0, 6, 8): place(drums, doum, t, 0.72 * g, 0)
            if q in (4, 12): place(drums, slap, t, 0.42 * g, 0.12)
            if q in (3, 11, 14) and busy > 0.5: place(drums, tone, t, 0.20 * g, -0.25)
            place(drums, tick, t + rng.uniform(0, 0.004), (0.46 if q % 4 == 2 else 0.24) * g * busy, 0.35)
    groove(0, 2.4, 0.9); groove(T(5), T(7), 0.75); groove(T(7), 19.7, 1.1); groove(T(9) + 0.3, STORM, 1.0); groove(T(14), M["sure"], 0.50, 0.7); groove(M["sure"], 42.3, 0.9); groove(T(22, 2), DUR, 0.8)
    for s in range(int((SLAM - STORM) / (BEAT / 4))): place(drums, hit, STORM + s * BEAT / 4, (0.62 if s % 4 == 0 else 0.30 + 0.16 * (s % 2 == 0)) * (0.8 + 0.5 * s / 18), rng.uniform(-0.4, 0.4))
    for s in range(12): place(drums, hit, T(23, 1) + s * BEAT / 4, 0.16 + 0.045 * s, rng.uniform(-0.5, 0.5))
    # ---- a low voice under it all
    sub = buf(); tt = np.arange(N + TAIL * SR) / SR
    for b in range(24):
        if b in (12, 13, 21): continue
        f = 440 * 2 ** ((tones(b, 26)[0] - 69) / 12); a, e = T(b), min(T(b + 1), SILENT if b == 11 else 1e9, M["dont"] - 0.05 if b == 20 else 1e9); x = secs(e - a); y = (np.sin(2 * np.pi * f * x) + 0.25 * np.sin(4 * np.pi * f * x)) * np.minimum(1, x / 0.03) * np.minimum(1, (e - a - x) / 0.10); place(sub, y, a, 0.20 if b in (2, 9, 14, 15, 19) else 0.30)

    with ThreadPoolExecutor(4) as pool: played = dict(zip(p, pool.map(lambda k: p[k].play(DUR + TAIL), p)))
    level = dict(marimba=1.25, pizz=1.05, pizz2=0.90, slow_strings=0.95, slow2=0.85, strings=0.62, tremolo=0.8, cello=1, cello2=1.0, bass=0.68, horns=1.0, trombones=0.62, tuba=0.6, choir=0.95, oohs=0.8, harp=1.1, flute=0.8, violins=0.95, timpani=1.0, bells=0.6, celesta=0.95, glock=0.55)
    pan = dict(marimba=0, pizz=-0.25, pizz2=0.3, slow2=0.25, slow_strings=-0.15, cello2=0.3, horns=-0.35, trombones=0.35, harp=-0.45, violins=-0.3, celesta=0.4, glock=0.3, flute=0.15)
    dry, wet = buf(), buf()
    for k, x in played.items():
        n = min(len(x), len(dry)); a = pan.get(k, 0.0); y = x[:n] * level.get(k, 0.8) * np.array([min(1, 1 - a), min(1, 1 + a)]); far = 0.16 if k in ("marimba", "pizz", "pizz2", "bass", "cello2") else 0.34; dry[:n] += y * (1 - far); wet[:n] += y * far
    out = dry + reverb(wet, 2.6, 1.0) * 1.1 + drums * 0.62 + reverb(drums, 1.5, 1.0) * 0.12 + sub * 0.34
    gone = 1 - window(SILENT, M["ocean"] - 0.45, 0.004, 0.3) - window(M["dont"] - 0.02, CRASH + 0.2, 0.02, 0.3); under = window(CRASH + 0.2, RISE - 0.05, 0.05, 0.35)[:, None]; out = out * gone.clip(0, 1)[:, None]
    return circle(out * (1 - under) + lowpass(out, 520) * 1.5 * under)


# ---------------------------------------------------------------- the sounds of the scenes
def snap(size=1.0, f=2100):
    t = secs(0.10); return size * (np.sin(2 * np.pi * f * t) * np.exp(-t * 90) + bandpass(rng.standard_normal(len(t)), 1200, 7000) * np.exp(-t * 140) * 0.8)


def wood(size=1.0, f=620, d=0.5):
    """A blow on a flat strip: a clack, and the strip that trembles on."""
    t = secs(d); clack = bandpass(rng.standard_normal(len(t)), 900, 6500) * np.exp(-t * 130); body = sum(g * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, g, k in ((1, 1, 22), (2.76, 0.55, 34), (5.4, 0.3, 50))); twang = np.sin(2 * np.pi * np.cumsum(118 * np.exp(-t * 0.9)) / SR) * np.exp(-t * 7) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t * (1 - 0.3 * t))); return size * (clack + 0.8 * body + 0.55 * twang)


def paper(d=0.35, size=1.0):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(26): k = int(rng.uniform(0, 0.9) * n); y = bandpass(rng.standard_normal(700), 1500, 9000) * np.exp(-np.arange(700) / rng.uniform(40, 190)); m = min(700, n - k); x[k : k + m] += y[:m] * rng.uniform(0.1, 1)
    return size * x


def plip(f=700, size=1.0):
    """A drop falls into water."""
    t = secs(0.22); return size * np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * np.minimum(1, t / 0.09))) / SR) * np.exp(-t * 26) * np.minimum(1, t / 0.003)


def bubbles(a, b, count, gain):
    out = buf()
    for _ in range(count): place(out, plip(rng.uniform(180, 900), rng.uniform(0.2, 1)), a + (b - a) * rng.random() ** 1.5, gain, rng.uniform(-0.8, 0.8))
    return out


def impact(d=1.6, size=1.0):
    """Rock against ice: a blow in the stomach, cracks, falling pieces."""
    t = secs(d); n = len(t); x = np.sin(2 * np.pi * np.cumsum(34 + 70 * np.exp(-t * 14)) / SR) * np.exp(-t * 3.4) * 1.5 + lowpass(rng.standard_normal(n), 300) * np.exp(-t * 7) * 2.2 + bandpass(rng.standard_normal(n), 600, 5200) * np.exp(-t * 16) * 1.1
    for _ in range(46): k = int(rng.uniform(0.02, 0.85) ** 1.4 * n); y = secs(0.12); z = (bandpass(rng.standard_normal(len(y)), 1400, 9000) * np.exp(-y * 70) + 0.5 * np.sin(2 * np.pi * rng.uniform(1800, 5200) * y) * np.exp(-y * 50)); m = min(len(z), n - k); x[k : k + m] += z[:m] * rng.uniform(0.1, 0.7) * np.exp(-k / n * 1.6)
    return size * x


def gull(size=1.0):
    t = secs(0.55); f = 1500 + 700 * np.sin(np.pi * np.minimum(1, t / 0.42)) ** 1.5; ph = 2 * np.pi * np.cumsum(f) / SR; return size * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * np.minimum(1, t / 0.5)) * (0.75 + 0.25 * np.sin(2 * np.pi * 29 * t))


def effects():
    free = buf()                                                    # blows in the gaps of the voice: the mix does not bow under them
    out = buf(); put = lambda x, t, g=1.0, p=0.0: place(out, x, max(0, t), g, p); L = DUR
    def bed(x, a, gain, shape): n = min(len(x), len(out) - int(a * SR)); i = int(a * SR); out[i : i + n] += x[:n] * gain * shape[i : i + n, None]
    # 1 the flat world: far falling water, wind; it begins at the end of the film already
    d = L - RISE + 9.2; x = noise(d, 180, 1500) * (0.75 + 0.25 * slowly(int(d * SR), 0.8))[:, None] + noise(d, 1500, 6000) * 0.34 + noise(d, 45, 170) * 1.3; a = RISE - 0.1; y = np.zeros((N + TAIL * SR + SR * 12, 2)); y[int(a * SR) : int(a * SR) + len(x)] = x; t = np.arange(len(y)) / SR
    y *= np.interp(t, [a, a + 0.5, a + 3.4, L, L + 1.4, L + 5.6, L + 6.6, L + 8.6], [0, 0.85, 0.36, 0.30, 0.72, 0.95, 0.62, 0.0])[:, None]; y = y * 0.115; out[:] += y[: len(out)]; out[: len(y) - N][: SR * 12] += 0; ring = y[len(out) :]; out[TAIL * SR : TAIL * SR + len(ring)] += ring
    put(rush(1.7, 260, 2600, 0.30, (-0.2, 0.3)), 0.05, 0.42); put(rush(1.5, 200, 1700, 0.75, (0.4, -0.1)), L - 1.6, 0.34); put(splash(0.5), L - 0.55, 0.20, 0.2); put(paper(0.4, 0.5), L - 0.2, 0.25)
    # 2 the world rolls itself up
    t = secs(3.3); u = t / 3.3; x = (lowpass(rng.standard_normal(len(t)), 120) * 2.6 + np.sin(2 * np.pi * np.cumsum(30 + 46 * u**2) / SR) * 0.9) * np.sin(np.pi * np.minimum(1, u * 0.98)) ** 1.2; put(x, M["isnt"] - 0.4, 0.42); put(creak(2.6, 62, 1.0), M["isnt"] - 0.1, 0.16, -0.3); put(creak(1.6, 90, 0.8), M["isnt"] + 1.2, 0.13, 0.35); put(rush(3.0, 160, 3600, 0.90, (-0.6, 0.6)), M["isnt"] + 0.1, 0.50); put(impact(1.4, 0.45), 9.60, 0.50); out[:] += shimmer(9.6, 11.4, 60, 0.020)
    # 3 the ruler; round the globe; two pins
    put(rush(0.42, 500, 3200, 0.85, (0, 0)), RULER - 0.40, 0.36); put(wood(1.0), RULER, 0.62); put(rush(0.45, 400, 2400, 0.4, (0, 0)), M["longest"] - 0.62, 0.24); put(rush(2.2, 200, 1500, 0.5, (-0.7, 0.7)), M["longest"] - 0.2, 0.34)
    for t0, f in ((M["from"] + 0.22, 520), (M["from"] + 1.18, 620)): put(rush(0.26, 700, 3600, 0.92), t0 - 0.24, 0.26); put(wood(0.8, f, 0.22), t0, 0.50); put(plip(420, 0.5), t0 + 0.05, 0.22)
    # 4 the race
    d = 19.9 - (M["far"] - 0.4); n = int(d * SR); q = np.linspace(0, 1, n); x = noise(d, 300, 2400) * (np.sin(np.pi * q**0.8) ** 1.5)[:, None] * 0.55 + noise(d, 1800, 7000) * (np.sin(np.pi * q**0.8) ** 3)[:, None] * 0.30; put(x, M["far"] - 0.4, 0.42)
    for i in range(7): put(rush(0.5, 300, 2600, 0.5, (0.9 * (-1) ** i, -0.9 * (-1) ** i)), M["far"] + 0.75 + 0.36 * i, 0.28)
    put(rush(0.55, 300, 3000, 0.9), M["karachi"] - 0.82, 0.34)
    # 5 the hand sets the boat down: soft sea, paper, a drop
    shore = window(M["karachi"] - 0.35, STORM, 0.10, 0.10); bed(sea(6.0, 0.35), M["karachi"] - 0.5, 0.115, shore); put(paper(0.5, 0.9), M["karachi"] - 0.28, 0.42, 0.1); put(paper(0.25, 0.6), SETDOWN + 0.10, 0.34, 0.1); put(splash(0.5), SETDOWN, 0.42); [put(plip(rng.uniform(420, 980), 0.6), SETDOWN + 0.05 + 0.42 * rng.random(), 0.22, rng.uniform(-0.5, 0.5)) for _ in range(11)]; put(gull(0.5), M["karachi"] + 0.62, 0.055, -0.6)
    put(rush(0.55, 300, 3400, 0.80, (0, 0.9)), DASH, 0.55); d = STORM - M["slip"] + 0.2; bed(noise(d, 500, 5200) * (0.7 + 0.3 * slowly(int(d * SR), 5))[:, None], M["slip"] - 0.14, 0.16, window(M["slip"] - 0.14, STORM, 0.05, 0.05)); put(gull(0.6), M["slip"] + 0.72, 0.075, 0.6); put(gull(0.5), M["slip"] + 1.45, 0.06, -0.6)
    # 6 the storm; rock and ice close; then nothing
    d = SILENT - STORM + 0.1; w = window(STORM, SILENT, 0.06, 0.004); bed(sea(d, 1.7), STORM - 0.05, 0.36, w); x = np.zeros((int(d * SR), 2)); u = np.arange(len(x)) / SR
    for f, s in ((320, 0.7), (470, 0.9), (690, 0.55)): x += (bandpass(rng.standard_normal(len(x)), f * 0.94, f * 1.06, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * s * u + f)) * 2.2)[:, None]
    bed(x, STORM - 0.05, 0.15, w); put(impact(1.3, 0.35), STORM + 0.02, 0.40); put(rush(1.15, 250, 2800, 0.45, (-0.5, 0.5)), SLAM - 0.95, 0.42); put(creak(1.0, 40, 1.2), SLAM - 1.0, 0.22); put(impact(1.8, 1.0)[: int((SILENT - SLAM) * SR)], SLAM, 0.34); put(splash(1.0), SLAM + 0.40, 0.40)
    # 7 nothing: one drop
    put(plip(880, 0.6), M["nothing"] + 0.92, 0.10, 0.1); put(rush(2.9, 120, 900, 0.75), M["ocean"] - 0.1, 0.30)
    # 8 the telephone
    put(rush(0.5, 400, 1800, 0.4), M["posted"] - 0.2, 0.18); put(snap(0.9, 1500), TAP, 0.34, 0.2); [put(plip(330 * 2 ** ((i % 12) / 12 * 1.0 + i / 40), 0.55), TAP + 0.02 + 1.35 * (i / 46) ** 0.8, 0.13, rng.uniform(-0.7, 0.7)) for i in range(46)]; put(rush(0.8, 260, 2400, 0.8), M["sure"] - 1.0, 0.28)
    # 9 all the lines; chunk after chunk is thrown away
    [put(snap(0.4, rng.uniform(1500, 4200)), M["sure"] + 3.1 * (i / 90) ** 0.75, 0.055, rng.uniform(-0.9, 0.9)) for i in range(90)]; put(rush(3.4, 200, 4200, 0.93, (-0.5, 0.5)), M["sure"], 0.40)
    for i, t0 in enumerate(LOST): put(rush(0.26, 500, 4200, 0.25, (0.6 * (-1) ** i, -0.6 * (-1) ** i)), t0, 0.40); put(snap(1.0, 900 + 120 * i), t0, 0.24)
    # 10 the laptop: keys, the clock, its bell
    [put(snap(0.5, rng.uniform(700, 1100)), KEYS + 0.35 + 1.15 * i / 13 + rng.uniform(0, 0.03), 0.14, rng.uniform(-0.3, 0.3)) for i in range(14)]; t0, step = KEYS + 0.95, 0.15
    while t0 < RING - 0.02: put(snap(0.55, 3400 if int(t0 / 0.15) % 2 else 2700), t0, 0.16, 0.2); t0 += step
    t = secs(0.62); bell = sum(g * np.sin(2 * np.pi * f * t) for f, g in ((2093, 1), (3150, 0.6), (4720, 0.35), (6200, 0.2))) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 21 * t))) * np.minimum(1, t / 0.004) * np.exp(-t * 3.2); put(bell, RING, 0.30, 0.2)
    # 11 the wave: it comes, he says please, it breaks
    d = CRASH - WAVE + 0.1; n = int(d * SR); q = np.linspace(0, 1, n); x = noise(d, 30, 160) * (0.35 + 2.4 * q**1.6)[:, None] + noise(d, 160, 900) * (0.12 + 1.3 * q**2.4)[:, None] + noise(d, 1500, 7000) * (0.06 + 0.55 * q**3.2)[:, None]; bed(x, WAVE, 0.30, window(WAVE, CRASH, 0.1, 0.03))
    t = secs(2.2); x = np.stack([lowpass(rng.standard_normal(len(t)), 240) * 3.0 * np.exp(-t * 3.0) + bandpass(rng.standard_normal(len(t)), 240, 6500) * 1.5 * np.exp(-t * 5.0) for _ in range(2)], 1) * np.minimum(1, t / 0.02)[:, None]; place(free, x, CRASH - 0.10, 1.05)
    d = RISE - CRASH + 0.2; bed(noise(d, 40, 340) * (0.8 + 0.2 * slowly(int(d * SR), 1.5))[:, None], CRASH, 0.17, window(CRASH + 0.3, RISE, 0.4, 0.1)); out[:] += bubbles(CRASH + 0.25, RISE - 0.1, 90, 0.17); put(rush(0.9, 200, 1500, 0.9), RISE - 0.85, 0.32); place(free, splash(1.1), RISE - 0.02, 0.55)
    return circle(out), circle(free)


def follow(x, seconds):
    """Loudness over time."""
    n = int(seconds * SR); return np.sqrt(uniform_filter1d(x**2, n).clip(1e-12))


def make_room(voice, bed, clear=11.0):
    """The music bows to the narrator, slowly: it begins to go down a little before he speaks, stays down through his short breaths and
    comes back over more than a second, so that nobody hears it move. Only the part of the sound where words live is touched."""
    low = sosfiltfilt(butter(2, 220, "low", fs=SR, output="sos"), bed, axis=0); high = sosfiltfilt(butter(2, 5600, "high", fs=SR, output="sos"), bed, axis=0); mid = bed - low - high
    speech = follow(sosfiltfilt(butter(2, [350, 4500], "band", fs=SR, output="sos"), voice), 0.5); speech = maximum_filter1d(speech, int(1.1 * SR)); talk = np.clip((speech - 0.010) / 0.035, 0, 1)
    need = np.clip(speech / (follow(mid.mean(1), 0.45) * 10 ** (clear / 20)), 0.22, 1); gain = 1 - talk * (1 - need); gain = minimum_filter1d(gain, int(0.30 * SR)); gain = np.exp(sosfiltfilt(butter(1, 0.75, "low", fs=SR, output="sos"), np.log(np.r_[gain[::-1][: 4 * SR][::-1], gain, gain[: 4 * SR]])))[4 * SR : -4 * SR].clip(0.2, 1)
    quick = np.clip(speech / (follow(mid.mean(1), 0.08) * 10 ** ((clear - 4) / 20)), 0.35, 1); quick = sosfiltfilt(butter(1, 6, "low", fs=SR, output="sos"), 1 - talk * (1 - np.minimum(1, quick / gain))).clip(0.35, 1)          # a single loud blow may not cover a word
    return low * (1 - 0.18 * talk)[:, None] + mid * (gain * quick)[:, None] + high * np.sqrt(gain)[:, None]


def main():
    voice, _ = sf.read(ROOT / "audio" / "out" / "voice.wav"); pool = ProcessPoolExecutor(2); a, b = pool.submit(effects), pool.submit(music); (fx, free), score = a.result(), b.result(); pool.shutdown(); score = highpass(score, 30); fx = highpass(fx, 28); free = highpass(free, 34); voice = voice * 2.75
    # quiet scenes come nearer, loud ones step back a little: a slow hand on the fader, never a jump
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); score = score * ((0.085 / level) ** 0.45).clip(0.4, 2.6)[:, None] * 1.12; fx = fx * 1.12
    deep = lambda x: x - 0.66 * sosfiltfilt(butter(2, 64, "low", fs=SR, output="sos"), x, axis=0); score, fx = deep(score), deep(fx)          # what only shakes the loudspeaker makes the rest smaller
    both = make_room(voice, score + fx, 13.0) + free; parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
    mix = np.tanh(sum(parts.values()) * 0.92) * MIX_LEVEL; assert np.abs(mix).max() < 0.96, np.abs(mix).max(); (ROOT / "public" / "audio").mkdir(parents=True, exist_ok=True); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        (ROOT / "out").mkdir(exist_ok=True); sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()); names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):9s}{a:6.2f}  music {db(score[s]):6.1f}  effects {db(fx[s]):6.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
