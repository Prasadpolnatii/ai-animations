"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

One pulse, 25 bars. The same soft pulse of eighth notes runs from the first second to the last; what plays it changes
with the scene, but it never stops, and the last bar leads into the first. Four notes are the seed of everything: two that are the same
(counted, counted), one high (weighed), one that splits (divided). The narrator is never covered: the music bows slowly, it does not jump.
"""
import json
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from clock import SCORE, film, stage
from instruments import SR, bandpass, djembe, env, frame_drum, highpass, lowpass, place, pluck, reverb, rng, taiko
from orchestra import Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
M, DUR, BEAT = SCORE["marks"], SCORE["duration"], SCORE["beat"]
TAIL = 6


def bars():
    """The first beat of every bar. The piece has 25 bars of four beats, written on the clock of the stage (3.2 s a bar). Where the narrator is a beat
    ahead of it or behind, one bar is a beat shorter or longer: the pulse never changes, and the harmonies still change with the scenes."""
    total, at = round(DUR / BEAT), [0]
    want = film(np.arange(26) * 3.2) / BEAT
    for b in range(1, 25):
        plain = at[-1] + 4
        off = want[b] - plain
        at.append(plain + (1 if off > 0.8 else -1 if off < -0.8 else 0))
    at.append(total)
    assert 2 <= at[-1] - at[-2] <= 6, at
    return np.array(at)


AT = bars()
long = lambda b: int(AT[b + 1] - AT[b])                                        # how many beats this bar has
N = round(DUR * SR)
MIX_LEVEL = 0.95
ease = lambda x: x * x * (3 - 2 * x)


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


def sound(name, a=0.0, b=None, fade=0.02, rate=1.0, back=False):
    x, _ = sf.read(ROOT / "audio" / "sounds" / f"{name}.wav", always_2d=True); x = x[int(a * SR) : int(b * SR) if b else None].copy()
    if rate != 1.0:
        t = np.arange(int(len(x) / rate)) * rate; x = np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in range(2)], 1)
    n = min(int(fade * SR), len(x) // 2); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]; return x[::-1] if back else x


def secs(d):
    return np.arange(int(d * SR)) / SR


# ---------------------------------------------------------------- the music
# The numbers of seconds in this part are moments of the stage; film() says when they are seen (audio/clock.py)
ROOTS = "D D Bb G D Eb D G A D Bb G A D Bb C D Eb G A D Bb F C D".split()                 # one harmony a bar
KIND = "m m M m m M m m M m M m M m M M m M m M m M M M m".split()
STEP = {"C": 0, "D": 2, "Eb": 3, "E": 4, "F": 5, "G": 7, "A": 9, "Bb": 10}


def tones(bar, low=48):
    """Root, third, fifth of a bar, as piano keys from `low` upward."""
    r = STEP[ROOTS[bar % 25]]; k = low + (r - low) % 12; return k, k + (3 if KIND[bar % 25] == "m" else 4), k + 7


def music():
    names = "cello pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp santur oud ney reed violins timpani taiko bells celesta glock".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), harp2=Part("harp"), slow2=Part("slow_strings"))
    T = lambda bar, beat=0.0: (AT[bar] + beat) * BEAT
    F_ = lambda *p: [(film(a), v) for a, v in p]

    def tune(part, text, bar, beat=0.0, v=84, up=0):
        """A melody, "|" between its bars: every bar of it starts with the bar of the piece, whatever its length."""
        out, rows = [], text.split("|")
        for i, row in enumerate(rows):
            t, stop = T(bar + i, beat), T(bar + i + 1, beat) if i + 1 < len(rows) else 1e9
            for w in row.split():
                n, b = w.split(":")
                if t < stop - 0.01: out.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t))
                t += float(b) * BEAT
        part.line(out + [(None, t)], v, 0.98)

    # 1 the pulse: eighth notes without end. Cello under everything, harp or plucked strings above it
    loud = curve(*F_((0, 68), (4.4, 72), (7.6, 76), (11.6, 72), (16, 68), (21.2, 74), (27.2, 68), (30.5, 56), (36, 58), (39.6, 78), (48, 84), (52.2, 60), (54.8, 64), (60, 72), (62.4, 84), (64.8, 80), (67.2, 60), (70.8, 72), (72, 82), (76, 70), (80, 68)))
    for h in range(round(DUR / (BEAT / 2))):
        t = h * BEAT / 2; bar = int(np.searchsorted(AT, h / 2, "right")) - 1; i = h - 2 * int(AT[bar]); r, th, f = tones(bar, 38); k = (r, r, f, r, r + 12, r, f, r)[i % 8]; v = loud[int(t * SR)] * (1.12 if i == 0 else 1.0 if i % 2 == 0 else 0.84) * rng.uniform(0.95, 1.05); p["cello"].note(k, t + rng.uniform(0, 0.006), BEAT * 0.40, v)
        R, TH, F = tones(bar, 57); q = (R, F, R + 12, F, TH + 12, F, R + 12, F)[i % 8]; g = v * 0.80
        if t < M["city"] or M["daniel"] <= t < M["light"]: p["pizz"].note(q, t, BEAT * 0.5, g * (0.75 if t < M["turn"] else 0.95))
        else: p["harp"].note(q, t, BEAT * 1.2, g); (p["harp2"].note(q + 12, t, BEAT, g * 0.62) if i % 2 == 0 and (M["dig"] <= t < M["second"] or M["ruin"] <= t < M["like"]) else None)
    # 2 long strings: one harmony grows out of the other
    sw = F_((0, 56), (4.0, 64), (7.6, 78), (11.6, 68), (15.4, 70), (17, 76), (21, 82), (23.2, 70), (27, 72), (29.6, 64), (36, 64), (39.6, 76), (46.4, 88), (49.5, 84), (52.5, 62), (54.8, 64), (60, 74), (62.4, 82), (64.8, 86), (67.2, 70), (70.4, 72), (72.2, 92), (75, 78), (78, 60), (80, 56))
    for name in ("slow_strings", "slow2", "strings", "bass"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[name].swell(a, b, x, y)
    for b in range(25):
        r, th, f = tones(b, 50); d = long(b) * BEAT * 1.06; [p["slow_strings"].note(k, T(b), d, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, T(b), d, 66) for k in (th + 12, f + 12)]; p["bass"].note(tones(b, 28)[0], T(b), d, 82)
        if b in (2, 3, 13, 14, 15, 22, 23): [p["strings"].note(k, T(b), d, 70) for k in (r + 12, th + 12, f + 12, r + 24)]
    # 3 the four notes
    seed = lambda part, a, up=0, v=78, step=BEAT, last=1.6: [part.note(k + up, a + i * step, step * (last if i == 3 else 1.1), v) for i, k in enumerate((74, 74, 81, 75))] + [part.note(82 + up, a + 3 * step, step * last, v * 0.8)]
    seed(p["celesta"], T(0, 1), 0, 66); seed(p["harp"], T(0, 1), -12, 78); seed(p["harp"], T(1, 1.5), -12, 66)
    for k, m in ((74, "one"), (74, "two"), (81, "weigh"), (75, "divide")): [p[n].note(k + u, M[m], 2.6, v) for n, u, v in (("bells", 0, 78), ("celesta", 12, 72), ("harp", -12, 88), ("santur", 0, 66))]
    [p[n].note(82, M["divide"], 2.6, 66) for n in ("bells", "celesta")]
    write = film(16.7); [p[n].note(k + u, film(16.7 + 0.62 * i), 1.8, v) for i, k in enumerate((74, 74, 81, 75)) for n, u, v in (("bells", 0, 62), ("glock", 12, 48), ("choir", -12, 58))]
    # 4 Babylon by night: voices, a reed flute
    for b in (2, 3): r, th, f = tones(b, 55); [p["choir"].note(k, T(b), long(b) * BEAT * 1.05, 66) for k in (r, th, f)]
    tune(p["ney"], "A4:.5 Bb4:.5 A4:1 F4:.5 G4:.5 A4:1 | D5:1.5 C5:.5 Bb4:1 A4:1", 2, 1.5, 74)
    # 5 the feast: lute and dulcimer over the same pulse
    for j, n in enumerate("D4 F4 G4 A4 Bb4 A4 G4 F4 A4 G4 F4 Eb4 D4 Eb4 F4 D4".split()): p["oud"].note(n, M["hall"] + j * BEAT / 4, 0.4, 76 if j % 4 == 0 else 60); p["santur"].note(n[:-1] + str(int(n[-1]) + 1), M["hall"] + 2 * BEAT + j * BEAT / 4 * 0.75 + 0.02, 0.45, 52 if j % 2 else 64)
    # 6 fear: high trembling strings, voices without words
    [p["tremolo"].swell(film(a), film(b), x, y) for a, b, x, y in ((16.6, 21.2, 34, 92), (21.2, 23.2, 92, 60), (23.2, 27.2, 60, 78), (27.2, 29.6, 78, 96))]; [p["tremolo"].note(k, film(a), film(a + d) - film(a), 70) for k, a, d in ((74, 16.6, 4.8), (75, 19.2, 4.0), (81, 21.2, 2.2), (74, 23.2, 4.0), (79, 23.2, 2.4), (76, 25.6, 1.8), (82, 27.2, 2.4), (86, 27.2, 2.4))]
    for b, v in ((5, 62), (6, 70)): r, th, f = tones(b, 55); [p["oohs"].note(k, T(b), long(b) * BEAT * 1.05, v) for k in (r, th, f)]
    tune(p["cello2"], "G3:1.5 A3:.5 Bb3:1 D4:1 | C#4:2 E4:2", 7, 1, 80)
    # 7 two thousand years: a reed, far away
    tune(p["reed"], "D5:2 C5:.5 Bb4:.5 A4:1 | Bb4:1 A4:.5 G4:.5 F4:2 | G4:1 A4:1 Bb4:1 G4:1", 9, 1, 66)
    seed(p["harp"], T(11, 1.0), 0, 62, BEAT, 2.4)
    # 8 the map: the same four notes become a march
    march = "E4:2 F4:1 E4:1 | D4:1.5 E4:.5 F4:1 A4:1 | Bb4:2 A4:1 F4:1 | G4:1.5 A4:.5 G4:1 E4:1 | D4:3"
    tune(p["horns"], march, 12, 0, 74); tune(p["violins"], march, 12, 0, 60, 1); [p["trombones"].note(k, T(b), long(b) * BEAT * 1.02, 58) for b in (13, 14, 15) for k in tones(b, 43)]; [p["tuba"].note(tones(b, 31)[0], T(b), long(b) * BEAT * 0.98, 70) for b in (13, 14, 15)]
    for b in (14, 15): r, th, f = tones(b, 57); [p["choir"].note(k, T(b), long(b) * BEAT * 1.04, 64) for k in (r, th, f)]
    # 9 Daniel, and the scales
    for b in (16, 17): r, th, f = tones(b, 50); [p["choir"].note(k, T(b), long(b) * BEAT * 1.05, 50) for k in (r, f)]
    tune(p["ney"], "D5:1 Eb5:.5 D5:.5 C5:1 | A4:2", 16, 0.5, 62)
    p["tremolo"].swell(film(59.4), M["river"], 40, 84); [p["tremolo"].note(k, film(59.4), M["river"] - film(59.4), 66) for k in (73, 76, 81)]
    # 10 the army
    for j in range(11): p["trombones"].note((38, 38, 39, 38, 38, 41, 39, 38)[j % 8], T(19, 0.5 + j / 2), 0.26, 44 + 4 * j); p["tuba"].note(26, T(19, 0.5 + j / 2), 0.26, 46 + 4 * j)
    # 11 daylight, and what stays
    tune(p["ney"], "A4:1 D5:1.5 C5:.5 | Bb4:1.5 A4:.5 F4:2", 20, 2, 66)
    end = "A4:1 C5:1 F5:2 | E5:1.5 D5:.5 C5:1 G4:1 | A4:3"
    tune(p["horns"], end, 22, 0, 76); tune(p["violins"], end, 22, 0, 70, 1); tune(p["violins"], end, 22, 0, 60, 0); [p["choir"].note(k, T(b), long(b) * BEAT * 1.05, 74) for b in (22, 23) for k in tones(b, 57)]; [p["trombones"].note(k, T(b), long(b) * BEAT * 1.02, 60) for b in (22, 23) for k in tones(b, 45)]
    seed(p["celesta"], T(24, 0), 0, 56)
    # 12 drums: a heart, a drum, a march
    drum = lambda t, v, k="D2": (p["taiko"].note(k, t, 0.6, v), p["taiko"].note("A1", t, 0.6, v * 0.8))
    for b in range(25):
        for beat, g in ((0, 1.0), (0.36, 0.62), (2, 0.86), (2.36, 0.52)): v = (50 if b < 2 else 64 if b < 6 else 74 if b < 9 else 34 if b < 12 else 66 if b < 16 else 46 if b < 19 else 60 if b < 20 else 40 if b < 22 else 60) * g; p["timpani"].note("D2" if ROOTS[b] not in ("A", "C") else "A1", T(b, beat), 0.7, v)
    for t, v in ((M["turn"], 74), (M["city"], 104), (M["hall"], 72), (M["hand"], 100), (M["nobody"], 84), (M["king"], 78), (M["drop"], 96), (M["dig"], 84), (M["clay"], 70), (M["son"], 108), (T(13), 96), (M["father"], 112), (M["first"], 108), (M["second"], 110), (M["third"], 116), (M["one"], 86), (M["two"], 86), (M["weigh"], 92), (M["divide"], 104), (M["light"], 82), (M["river"], 96), (M["fall"], 118), (T(23), 96)): drum(t, v)
    for h in range(int(2 * M["son"] / BEAT) + 4, int((M["daniel"] - 0.15) / (BEAT / 2)) + 1): j = int(h - 2 * AT[np.searchsorted(AT, h / 2, "right") - 1]); drum(h * BEAT / 2, ((84, 54, 66, 56) if h * BEAT / 2 > M["father"] - 0.05 else (74, 48, 60, 50))[j % 4])          # the march
    for j in range(11): drum(T(19, 0.5 + j / 2), 36 + 6 * j)
    for j in range(9): drum(M["fall"] + BEAT + j * BEAT / 2, (76, 50, 62, 52)[j % 4])
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.92, cello2=.95, pizz=.80, slow_strings=.62, slow2=.50, strings=.40, tremolo=.34, bass=.80, horns=.62, trombones=.50, tuba=.62, choir=.62, oohs=.50, harp=.85, harp2=.45, santur=.42, oud=.62, ney=.58, reed=.52, violins=.42, timpani=.80, taiko=.92, bells=.40, celesta=.62, glock=.26)
    pan = dict(cello=.18, cello2=-.10, pizz=-.25, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, trombones=.3, tuba=.2, choir=0, oohs=0, harp=-.35, harp2=.4, santur=.35, oud=-.2, ney=.1, reed=-.12, violins=-.35, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += feast_drums(); wet = reverb(dry, 3.4, 1.0); m = min(len(wet), len(dry)); out = dry; out[:m] = dry[:m] * 0.80 + wet[:m] * 0.34; return circle(out)


def feast_drums():
    """Frame drums at the king's table; they walk on under the map."""
    out = buf()
    for a, b, g in ((M["hall"], M["hand"], 0.22), (AT[13] * BEAT, M["daniel"], 0.30), (AT[19] * BEAT, M["ruin"], 0.22)):
        for i in range(int((b - a) / (BEAT / 4))):
            c = "D.t.t.D.D.t.tkt."[i % 16]; t = a + i * BEAT / 4; u = min(1, (t - a) / 0.95 + 0.35) * min(1, (b - t) / 1.25 + 0.25)          # it comes and goes, it is never switched
            if c == "D": place(out, djembe("bass"), t, g * u, 0.1)
            elif c == "t": place(out, djembe("tone"), t, g * u * 0.55, -0.2)
            elif c == "k": place(out, djembe("slap"), t, g * u * 0.5, 0.25)
    return out


# ---------------------------------------------------------------- the sounds of things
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


def footfall(size=1.0, wet=0.0):
    t = secs(0.20); x = np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t * 60)) / SR) * np.exp(-t * 34) * 0.9 + bandpass(rng.standard_normal(len(t)), 260, 2100) * np.exp(-t * 42) * np.minimum(1, t / 0.006) * 0.9
    return size * (x + wet * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-t * 24) * 0.8)


def fire(a, b, gain):
    out = buf(); d = b - a; place(out, noise(d, 90, 620) * (slowly(int(d * SR), 9, 0.3) * env(int(d * SR), 0.2, 0.2))[:, None], a, gain * 0.7)
    for _ in range(int(d * 26)): t = secs(0.03); place(out, bandpass(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * rng.uniform(120, 420)), a + d * rng.random(), gain * rng.uniform(0.3, 2.4), rng.uniform(-0.3, 0.3))
    return out


def hum(d, f=55.0):
    t = secs(d); return np.stack([sum(g * np.sin(2 * np.pi * f * m * (1 + 0.0007 * s) * t + s) for m, g in ((1, 1), (2, 0.35), (3, 0.12), (1.5, 0.25))) for s in (-1, 1)], 1)



def knock(f=1900, d=0.09, size=1.0):
    """Glazed brick on glazed brick."""
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 60), (1.62, 0.6, 80), (2.41, 0.4, 110))) * 0.5 + bandpass(rng.standard_normal(len(t)), 700, 5200) * np.exp(-t * 140))


def stone(size=1.0, f=170):
    """Something heavy lands."""
    t = secs(0.55); return size * (np.sin(2 * np.pi * np.cumsum(f * 0.45 + f * np.exp(-t * 40)) / SR) * np.exp(-t * 14) + 0.7 * bandpass(rng.standard_normal(len(t)), 140, 1700) * np.exp(-t * 26))


def gold(f=1250, d=2.2, size=1.0):
    """Struck gold: a long pure ring."""
    t = secs(d); return size * sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 2.0), (2.76, 0.55, 3.4), (5.4, 0.28, 6), (8.93, 0.12, 10))) * np.minimum(1, t / 0.002)


def growl(d=1.5):
    """A lion, far down in the chest."""
    t = secs(d); f = 62 + 26 * np.sin(np.pi * np.minimum(1, t / d)) ** 0.8; ph = 2 * np.pi * np.cumsum(f * (1 + 0.05 * lowpass(rng.standard_normal(len(t)), 30) * 8)) / SR; src = np.maximum(0, np.sin(ph)) ** 5 * (0.75 + 0.5 * np.sin(2 * np.pi * 23 * t)); y = bandpass(src, 90, 420) * 2.4 + bandpass(src, 420, 1100) * 1.5 + bandpass(rng.standard_normal(len(t)) * src, 300, 2600) * 1.1; return y * np.sin(np.pi * np.minimum(1, t / d)) ** 0.7


def murmur(d, fear=0.0):
    """A thousand people: hundreds of small pieces of speech, none of them a word."""
    v = [sf.read(ROOT / "audio" / "takes" / f"{k}.wav")[0] for k in "BCD"]; out = np.zeros((int(d * SR) + SR, 2)); dice = np.random.default_rng(5)
    for _ in range(int(d * 95)):
        x = v[dice.integers(3)]; n = int(dice.uniform(0.10, 0.34) * 24000); a = dice.integers(0, len(x) - n); rate = dice.uniform(0.62, 1.55 + 0.35 * fear) * 0.5; g = x[a : a + n] * np.hanning(n); g = np.interp(np.arange(int(n / rate)) * rate, np.arange(n), g); k = int(dice.uniform(0, d) * SR); m = min(len(g), len(out) - k); pan_ = dice.uniform(0.15, 0.85); out[k : k + m] += (g[::-1] if dice.random() < 0.5 else g)[:m, None] * np.array([1 - pan_, pan_]) * dice.uniform(0.3, 1)
    return np.stack([bandpass(out[:, c], 170, 2300 + 900 * fear) for c in range(2)], 1)[: int(d * SR)] * 0.55


def scratch(d):
    """A finger goes through plaster."""
    n = int(d * SR); return noise(d, 700, 5200) * (slowly(n, 17, 0.10) ** 1.6)[:, None] + noise(d, 160, 700) * (slowly(n, 9, 0.2))[:, None] * 0.8


def spray(d):
    """Paint from a can."""
    n = int(d * SR); return noise(d, 2600, 11000) * (np.minimum(1, np.arange(n) / SR / 0.03) * np.minimum(1, np.arange(n)[::-1] / SR / 0.05) * (0.8 + 0.2 * slowly(n, 24, 0)))[:, None]


def heart(size=1.0):
    t = secs(0.42); one = lambda s: np.where(t > s, np.sin(2 * np.pi * np.cumsum(46 + 40 * np.exp(-np.maximum(0, t - s) * 45)) / SR) * np.exp(-np.maximum(0, t - s) * 17), 0); return size * (one(0) + 0.7 * one(0.19))


def splash(size=1.0):
    t = secs(1.3); return size * (bandpass(rng.standard_normal(len(t)), 260, 6200) * np.exp(-t * 7) * np.minimum(1, t / 0.008) + np.sin(2 * np.pi * np.cumsum(300 * np.exp(-t * 9) + 70) / SR) * np.exp(-t * 11) * 0.8 + 0.5 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.32) / 0.16) ** 2))


def effects():
    """Every sound belongs to something seen, so all times here are moments of the stage; film() says when they are heard (audio/clock.py)."""
    out = buf(); q = SCORE["stage"]; span = lambda a, d: max(0.02, film(a + d) - film(a)); put = lambda a, x, g, pan=0.0: place(out, x(a) if callable(x) else x, max(0.0, film(a)), g, pan)
    swish = lambda d, *c, **k: lambda a: rush(span(a, d), *c, **k)                 # a sound that lasts as long as its movement: it is made when it is known where it begins
    during = lambda d, make, *c: lambda a: make(span(a, d), *c)
    bed = lambda a, b, x, g, rise=0.4, fall=0.4: (lambda s, e_: place(out, x(e_ - s) * env(int((e_ - s) * SR), max(0.02, film(a) - s), max(0.02, e_ - film(b)))[:, None], s, g))(max(0.0, film(a - rise)), film(b + fall))
    # 1 a street at night, rain
    rain = lambda d: noise(d, 1400, 9000) * 0.6 + noise(d, 200, 900) * 0.25
    x = rain(DUR - M["like"] + 0.6 + M["turn"] + 1.25); n0 = int((DUR - M["like"] + 0.6) * SR); fade = env(len(x), 0.6, 1.25)[:, None]; x = x * fade; place(out, x[: n0], M["like"] - 0.6, 0.075); out[: len(x) - n0] += x[n0:] * 0.075          # it rains over the end of the film into its beginning
    for t in np.arange(0.05, q["turn"] + 0.5, 0.17): put(t + rng.uniform(0, 0.1), knock(rng.uniform(2400, 5200), 0.05), 0.016, rng.uniform(-0.8, 0.8))
    put(0.0, sound("boom-1", 0, 1.8, 0.4), 0.42)
    # 2 the bricks turn round, the lion wakes
    a = q["turn"]; put(a - 0.45, swish(0.6, 120, 1500, 0.9), 0.30)
    for j in range(230): u = rng.random() ** 0.7; put(a + 0.05 + 1.9 * u, knock(rng.uniform(900, 2600), rng.uniform(0.05, 0.12)), 0.085 * (1.2 - 0.6 * u) * rng.uniform(0.4, 1.2), rng.uniform(-0.9, 0.9) * u)
    put(a + 0.1, sound("deep-rumble", 0, 2.2, 0.5), 0.34); put(a + 1.45, growl(1.5), 0.50, 0.15)
    for j in range(5): put(a + 1.7 + 0.31 * j, stone(0.5, 120), 0.20, 0.1 * j - 0.2)
    # 3 over the gate, over the city, down to the door
    a, b = q["city"], q["hall"]; put(a - 0.75, swish(1.3, 110, 2400, 0.62), 0.55); put(a - 0.1, sound("wind", 1, 5.4, 0.5), 0.26); put(a + 0.9, swish(1.6, 90, 1200, 0.45, (-0.5, 0.6)), 0.42); put(b - 1.15, swish(1.25, 160, 3400, 0.86, (0.4, 0)), 0.55); bed(b - 1.4, b, lambda d: murmur(d), 0.10, 0.8, 0.2)
    # 4 the feast
    h = q["hand"]; bed(b, h - 0.1, lambda d: murmur(d), 0.34, 0.25, 0.5); out += fire(film(b), film(q["dig"] - 0.3), 0.045)
    for t in np.sort(b + 0.2 + (h - b - 0.8) * rng.random(22)): put(t, gold(rng.uniform(1500, 3300), 0.9), 0.020 * rng.uniform(0.5, 1.6), rng.uniform(-0.9, 0.9))
    put(b + 0.15, swish(1.2, 130, 1700, 0.5, (-0.4, 0.3)), 0.34); put(b + 2.3, swish(1.6, 120, 1500, 0.5, (0.5, -0.5)), 0.30)
    # 5 the hand
    w, n = h + 0.7, q["nobody"]; put(h - 0.55, swish(0.9, 120, 3800, 0.85), 0.52); put(h, sound("boom-3", 0, 2.6, 0.6), 0.50); bed(h + 0.05, h + 1.5, lambda d: murmur(d, 1), 0.36, 0.08, 1.1); bed(w, n + 0.05, scratch, 0.26, 0.05, 0.12); put(h + 0.1, lambda a: hum(span(a, n - h), 73.4) * env(int(span(a, n - h) * SR), 0.4, 0.3)[:, None], 0.075); out += shimmer(film(w), film(n + 0.4), 90, 0.040, 2600, 7600)
    for t in np.sort(w + 0.25 + (n - w) * rng.random(46)): put(t, knock(rng.uniform(1500, 4200), 0.05), 0.026, rng.uniform(-0.6, 0.6))
    # 6 faces, the king's eye
    k = q["king"]; put(n - 0.26, swish(0.52, 260, 5200, 0.5, (-0.9, 0.9)), 0.62); bed(n + 0.1, k + 0.4, lambda d: murmur(d, 1), 0.27, 0.15, 1.2); put(k - 0.75, swish(0.95, 140, 2600, 0.85), 0.52)
    for j in range(9): t = k - 0.1 + 0.62 * j; put(t, heart(1.0), 0.62 * (1 - 0.05 * j)) if t < q["drop"] - 0.2 else None
    out += shimmer(film(k - 0.1), film(k + 1.1), 40, 0.030, 3200, 8200)
    r, d_ = q["read"], q["drop"]
    for t in np.arange(r - 0.5, d_ - 0.05, 0.085): put(t + rng.uniform(0, 0.03), gold(rng.uniform(2300, 2700), 0.22), 0.020 * rng.uniform(0.4, 1.2), 0.2)          # the cup shakes against his ring
    # 7 the cup falls slowly, into sand
    g = q["dig"]; land = g + 0.52; put(d_ - 0.02, gold(880, 2.6), 0.10, 0.2); put(d_ + 0.05, sound("rise", 0, 2.2, 0.2, 1.02), 0.18); put(d_, swish(land - d_, 70, 900, 0.93), 0.46); put(land, stone(0.9, 95), 0.50); put(land, gold(640, 1.6), 0.09); put(land, burst(0.8, 900, 7000, 7), 0.16)
    # 8 two thousand years of wind
    c = q["clay"]; put(g + 0.3, sound("wind", 2, 2 + span(g + 0.3, c - g + 1.6), 0.7), 0.42); bed(g + 0.8, c + 0.6, lambda d: noise(d, 2600, 8800) * (slowly(int(d * SR), 2.2, 0.05) ** 2)[:, None], 0.085, 0.6, 0.8)
    for j in range(5): put(g + 1.1 + 0.98 * j, swish(0.95, 120, 1500, 0.5, ((-1) ** j * 0.7, -(-1) ** j * 0.7)), 0.24)
    out += shimmer(film(c + 1.2), film(c + 3.0), 70, 0.042, 2400, 7000); put(c + 1.3, gold(587, 2.4), 0.07)
    # 9 the cylinder rolls over the wall and leaves the land behind
    s, f = q["son"], q["father"]; d = film(f + 0.3) - film(s); put(s - 0.35, swish(0.7, 120, 2600, 0.7), 0.45); roll = noise(d, 45, 260) * (0.6 + 0.4 * slowly(int(d * SR), 5, 0))[:, None] * 1.5 + noise(d, 300, 1900) * (slowly(int(d * SR), 22, 0.05) ** 2)[:, None] * 0.55; put(s, roll * env(int(d * SR), 0.5, 0.7)[:, None], 0.40)
    for t in np.sort(s + 0.6 + (f - s - 0.6) * rng.random(120)): put(t, knock(rng.uniform(1100, 3000), 0.08), 0.045 * rng.uniform(0.4, 1.3), rng.uniform(-0.8, 0.8))
    put(f - 1.2, growl(1.7), 0.46, -0.3); put(f - 0.4, swish(1.2, 110, 1900, 0.5), 0.42)
    for m, p_ in (("first", -0.35), ("second", 0.05), ("third", 0.2)): put(q[m] - 0.04, stone(1.1, 150), 0.52, p_); put(q[m], knock(1400, 0.16), 0.22, p_); put(q[m] + 0.02, gold(980, 1.2), 0.045, p_)
    p = q["daniel"]; bed(p - 0.85, p + 0.1, lambda d: noise(d, 500, 4200) * 0.8, 0.13, 0.1, 0.3)
    # 10 a quiet room, the scales
    e = q["river"]; put(p, lambda a: hum(span(a, e - p), 73.4) * env(int(span(a, e - p) * SR), 0.5, 0.5)[:, None], 0.050); out += fire(film(p), film(e - 0.2), 0.036); W = q["scales"]
    for j in range(10): put(W - 1.1 + 0.115 * j, gold(rng.uniform(2600, 4400), 0.30), 0.022, rng.uniform(-0.5, 0.5))                      # chains
    for m, z in (("one", 1.0), ("two", 1.0), ("weigh", 0.6), ("divide", 0.85)): put(q[m], stone(1.0 * z, 130), 0.55, -0.25); put(q[m] + 0.01, gold(1180 / z ** 0.3, 1.8), 0.075, -0.2); [put(q[m] + 0.12 + 0.13 * j, gold(rng.uniform(2500, 4300), 0.25), 0.014 * (1 - 0.15 * j), rng.uniform(-0.5, 0.5)) for j in range(5)]
    put(q["divide"] + 0.03, knock(700, 0.2), 0.40, -0.25); put(q["light"] - 0.1, swish(1.1, 160, 1900, 0.5, (0, 0.5)), 0.32); put(e - 0.50, gold(1760, 0.7), 0.06, 0.3); put(e - 0.55, swish(0.66, 160, 3600, 0.9), 0.44)
    # 11 the river, the army
    u = q["ruin"]; put(e + 0.02, splash(1.0), 0.60, 0.05); put(e, sound("boom-2", 0, 1.8, 0.5), 0.50); bed(e + 0.1, u - 0.1, lambda d: sea(d, 0.35), 0.22, 0.2, 0.2)
    for j in range(100): put(e + 0.5 + (u - e - 0.6) * rng.random(), bandpass(rng.standard_normal(int(0.22 * SR)), 260, 2600) * np.hanning(int(0.22 * SR)), 0.075 * rng.uniform(0.3, 1.2), rng.uniform(-0.9, 0.9))
    for j in range(16): put(e + 0.7 + 0.155 * j, gold(rng.uniform(1800, 3000), 0.12), 0.010, rng.uniform(-0.9, 0.9))
    put(u - 0.75, swish(0.9, 90, 1500, 0.86), 0.55)
    # 12 daylight; the wall falls
    F, L = q["fall"], q["like"]; put(u - 0.05, sound("wind", 4, 4 + span(u - 0.05, F - u + 0.6), 0.6), 0.34); put(u + 0.4, swish(1.6, 90, 1100, 0.45, (-0.5, 0.5)), 0.28); put(F - 0.55, sound("deep-rumble", 0, 3.0, 0.7), 0.60)
    for j in range(150): v = rng.random() ** 0.8; put(F - 0.15 + 1.75 * v, stone(rng.uniform(0.3, 1.0), rng.uniform(80, 210)), 0.24 * (1.15 - 0.7 * v), rng.uniform(-0.9, 0.9))
    put(F + 0.05, burst(2.2, 120, 3800, 2.2, 0.05), 0.30); out += shimmer(film(F + 0.9), film(L - 0.3), 130, 0.042, 2400, 7600); put(F + 1.2, gold(440, 3.0), 0.080); put(F + 1.25, swish(1.6, 120, 1500, 0.5, (0.5, -0.5)), 0.26)
    # 13 the wall in the street: three words, then the sentence again
    for dt, dd in ((0.30, 0.42), (1.05, 0.42), (1.70, 0.42), (2.95, 0.30), (3.20, 0.30), (3.45, 0.30), (3.72, 0.30), (3.95, 0.30)): put(L + dt, during(dd, spray), 0.105 if dt < 2 else 0.080, 0.0); put(L + dt - 0.07, knock(3100, 0.05), 0.05)
    put(L + 2.55, noise(0.8, 400, 3000) * env(int(0.8 * SR), 0.1, 0.5)[:, None], 0.06)
    return circle(out)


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
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav"); pool = ProcessPoolExecutor(2); a, b = pool.submit(effects), pool.submit(music); fx, score = a.result(), b.result(); pool.shutdown(); score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.42
    # quiet scenes come nearer, loud ones step back a little: a slow hand on the fader, never a jump
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); score = score * ((0.080 / level) ** 0.60).clip(0.4, 4.5)[:, None] * 1.15; level = around(fx, 3.0); fx = fx * ((0.055 / level) ** 0.30).clip(0.6, 2.2)[:, None] * 0.85
    both = make_room(voice, score + fx); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
    mix = np.tanh(sum(parts.values()) * 0.92) * MIX_LEVEL; assert np.abs(mix).max() < 0.96, np.abs(mix).max(); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        (ROOT / "out").mkdir(exist_ok=True); sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()); names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  music {db(score[s]):6.1f}  effects {db(fx[s]):6.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
