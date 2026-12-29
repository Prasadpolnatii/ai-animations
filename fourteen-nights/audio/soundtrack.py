"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

One pulse of three, like the swell of the sea, 44 bars of four beats in E minor. The sailor's sum climbs: thirteen steps, thirteen notes. Under water
the music sounds as one hears it under water. When all 276 stand on the beach, and when the pen writes "we", the same tune comes in the major key.
The last bar leads into the first. The narrator is never covered: the music bows slowly, it does not jump.
"""
import json
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from clock import SCORE, film, stage
from instruments import SR, bandpass, djembe, env, frame_drum, highpass, lowpass, place, pluck, reverb, rng, taiko
from orchestra import GM, Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

GM.update(piano=0, viola=41, accordion=21, woodblock=115, steel=25)
ROOT = pathlib.Path(__file__).resolve().parent.parent
M, DUR, BEAT, SAID = SCORE["marks"], SCORE["duration"], SCORE["beat"], SCORE["said"]
TAIL, BARS = 6, SCORE["bars"]
assert BARS == 44 and abs(DUR / BEAT - 4 * BARS) < 1e-3
N = round(DUR * SR)
MIX_LEVEL = 0.815
ease = lambda x: x * x * (3 - 2 * x)

# ---- moments that the pictures set (lens/shots.h)
CLIMB, TOP = M["thirteen"] - 0.55, M["minutes"] + 0.45                          # the dividers walk
STEP_AT = [CLIMB + (TOP - CLIMB) * (d - 1 + 0.80) / (476.6 / 36.5) for d in range(1, 14)] + [TOP]
WALK = [M["desk"] + 0.55 + 0.62 * (i + 0.78) for i in range(4)]                 # the small ones on the chart
FLASH = (M["ship"] + 2.265, M["ship"] + 2.435, 8.45); NIGHT_FLASH = M["dark"] + 1.02
SPLASH, HIT20, HIT15 = M["depth"] + 0.92, M["twenty"] + 0.10, M["fifteen"] + 0.42
ANCHOR = [M["anchors"] + 0.22 + 0.30 * i for i in range(4)]
CRASH = M["broke"] + 0.12
UNDER = ((M["cargo"] + 0.10, M["hope"] + 0.05), (SPLASH, M["malta"] + 0.12), (M["anchors"] + 0.08, M["pray"] + 0.05))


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
ROOTS = "E C E F E A D G E C E C A F E E C F E G D A B E C A E C G C A E C G D A C G B E A B E B".split()                 # one harmony a bar
KIND = "m M m M m m M M m M m M m M M m M M m M M m M m M m m M M M m m M M M m M M M M m M M M".split()
KEY = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
assert len(ROOTS) == len(KIND) == BARS


def tones(bar, low=48):
    """Root, third, fifth of a bar, as piano keys from `low` upward."""
    r = KEY[ROOTS[bar % BARS]]; k = low + (r - low) % 12; return k, k + (3 if KIND[bar % BARS] == "m" else 4), k + 7


def music():
    names = "cello viola pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp piano santur oud ney reed violins timpani taiko bells celesta glock vibes woodblock flute".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), harp2=Part("harp"), slow2=Part("slow_strings"), piano2=Part("piano"))
    T = lambda bar, beat=0.0: (4 * bar + beat) * BEAT
    bar_at = lambda t: min(BARS - 1, int(t / (4 * BEAT) + 1e-6))
    inside = lambda t, *spans: any(a <= t < b for a, b in spans)
    page, desk, tunis, night, sunny, deep_, bay, prayer, beach, last = (M["bible"], M["sailor"]), (M["desk"] + 0.35, M["answer"] - 0.05), (M["tunisia"] + 0.2, M["dark"] - 0.1), (M["dark"], M["cargo"]), (M["people"], M["paul"]), (SPLASH, M["malta"]), (M["malta"], M["anchors"]), (M["pray"], M["dawn"]), (M["host"], M["wind2"]), (M["writer"], DUR)
    hush = lambda t: inside(t, (M["hope"] - 0.1, M["desk"] + 0.35), (M["dark"] - 0.35, M["dark"] + 0.1), (M["land"], M["felt"]), (M["writer"] - 0.1, M["writer"] + 0.3))

    def tune(part, text, at, v=84, up=0, legato=0.98):
        """A melody from second `at`; "|" between its bars."""
        out, t = [], at
        for w in text.replace("|", " ").split():
            n, b = w.split(":"); out.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t)); t += float(b) * BEAT
        part.line(out + [(None, t)], v, legato)

    def all_of(bar, at, length, v=100, who=(("trombones", 43, 1.0), ("horns", 50, .95), ("choir", 57, .88), ("strings", 62, .95))):
        for n, low, g in who: [p[n].note(k, at, length, v * g) for k in tones(bar, low)]

    # 1 the pulse: three notes to a beat, up and down like the swell; who plays it changes with the scene
    loud = curve((0, 92), (2.0, 84), (3.9, 96), (4.3, 102), (6.4, 96), (8.8, 100), (9.1, 56), (10.6, 60), (12.9, 72), (13.1, 66), (15.8, 72), (16, 52), (17.9, 66), (19.5, 96), (20.8, 100), (22.6, 74), (24.4, 84), (24.7, 52), (26, 48), (27.4, 66), (28.4, 40), (28.8, 58), (30.8, 84), (31.2, 72), (32.4, 40), (34.8, 48), (37.6, 58), (40.7, 78), (41.4, 78), (44.0, 112), (44.2, 40), (47.6, 48), (49.8, 66), (51.2, 46), (54.3, 52), (54.7, 78), (56.9, 82), (57.2, 58), (58.4, 40), (60.4, 56), (61.6, 104), (62.8, 82), (65.0, 90), (65.2, 104), (67.0, 92), (67.4, 58), (71.5, 58), (74.3, 72), (74.6, 86), (77.3, 100), (78.6, 72), (79.0, 40), (82.7, 46), (83.6, 54), (85.2, 62), (87.1, 100))
    for h in range(4 * 3 * BARS):
        t = h * BEAT / 3; bar, i = h // 12, h % 12
        if hush(t): continue
        r, th, f = tones(bar, 40); R, TH, F_ = tones(bar, 57); v = loud[int(t * SR)] * (1.12 if i == 0 else 1.02 if i % 3 == 0 else 0.80) * rng.uniform(0.95, 1.05); wave = (r, f, r + 12, th + 12, f + 12, r + 24, f + 12, th + 12, r + 12, f, r + 12, f)[i]; high = (R, F_, R + 12, TH + 12, F_ + 12, R + 24, F_ + 12, TH + 12, R + 12, TH + 12, F_, R + 12)[i]; e = rng.uniform(0, 0.006)
        storm = inside(t, (0, 9), (M["name"] - 0.1, M["tunisia"]), (M["dawn"] + 0.3, M["host"]), (M["wind2"], M["writer"]), (M["cargo"] - 0.9, M["hope"]), (CLIMB, TOP))
        if storm: p["cello"].note(wave, t + e, BEAT * 0.30, v); p["viola"].note(high if i % 2 else high - 12, t + e, BEAT * 0.28, v * 0.72)
        elif inside(t, page, prayer): p["harp"].note(high, t + e, BEAT * 1.0, v * 0.9)
        elif inside(t, desk, last, (M["sailor"], M["people"])): p["piano"].note(high - 12, t + e, BEAT * 0.9, v * 0.86); (p["harp2"].note(high, t + e, BEAT, v * 0.5) if i % 3 == 0 and t > M["far"] else None)
        elif inside(t, sunny, beach): p["oud"].note(wave + 12, t + e, BEAT * 0.8, v) if i % 3 != 1 else None; p["harp"].note(high, t + e, BEAT * 1.1, v * 0.7)
        elif inside(t, tunis): (p["oud"].note(wave + 12 if i else r, t + e, BEAT * 1.2, v) if i in (0, 2, 3, 5, 6, 9, 11) else None)
        elif inside(t, night, (M["felt"], M["depth"] + 0.9)): (p["pizz"].note((r, None, None, r + 12, None, None, f, None, None, r + 12, None, f)[i], t, BEAT * 0.4, v) if i in (0, 3, 6, 9, 11) else None)
        elif inside(t, deep_, (M["anchors"], M["pray"])): (p["vibes"].note(high, t + e, BEAT * 1.6, v * 0.9) if i % 3 != 1 else None); (p["harp"].note(high - 12, t + e, BEAT * 1.4, v * 0.8) if i % 3 == 0 else None)
        elif inside(t, bay): p["harp"].note(high, t + e, BEAT * 1.1, v * 0.9); p["cello"].note(wave, t + e, BEAT * 0.42, v * 0.7)
        elif inside(t, (M["paul"], M["name"])): p["cello"].note(wave, t + e, BEAT * 0.5, v * 0.8)
    # 2 long strings: one harmony grows out of the other
    sw = ((0, 104), (2.0, 80), (3.9, 100), (4.3, 108), (6.4, 88), (8.8, 100), (9.1, 48), (10.7, 52), (13, 66), (13.2, 72), (15.8, 70), (16.1, 56), (17.9, 66), (19.55, 104), (20.8, 96), (22.8, 78), (24.4, 92), (24.8, 50), (26.4, 46), (27.4, 76), (28.4, 40), (28.7, 46), (30.7, 88), (31.4, 60), (32.6, 34), (34.3, 26), (35, 40), (37.7, 58), (40.7, 86), (41.4, 66), (44.0, 116), (44.3, 34), (46.5, 44), (47.5, 56), (49.8, 60), (51, 38), (54.3, 48), (54.7, 86), (56.9, 88), (57.3, 60), (58.4, 48), (60.3, 78), (61.6, 112), (62.8, 72), (64.9, 78), (65.1, 114), (67.1, 96), (67.6, 54), (71.6, 58), (74.3, 80), (74.6, 84), (77.3, 112), (78.6, 70), (79.0, 38), (80.9, 44), (82.6, 40), (82.9, 66), (83.7, 56), (85.4, 60), (DUR, 106))
    for name in ("slow_strings", "slow2", "strings", "bass"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[name].swell(a, b, x, y)
    for b in range(BARS):
        r, th, f = tones(b, 52); d = 4 * BEAT * 1.06; a, e = T(b), T(b) + d
        if T(b) >= M["hope"] - 0.8 and T(b) < M["desk"] - 0.4: continue                                      # hope is gone: only a voice is left
        [p["slow_strings"].note(k, a, e - a, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, e - a, 66) for k in (th + 12, f + 12)]; p["bass"].note(tones(b, 28)[0], a, e - a, 84)
        if b in (0, 1, 2, 3, 4, 7, 9, 10, 11, 19, 20, 22, 28, 31, 33, 34, 36, 38, 39, 42, 43): [p["strings"].note(k, a, e - a, 72) for k in (r + 12, th + 12, f + 12, r + 24)]
    # 3 the storm from space: a call of horns; then we fall into it
    all_of(0, 0.0, 1.9, 112); p["tuba"].note(28, 0.0, 2.4, 116); tune(p["horns"], "E4:1.5 B4:1.5 C5:1 | B4:1.5 G4:.5 A4:1 B4:1", 0.06, 100); tune(p["cello2"], "E3:1.5 B3:1.5 C4:1 | B3:1.5 G3:.5 A3:1 B3:1", 0.06, 96); [p["tremolo"].note(k, 2.2, M["ship"] - 2.2, 84) for k in (64, 71, 72, 76)]; p["tremolo"].swell(2.2, M["ship"], 40, 118)
    [p[n].note(k, 2.7 + 0.049 * j, 0.14, 58 + 1.6 * j) for j in range(32) for k in (52 + round(1.45 * j),) for n in ("violins", "harp")]
    all_of(2, M["ship"] + 0.02, 1.7, 116); p["tuba"].note(28, M["ship"] + 0.02, 2.0, 120); storm_theme = "E4:1.5 F4:.5 G4:1 B4:1 | A4:1.5 G4:.5 F4:1 C5:1 | B4:2"; tune(p["horns"], storm_theme, T(2, 0.7), 104); tune(p["trombones"], storm_theme, T(2, 0.7), 88, -1); tune(p["violins"], storm_theme, T(2, 0.7), 74, 1); [p["choir"].note(k, T(3), 3.8 * BEAT, 88) for k in tones(3, 57)]
    # 4 the page; the first point of the dividers, the second
    tune(p["ney"], "B4:1 E5:1.5 D5:.5 B4:1", M["bible"] + 0.2, 62); [p["celesta"].note(k, t, 1.6, 84) for k, t in ((76, M["sailor"] + 0.20), (83, M["maths"] + 0.02), (88, M["maths"] + 0.02))]; [p["woodblock"].note(76, M["sailor"] + 0.2 + BEAT * j, 0.1, 58) for j in range(5)]
    # 5 a fair wind: a song of travellers
    [p["harp"].note(k, M["people"] + 0.02 + 0.055 * j, 1.4, 74) for j, k in enumerate((50, 57, 62, 66, 69, 74, 78, 81, 86))]; tune(p["flute"], "D5:.67 E5:.33 F#5:1 A5:1 | B5:1.5 A5:.5 G5:1 D5:1", M["people"] + 0.12, 78); tune(p["oud"], "D4:.67 E4:.33 F#4:1 A4:1 | B4:1.5 A4:.5 G4:1 D4:1", M["people"] + 0.12, 84)
    tune(p["cello2"], "B3:1.5 C4:.5 B3:1 G3:1", M["paul"] + 0.15, 88); p["bells"].note(52, M["paul"] + 0.6, 2.6, 56)
    # 6 the wind has a name
    [p["tremolo"].note(k, M["wind"], M["name"] - M["wind"], 84) for k in (60, 64, 67, 71)]; p["tremolo"].swell(M["wind"], M["name"], 28, 118); all_of(10, M["name"], 2.2, 122); p["tuba"].note(28, M["name"], 2.4, 122); [p[n].note(k, M["name"] - 0.42 + 0.032 * j, 0.12, 70 + 2 * j) for j, k in enumerate((52, 55, 59, 64, 67, 71, 76, 79, 83, 88, 91, 95)) for n in ("harp", "violins")]
    tune(p["horns"], "B4:1.5 E5:1.5 D5:1 | C5:2 G4:1 E4:1", M["nowhere"] + 0.05, 94); tune(p["choir"], "E5:3 D5:1 | C5:3 -:1", M["nowhere"] + 0.05, 88); [p["trombones"].note(k, T(11), 3.6 * BEAT, 80) for k in tones(11, 43)]; [p["pizz"].note(k, SAID["C1"][17], 0.4, 92) for k in (45, 57, 60)]
    # 7 Tunisia: reed and oud; a name in stone, and the harmony opens
    tune(p["reed"], "A4:.67 B4:.33 C5:.67 B4:.33 A4:1 E4:1", M["tunisia"] + 0.35, 76); tune(p["ney"], "F4:1 A4:.5 G#4:.5 E4:2", M["stone"] + 0.25, 60); up = SAID["C2"][8] - 0.05; [p[n].note(k, up, 1.75, v) for n, low, v in (("horns", 52, 88), ("choir", 57, 86), ("strings", 64, 88)) for k in tones(14, low)]; p["tuba"].note(28, up, 1.7, 90); [p["bells"].note(k, up, 2.0, 74) for k in (64, 71, 76, 80)]
    # 8 no sun, no stars
    p["tuba"].note(28, M["dark"] + 0.15, 2.1, 86); [p["tremolo"].note(k, M["dark"] + 0.2, M["cargo"] - M["dark"] - 0.2, 62) for k in (64, 65)]; p["tremolo"].swell(M["dark"] + 0.2, M["cargo"], 24, 112); [p["violins"].note(k, M["dark"] + 0.3, 1.9, 44) for k in (88, 89)]; all_of(15, NIGHT_FLASH, 1.0, 104, (("trombones", 40, 1.0), ("horns", 47, .9))); p["tuba"].note(29, NIGHT_FLASH + 0.6, 1.2, 104)
    down = (88, 86, 84, 83, 81, 79, 77, 76, 74, 72, 71, 69, 67, 65, 64, 62, 60, 59, 57, 55, 53, 52); [p[n].note(k, M["cargo"] - 0.05 + 0.078 * j, 0.5, v) for j, k in enumerate(down) for n, v in (("harp", 80), ("vibes", 74))]
    tune(p["oohs"], "C5:2 B4:1.5", M["hope"] + 0.10, 78); tune(p["cello2"], "F3:2 E3:1.6", M["hope"] + 0.10, 84)
    # 9 1848: a clock, a piano, a question
    for j in range(round((M["answer"] - M["desk"] - 0.3) / BEAT)): t = M["desk"] + 0.35 + j * BEAT; p["woodblock"].note(79 if j % 2 else 74, t, 0.1, 60 if t < M["far"] else 46)
    tune(p["piano2"], "E5:1 B4:1 G4:1 F#4:1 | G4:1.5 A4:.5 B4:2", M["desk"] + 0.85, 84); [p["celesta"].note(k, t, 1.2, 74) for t, k in zip(WALK, (76, 78, 79, 81))]; ask = "D4:1 G4:1 B4:1.5 A4:.5 | F#4:1 A4:1 D5:1.5 C5:.5"; tune(p["cello2"], ask, M["far"] + 0.25, 88); tune(p["violins"], ask, M["far"] + 0.25, 70, 1); [p["horns"].note(k, T(20), 3.4 * BEAT, 72) for k in tones(20, 50)]
    # 10 thirteen steps, thirteen notes; then the sum is done
    climb = (52, 54, 55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 72)
    for j, (t, k) in enumerate(zip(STEP_AT, climb)): g = 72 + 3.6 * j; [p[n].note(k + u, t, 0.30, min(127, g * q)) for n, u, q in (("trombones", -12, .95), ("horns", 0, 1.0), ("cello2", -12, 1.0), ("violins", 12, .8), ("tuba", -24, .85))]; p["timpani"].note("E2" if j % 2 else "B1", t, 0.4, g); p["glock"].note(k + 24, t, 0.5, 50 + 2 * j)
    t = TOP + 0.02; [p[n].note(k, t, 0.9, v) for n, low, v in (("trombones", 43, 112), ("horns", 52, 108), ("choir", 59, 100), ("strings", 64, 104)) for k in tones(22, low)]; p["tuba"].note(35, t, 1.0, 116)
    # 11 the fourteenth night
    p["bells"].note(52, M["land"] + 0.02, 4.0, 88); p["bells"].note(59, M["fourteenth"], 3.0, 66); tune(p["horns"], "B3:1.5 E4:1.5 F4:1", M["land"] + 0.55, 66); [p["tremolo"].note(k, M["felt"] - 0.1, SPLASH - M["felt"], 60) for k in (60, 64, 65)]; p["tremolo"].swell(M["felt"] - 0.1, SPLASH, 26, 100); tune(p["cello2"], "C3:.67 C3:.33 E3:1 C3:.67 C3:.33 F3:1", M["felt"] + 0.1, 88, legato=0.6)
    # 12 the lead: two soundings
    for t, k, v in ((HIT20, 40, 92), (HIT15, 45, 90)): p["bells"].note(k + 12, t, 4.0, v); p["bells"].note(k + 24, t, 4.0, v * 0.6); p["timpani"].note(k, t, 1.6, v * 0.8); p["tuba"].note(k - 12, t, 1.8, v * 0.72); [p["oohs"].note(k + 24 + u, t, 1.5, 70) for u in (0, 7, 12)]
    tune(p["ney"], "E5:1 D5:.5 B4:1.5", HIT20 + 0.5, 52)
    # 13 the bay today: the wide tune
    [p["harp"].note(k, M["malta"] + 0.02 + 0.045 * j, 1.6, 82) for j, k in enumerate((43, 50, 55, 59, 62, 67, 71, 74, 79, 83, 86, 91))]; wide = "D4:1 G4:1 B4:1 D5:1 | E5:1.5 D5:.5 C5:1"; tune(p["horns"], wide, M["malta"] + 0.15, 98); tune(p["violins"], wide, M["malta"] + 0.15, 88, 1); tune(p["cello2"], "G2:2 B2:2 | C3:3", M["malta"] + 0.15, 84); [p["choir"].note(k, M["malta"] + 0.1, 2.3, 78) for k in tones(28, 57)]
    for t, k in zip(ANCHOR, (48, 45, 43, 40)): p["timpani"].note(k, t, 0.9, 92); p["trombones"].note(k, t, 0.34, 92); p["trombones"].note(k + 7, t, 0.34, 78); p["tuba"].note(k - 12, t, 0.5, 92); p["bells"].note(k + 12, t, 2.2, 78)
    # 14 a prayer; morning; the blow
    tune(p["choir"], "C5:1.33 B4:.67 A4:1 G4:1", M["pray"] + 0.1, 70); tune(p["oohs"], "E4:2 E4:1 D4:1", M["pray"] + 0.1, 74); tune(p["cello2"], "A3:2 C4:1 B3:1", M["pray"] + 0.1, 76)
    [p["tremolo"].note(k, M["dawn"], CRASH - M["dawn"], 88) for k in (64, 67, 71, 76)]; p["tremolo"].swell(M["dawn"], CRASH, 34, 122); [p[n].note(k, CRASH - 0.5 + 0.036 * j, 0.12, 74 + 2 * j) for j, k in enumerate((52, 55, 59, 64, 67, 71, 76, 79, 83, 88, 91, 95, 98)) for n in ("harp", "violins")]; all_of(31, CRASH, 1.3, 126); p["tuba"].note(28, CRASH, 1.6, 126)
    tune(p["horns"], "C4:.67 D4:.33 E4:1 G4:1 E4:1 | D4:1", M["survived"] + 0.1, 84); tune(p["cello2"], "C3:.67 D3:.33 E3:1 G3:1 E3:1 | D3:1", M["survived"] + 0.1, 92)
    # 15 all of them: the same wide tune, everybody plays
    everyone = "D4:.7 G4:1 B4:1 D5:1.5 E5:.5 | D5:1"; at = M["all"] + 0.10; all_of(33, at, 1.9, 118); p["tuba"].note(31, at, 2.0, 120); tune(p["horns"], everyone, at, 112); tune(p["violins"], everyone, at, 106, 1); tune(p["choir"], everyone, at, 98, 0); tune(p["trombones"], everyone, at, 90, -1); [p["bells"].note(k, at, 3.5, 88) for k in (67, 74, 79, 83)]
    # 16 the host: strings of the south, a drum of skin
    tune(p["reed"], "D4:.67 E4:.33 F#4:1 A4:.67 G4:.33 F#4:1 | E4:1 C4:.67 D4:.33 E4:2", M["host"] + 0.3, 74); tune(p["santur"], "A4:.67 G4:.33 E4:1 C5:1 B4:1", M["strange"] + 0.1, 72); up = SAID["H1"][19] - 0.05; [p[n].note(k, up, 1.5, v) for n, low, v in (("horns", 52, 86), ("choir", 57, 86), ("strings", 64, 90)) for k in tones(37, low)]; [p["bells"].note(k, up, 2.2, 74) for k in (67, 71, 79)]
    # 17 checked, checked, checked, checked
    for t, ch, v in ((M["wind2"], (48, 55, 64), 104), (M["time2"], (50, 57, 66), 108), (M["depth2"], (52, 59, 67), 112), (M["title2"], (54, 59, 63), 118)): [p[n].note(k + u, t, 0.42, v * g) for k in ch for n, u, g in (("trombones", 0, .95), ("horns", 12, .95), ("strings", 24, .9))]; p["tuba"].note(ch[0] - 12, t, 0.5, v); p["glock"].note(ch[2] + 24, t + 0.02, 0.8, 70); p["pizz"].note(ch[0], t, 0.4, 100)
    all_of(39, M["check"], 1.5, 114); p["tuba"].note(28, M["check"], 1.7, 114); tune(p["horns"], "E4:.7 B4:1 E5:1.5", M["check"] + 0.02, 104); tune(p["violins"], "E5:.7 B5:1 E6:1.5", M["check"] + 0.02, 94); [p["bells"].note(k, M["check"], 3, 80) for k in (64, 71, 76, 80)]
    # 18 the man who wrote it down; "we"
    tune(p["piano2"], "C5:1 B4:1 A4:1.5 G4:.5 | F#4:2", M["writer"] + 0.45, 72); tune(p["cello2"], "A3:2 C4:2 | B3:2.5", M["writer"] + 0.45, 72); at = SAID["I2"][13] - 0.04; [p["celesta"].note(k, at + 0.09 * j, 2.6, 78 - 2 * j) for j, k in enumerate((64, 71, 76, 80, 83, 88))]; [p[n].note(k, at, 2.3, v) for n, low, v in (("oohs", 57, 86), ("strings", 64, 74), ("horns", 52, 58)) for k in tones(42, low)]; tune(p["piano2"], "E5:1 B5:1.5 G#5:.5 F#5:2", at + 0.1, 72); p["bells"].note(52, at, 4, 60)
    # 19 back to the beginning
    back = M["informative"] + 1.7; [p["tremolo"].note(k, back, DUR - back, 74) for k in (59, 63, 66, 71)]; p["tremolo"].swell(back, DUR, 22, 114); [p["horns"].note(k, DUR - 1.7, 1.7, 84) for k in tones(43, 47)]; p["horns"].swell(DUR - 1.7, DUR, 34, 110); [p[n].note(k, DUR - 0.60 + 0.046 * j, 0.14, 62 + 3 * j) for j, k in enumerate((59, 63, 66, 71, 75, 78, 83, 87, 90, 95, 99, 102)) for n in ("harp", "violins")]
    # 20 drums
    drum = lambda t, v, k="D2": (p["taiko"].note(k, t, 0.6, min(127, v)), p["taiko"].note("A1", t, 0.6, min(127, v * 0.85)))
    for t, v in ((0.0, 124), (M["ship"] + 0.02, 127), (M["name"], 127), (M["name"] + 0.34, 92), (NIGHT_FLASH + 0.6, 118), (M["cargo"], 104), (TOP + 0.02, 127), (HIT20, 74), (HIT15, 70), (CRASH, 127), (CRASH + 0.28, 104), (M["all"] + 0.10, 127), (M["wind2"], 104), (M["time2"], 108), (M["depth2"], 112), (M["title2"], 118), (M["check"], 122), (M["desk"] + 0.35, 40)): drum(t, v)
    for t, k in zip(ANCHOR, (84, 80, 86, 92)): drum(t, k)
    for j, t in enumerate(STEP_AT[:-1]): drum(t, 66 + 4.4 * j)
    for a, b, pat, g in ((M["ship"], M["bible"] - 0.1, (100, 0, 62, 84, 0, 70), 1.0), (M["name"] + BEAT, M["tunisia"] - 0.1, (88, 0, 52, 72, 0, 60), 0.9), (M["dawn"] + 0.4, CRASH - 0.4, (70, 0, 48, 60, 40, 54), 1.0), (M["survived"] + 0.1, M["all"], (84, 0, 54, 68, 0, 58), 0.85), (M["all"] + 0.1 + BEAT, M["host"] - 0.1, (96, 0, 58, 80, 0, 66), 0.95)):
        for h in range(int((b - a) / (BEAT * 2 / 3))): (drum(a + h * BEAT * 2 / 3, pat[h % 6] * g) if pat[h % 6] else None)
    for b in range(BARS):
        for beat, g in ((0, 1.0), (0.67, 0.6), (2, 0.86), (2.67, 0.5)):
            t = T(b, beat); v = (88 if t < M["bible"] - 0.1 else 0 if t < M["people"] else 40 if t < M["paul"] else 0 if t < M["wind"] else 60 if t < M["name"] else 86 if t < M["tunisia"] - 0.1 else 0 if t < M["cargo"] - 1 else 74 if t < M["cargo"] else 0 if t < M["malta"] else 56 if t < M["anchors"] else 0 if t < M["dawn"] else 80 if t < M["host"] - 0.1 else 0 if t < M["wind2"] else 78 if t < M["writer"] - 0.4 else 0 if t < DUR - 2 else 66) * g
            if v and not hush(t): p["timpani"].note({"E": "E2", "C": "C2", "A": "A1", "G": "G2", "D": "D2", "B": "B1", "F": "F2"}[ROOTS[b]], t, 0.7, v)
    for j in range(9): drum(M["ship"] - 0.92 + j * 0.10, 40 + 9 * j); drum(DUR - 0.86 + j * 0.095, 34 + 9 * j)
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.86, cello2=.92, viola=.56, pizz=.95, slow_strings=.62, slow2=.50, strings=.42, tremolo=.36, bass=.80, horns=.68, trombones=.54, tuba=.62, choir=.58, oohs=.58, harp=.80, harp2=.42, piano=.62, piano2=.74, santur=.50, oud=.72, ney=.62, reed=.54, violins=.44, timpani=.80, taiko=.90, bells=.44, celesta=.62, glock=.24, vibes=.70, woodblock=.30, flute=.60)
    pan = dict(cello=.18, cello2=-.10, viola=-.3, pizz=-.25, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, trombones=.3, tuba=.2, choir=0, oohs=0, harp=-.35, harp2=.4, piano=-.12, piano2=.12, santur=.35, oud=.2, ney=.1, reed=-.12, violins=-.35, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3, vibes=.25, woodblock=.35, flute=-.2)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += hand_drums(); wet = reverb(dry, 3.6, 1.0); m = min(len(wet), len(dry)); out = dry; out[:m] = dry[:m] * 0.80 + wet[:m] * 0.34
    low = np.stack([lowpass(lowpass(out[:, c], 620), 900) for c in range(2)], 1); soak = sum(window(a, b, 0.10, 0.28) for a, b in UNDER)[:, None]; return circle(out * (1 - soak) + (low * 1.5 + 0.10 * out) * soak)          # under water one hears only the dark part


def hand_drums():
    """Drums of skin: on the sunny deck, in Tunisia, with the host."""
    out = buf()
    for a, b, g in ((M["people"] + 0.1, M["paul"], 0.26), (M["tunisia"] + 0.3, M["stone"] + 0.6, 0.24), (M["host"] + 0.2, M["marble"], 0.22)):
        for i in range(int((b - a) / (BEAT / 3))):
            c = "D.tt.tD.t.tk"[i % 12]; t = a + i * BEAT / 3; u = min(1, (t - a) / 0.6 + 0.45) * min(1, (b - t) / 0.9 + 0.25)          # it comes and goes, it is never switched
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


def noise(d, lo, hi, order=2):
    n = int(d * SR); return np.stack([bandpass(rng.standard_normal(n + 2000), lo, hi, order)[2000:] for _ in range(2)], 1)


def slowly(n, speed, low=0.4):
    """A slow swell that never repeats, between `low` and 1."""
    k = np.arange(int(n / SR * speed) + 4); y = rng.random(len(k)); return low + (1 - low) * np.interp(np.arange(n) / SR * speed, k, np.convolve(y, np.ones(2) / 2, "same") * 1.0)


def sea(d, storm=1.0):
    """Open water: deep rolling, breaking crests, spray."""
    n = int(d * SR); return noise(d, 40, 260) * (slowly(n, 1.1, 0.35) * 1.7)[:, None] + noise(d, 260, 1500) * (slowly(n, 1.7, 0.15) ** 1.5 * 0.85 * storm)[:, None] + noise(d, 1800, 6500) * (slowly(n, 2.6, 0.02) ** 2.2 * 0.55 * storm)[:, None]


def howl(d, f=430, size=1.0):
    """The gale in the ropes: a few moaning voices that climb and sink."""
    n = int(d * SR); out = np.zeros((n, 2))
    for i, m in enumerate((1, 1.52, 2.27)): g = f * m * (0.72 + 0.56 * slowly(n, 0.9, 0)); x = rng.standard_normal(n); ph = np.cumsum(g) / SR; band_ = lowpass(x, 26) * np.sin(2 * np.pi * ph) + lowpass(rng.standard_normal(n), 26) * np.cos(2 * np.pi * ph); s = 0.5 + 0.45 * np.sin(i * 2.1); out += (band_ * slowly(n, 1.3, 0.1) ** 1.4 / (1 + i))[:, None] * np.array([1 - s, s])
    return out * 9 * size


def thunder(d=3.4, near=1.0):
    """A crack, then the sky rolls."""
    t = secs(d); n = len(t); crack = np.stack([bandpass(rng.standard_normal(n), 500, 8000) for _ in range(2)], 1) * (np.exp(-t * 16) * near)[:, None]; roll = noise(d, 28, 180) * (np.exp(-t * 1.1) * np.minimum(1, t / 0.05) * slowly(n, 9, 0.25))[:, None] * 2.4; mid = noise(d, 180, 900) * (np.exp(-t * 2.6) * slowly(n, 17, 0.1))[:, None]; return crack * 0.8 + roll + mid * 0.8


def stone(size=1.0, f=170):
    """Something heavy lands."""
    t = secs(0.55); return size * (np.sin(2 * np.pi * np.cumsum(f * 0.45 + f * np.exp(-t * 40)) / SR) * np.exp(-t * 14) + 0.7 * bandpass(rng.standard_normal(len(t)), 140, 1700) * np.exp(-t * 26))


def knock(f=1900, d=0.09, size=1.0):
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 60), (1.62, 0.6, 80), (2.41, 0.4, 110))) * 0.5 + bandpass(rng.standard_normal(len(t)), 700, 5200) * np.exp(-t * 140))


def brass(f=1250, d=2.2, size=1.0):
    """A blow on brass: a long clear ring."""
    t = secs(d); return size * sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 2.0), (2.76, 0.55, 3.4), (5.4, 0.28, 6), (8.93, 0.12, 10))) * np.minimum(1, t / 0.002)


def murmur(d, fear=0.0):
    """Many people: hundreds of small pieces of speech, none of them a word."""
    v = [sf.read(ROOT / "audio" / "takes" / f"{k}.wav")[0] for k in ("B1", "D1", "E1")]; out = np.zeros((int(d * SR) + SR, 2)); dice = np.random.default_rng(5)
    for _ in range(int(d * 95)):
        x = v[dice.integers(3)]; n = int(dice.uniform(0.10, 0.34) * 24000); a = dice.integers(0, len(x) - n); rate = dice.uniform(0.62, 1.55 + 0.35 * fear) * 0.5; g = x[a : a + n] * np.hanning(n); g = np.interp(np.arange(int(n / rate)) * rate, np.arange(n), g); k = int(dice.uniform(0, d) * SR); m = min(len(g), len(out) - k); pan_ = dice.uniform(0.15, 0.85); out[k : k + m] += (g[::-1] if dice.random() < 0.5 else g)[:m, None] * np.array([1 - pan_, pan_]) * dice.uniform(0.3, 1)
    return np.stack([bandpass(out[:, c], 170, 2300 + 900 * fear) for c in range(2)], 1)[: int(d * SR)] * 0.55


def heart(size=1.0):
    t = secs(0.42); one = lambda s: np.where(t > s, np.sin(2 * np.pi * np.cumsum(46 + 40 * np.exp(-np.maximum(0, t - s) * 45)) / SR) * np.exp(-np.maximum(0, t - s) * 17), 0); return size * (one(0) + 0.7 * one(0.19))


def splash(size=1.0):
    t = secs(1.3); return size * (bandpass(rng.standard_normal(len(t)), 260, 6200) * np.exp(-t * 7) * np.minimum(1, t / 0.008) + np.sin(2 * np.pi * np.cumsum(300 * np.exp(-t * 9) + 70) / SR) * np.exp(-t * 11) * 0.8 + 0.5 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.32) / 0.16) ** 2))


def creak(d, f=95, size=1.0):
    """Old timber under a heavy load: it sticks and slips."""
    t = secs(d); n = len(t); rate = f * (0.35 + 0.65 * np.interp(t, np.linspace(0, d, 9), rng.uniform(0.3, 1.0, 9))); ph = np.cumsum(rate) / SR; saw_ = 1 - 2 * (ph % 1); x = bandpass(saw_ ** 5, 180, 2600) + 0.6 * bandpass(saw_ ** 3, 420, 900); return size * x * np.sin(np.pi * np.minimum(1, t / d)) ** 0.6


def split(size=1.0):
    """An oak beam breaks."""
    t = secs(0.7); x = np.zeros(len(t))
    for _ in range(26): a = int(rng.exponential(0.07) * SR); y = knock(rng.uniform(260, 1500), 0.05, rng.uniform(0.3, 1.3)); a = min(a, len(x) - len(y) - 1); x[a : a + len(y)] += y
    return size * (x * 0.8 + bandpass(rng.standard_normal(len(t)), 220, 3600) * np.exp(-t * 15) * 1.1 + np.sin(2 * np.pi * np.cumsum(70 + 160 * np.exp(-t * 30)) / SR) * np.exp(-t * 9))


def iron(f=420, d=1.4, size=1.0):
    """A blow on heavy iron."""
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 5), (1.71, 0.8, 6), (2.43, 0.6, 8), (3.86, 0.5, 10), (5.2, 0.35, 14))) * 0.4 + bandpass(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * 60))


def chain(d, count):
    """Links that run over each other."""
    x = np.zeros(int((d + 0.5) * SR))
    for _ in range(count): y = iron(rng.uniform(900, 2100), 0.16, rng.uniform(0.15, 0.6)); k = int(rng.uniform(0, d) * SR); x[k : k + len(y)] += y[: len(x) - k]
    return x


def bubbles(d, count, lo=260, hi=1500):
    """Air that rises in water: little tones that slide up."""
    out = np.zeros((int((d + 0.4) * SR), 2))
    for _ in range(count): f = lo * (hi / lo) ** rng.random(); q = secs(rng.uniform(0.03, 0.13)); y = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * q / q[-1])) / SR) * np.clip(np.sin(np.pi * q / q[-1]), 0, 1) ** 1.5 * rng.uniform(0.2, 1); place(out, y, rng.uniform(0, d), 1.0, rng.uniform(-0.7, 0.7))
    return out


def deep(d):
    """The sound of being under water: a dark pressure."""
    n = int(d * SR); return noise(d, 30, 170) * (slowly(n, 0.8, 0.5) * 2.4)[:, None] + noise(d, 170, 420) * (slowly(n, 1.6, 0.1) * 0.5)[:, None]


def rip(d=0.55):
    """Sailcloth tears from top to bottom."""
    t = secs(d); n = len(t); teeth = (rng.random(n) < np.interp(t, [0, d * 0.7, d], [70, 620, 200]) / SR).astype(float); x = fftconvolve(teeth * rng.uniform(0.5, 1.5, n), np.exp(-secs(0.012) * 420) * rng.standard_normal(int(0.012 * SR)))[:n]; return np.stack([bandpass(x, 500, 9000), bandpass(np.roll(x, 60), 700, 8000)], 1) * 2.2 + burst(d, 900, 7000, 3.5, 0.02) * 0.5


def flap(size=1.0):
    """Wet cloth that beats in the wind."""
    t = secs(0.30); return size * (bandpass(rng.standard_normal(len(t)), 70, 800) * np.exp(-((t - 0.05) / 0.045) ** 2) * 1.3 + 0.6 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.07) / 0.03) ** 2))


def stroke(d, wet=0.2):
    """A reed pen, or a pencil, on a dry page."""
    n = int(d * SR); t = np.arange(n) / n; return (noise(d, 1700, 7800) * (slowly(n, 21, 0.25))[:, None] + noise(d, 500, 1500) * 0.35 * wet) * (np.minimum(1, np.minimum(t / 0.12, (1 - t) / 0.18)) ** 0.8)[:, None]


def gull(size=1.0):
    d = 0.42; t = secs(d); f = 1250 + 900 * np.sin(np.pi * (t / d) ** 0.7) - 500 * t / d; ph = 2 * np.pi * np.cumsum(f) / SR; return size * (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph)) * np.clip(np.sin(np.pi * t / d), 0, 1) ** 0.7 * (0.8 + 0.2 * np.sin(2 * np.pi * 31 * t))


def fire(a, b, gain):
    out = buf(); d = b - a; place(out, noise(d, 90, 620) * (slowly(int(d * SR), 9, 0.3) * env(int(d * SR), 0.2, 0.2))[:, None], a, gain * 0.7)
    for _ in range(int(d * 26)): t = secs(0.03); place(out, bandpass(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * rng.uniform(120, 420)), a + d * rng.random(), gain * rng.uniform(0.3, 2.4), rng.uniform(-0.3, 0.3))
    return out


def effects():
    """Every sound belongs to something seen (lens/*.h)."""
    out = buf(); put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan)
    whoosh = lambda a, d, lo, hi, peak=0.6, g=0.3, pan=(0, 0): put(a, rush(d, lo, hi, peak, pan), g)
    bed = lambda a, b, x, g, rise=0.4, fall=0.4: put(a - rise, x(b + fall - a + rise) * env(int((b + fall - a + rise) * SR), rise, fall)[:, None], g) if a - rise >= 0 else put(0.0, x(b + fall) * env(int((b + fall) * SR), 0.02, fall)[:, None], g)
    wind = lambda d: noise(d, 140, 900) * slowly(int(d * SR), 1.2, 0.3)[:, None] + noise(d, 900, 2600) * (slowly(int(d * SR), 1.9, 0.05) ** 2)[:, None] * 0.35
    calm = lambda d: sea(d, 0.35); rainy = lambda d: noise(d, 1200, 8000) * slowly(int(d * SR), 3, 0.6)[:, None]
    boom = lambda t, g, k=1: put(t, sound(f"boom-{k}", 0, 2.4, 0.6), g)
    def turn(t, g=0.42, a=0.20, b=0.24, pan=(-0.6, 0.6)): whoosh(t - a, a + b, 260, 3600, a / (a + b), g, pan)          # the camera is torn round
    # 1 space, and the fall into the cloud
    boom(0.0, 0.42); bed(0.0, 3.9, wind, 0.07, 0, 0.4); whoosh(0.5, 3.85, 90, 2600, 0.94, 0.56, (0.1, -0.1)); bed(1.2, 4.3, lambda d: howl(d, 300), 0.10, 1.0, 0.2); whoosh(3.5, 1.25, 400, 5200, 0.62, 0.34)
    # 2 the ship
    a, b = M["ship"], M["bible"]; bed(a, b - 0.05, sea, 0.30, 0.10, 0.12); bed(a, b - 0.05, lambda d: howl(d, 470), 0.15, 0.1, 0.12); bed(a, b - 0.05, rainy, 0.045, 0.1, 0.1); boom(a + 0.02, 0.40, 2)
    for t in (a + 0.55, a + 2.3, a + 3.85): put(t, splash(1.2), 0.24, rng.uniform(-0.4, 0.4)); put(t, burst(1.3, 120, 2600, 3.2, 0.10), 0.24)
    for t in (a + 0.9, a + 1.9, a + 3.2, a + 4.1): put(t, creak(0.7, rng.uniform(70, 120)), 0.10, rng.uniform(-0.5, 0.5))
    put(FLASH[0] + 0.10, thunder(3.0, 0.9), 0.30, 0.2); put(FLASH[2] + 0.08, thunder(2.2, 0.8), 0.26, -0.3); put(b - 0.03, thunder(1.8, 1.4), 0.34)
    # 3 the page and the chart
    bed(b + 0.25, M["people"] - 0.1, lambda d: noise(d, 80, 420), 0.012, 0.2, 0.2); [put(t, stroke(rng.uniform(0.18, 0.34)), 0.030) for t in (b + 0.55, b + 1.05)]; put(b + 0.3, fire(0, 1.2, 0.05)[: int(1.4 * SR)], 0.5); turn(M["sailor"], 0.34)
    for t, f in ((M["sailor"] + 0.20, 2100), (M["maths"] + 0.02, 2350)): put(t, knock(f, 0.08), 0.30); put(t, brass(f * 0.8, 0.9), 0.045); put(t, stone(0.4, 190), 0.12)
    # 4 a fair wind
    a, b = M["people"], M["paul"]; whoosh(a - 0.05, 0.6, 300, 3400, 0.4, 0.26); bed(a + 0.2, b, calm, 0.18, 0.25, 0.2); bed(a + 0.2, b, wind, 0.030, 0.3, 0.2); bed(a + 0.6, b - 0.1, murmur, 0.13, 0.7, 0.2); [put(t, gull(g), 0.035, x) for t, g, x in ((a + 0.75, 1.0, 0.6), (a + 1.18, 0.8, 0.5), (a + 2.05, 0.9, -0.6))]; [put(t, flap(0.6), 0.10, 0.2) for t in (a + 1.0, a + 2.2)]; [put(t, creak(0.6, 80), 0.05) for t in (a + 1.6,)]
    turn(b, 0.30, pan=(0, 0)); put(b + 0.16, chain(0.9, 16), 0.16, -0.1); put(SAID["B1"][12] - 0.1, chain(0.5, 9), 0.15, 0.1); bed(b, M["wind"], calm, 0.09, 0.1, 0.4)
    # 5 the wind
    a, b, c = M["wind"], M["name"], M["nowhere"]; bed(a, b + 0.2, wind, 0.16, 0.5, 0.2); whoosh(a + 0.1, b - a + 0.25, 90, 3400, 0.90, 0.62, (0.6, -0.3)); bed(a + 0.6, c, lambda d: howl(d, 520), 0.20, 0.8, 0.1); boom(b, 0.50, 2); bed(b, c, sea, 0.24, 0.05, 0.15); [put(b + 0.10 + 0.105 * j + rng.uniform(-0.02, 0.02), flap(1.2), 0.30, rng.uniform(-0.3, 0.3)) for j in range(11)]; put(b + 0.3, creak(0.8, 60), 0.16)
    put(c - 0.03, rip(0.62), 0.50); whoosh(c, 0.9, 160, 2600, 0.35, 0.40, (0.2, -0.2)); bed(c + 0.3, M["tunisia"], wind, 0.13, 0.4, 0.3)
    for j in range(5): whoosh(c + 0.35 + 0.72 * j, 1.5, 120, 1100, 0.5, 0.20, (-0.8, 0.8) if j % 2 else (0.8, -0.8))                # it turns
    # 6 to Tunisia, down into the sand, a compass of stone
    a, b, c = M["tunisia"], M["stone"], M["dark"]; whoosh(a, b - a + 0.15, 110, 3800, 0.88, 0.60, (0.5, 0)); put(b - 0.02, burst(1.1, 500, 7500, 3.6, 0.02), 0.20); bed(b + 0.1, c - 0.3, lambda d: noise(d, 1800, 8500) * (slowly(int(d * SR), 4, 0.15) ** 1.5)[:, None], 0.075, 0.2, 0.5); bed(b, c - 0.2, wind, 0.07, 0.2, 0.5); put(SAID["C2"][8] - 0.05, stone(1.0, 80), 0.24); [put(t, knock(1500, 0.07), 0.10, 0.2) for t in (SAID["C2"][6], SAID["C2"][6] + 0.22, SAID["C2"][6] + 0.44)]
    # 7 no sun, no stars
    a, b = M["dark"], M["cargo"]; bed(a + 0.15, b, sea, 0.26, 0.3, 0.08); bed(a + 0.15, b, lambda d: howl(d, 390), 0.17, 0.3, 0.08); put(NIGHT_FLASH + 0.05, thunder(2.4, 1.3), 0.42, -0.2); [put(t, creak(0.7, rng.uniform(55, 90)), 0.13, x) for t, x in ((a + 0.35, 0.3), (a + 1.5, -0.4))]; whoosh(b - 1.05, 1.15, 70, 1500, 0.92, 0.66); put(b - 0.05, splash(1.6), 0.42); put(b - 0.02, burst(1.0, 90, 2200, 4, 0.02), 0.40)
    # 8 under the ship
    a, b = M["cargo"] + 0.08, M["hope"]; bed(a, b + 0.1, deep, 0.26, 0.05, 0.3); put(a, bubbles(1.6, 210), 0.055)
    for i in range(12): t = a + 0.02 + 1.75 * (i / 12) + rng.uniform(0, 0.08); put(t, lowpass(stone(1.0, rng.uniform(70, 120)), 420), 0.34, rng.uniform(-0.5, 0.5)); put(t + 0.03, bubbles(0.5, 34, 200, 900), 0.050, rng.uniform(-0.5, 0.5))
    # 9 hope
    a, b = M["hope"], M["desk"]; bed(a + 0.1, b - 0.15, lambda d: sea(d, 0.4), 0.09, 0.3, 0.2); bed(a + 0.1, b - 0.1, rainy, 0.040, 0.3, 0.15); [put(t, heart(1.0), 0.40) for t in (a + 0.32, a + 1.10)]; put(a + 1.15, rush(0.4, 200, 900, 0.3), 0.10)
    # 10 1848: a clock on the wall, a candle, a chart
    a, b = M["desk"], M["answer"]; put(a + 0.10, rush(0.25, 500, 2400, 0.3), 0.08); bed(a + 0.4, M["far"] + 0.6, lambda d: noise(d, 80, 380), 0.010, 0.3, 0.4)
    for j in range(round((b - a - 0.9) / BEAT)): t = a + 0.35 + j * BEAT; g = 0.13 if t < M["far"] else 0.075; put(t, knock(2500 if j % 2 else 1950, 0.05), g, 0.4); put(t, stone(0.25, 240), g * 0.6, 0.4)
    for t in WALK: put(t, knock(2200, 0.07), 0.24, 0.1); put(t, brass(1700, 0.7), 0.030, 0.1); put(t - 0.34, stroke(0.26), 0.022)
    turn(M["far"], 0.26, 0.15, 0.22); line_a, line_b = M["far"] + 0.10, b - 1.15; put(line_a, stroke(line_b - line_a, 0.5), 0.060, 0.1); put(line_b, knock(1700, 0.08), 0.22, -0.1); whoosh(b - 1.0, 1.5, 90, 1900, 0.62, 0.36, (0, 0)); bed(b - 0.9, CLIMB, wind, 0.10, 0.7, 0.5)
    # 11 the giant walks: a day with every step
    bed(CLIMB, M["land"], wind, 0.12, 0.4, 0.8)
    for j, t in enumerate(STEP_AT[:-1]): g = (j + 1) / 13; put(t, stone(1.2, 66), 0.20 + 0.36 * g, 0.7 - 0.8 * g); put(t, brass(190 + 6 * j, 0.7), 0.035 + 0.045 * g, 0.6 - 0.7 * g); put(t + 0.01, burst(0.5, 70, 900, 7, 0.01), 0.10 + 0.20 * g); put(t - 0.12, rush(0.16, 200, 1500, 0.7), 0.05 + 0.08 * g)
    boom(TOP, 0.55, 2); put(TOP, brass(196, 3.0), 0.12); put(TOP, stone(1.3, 60), 0.50)
    a, b = M["land"], M["felt"]; bed(a, b, wind, 0.060, 0.6, 0.4); whoosh(b - 0.75, 0.95, 80, 1100, 0.8, 0.30)
    # 12 land in the dark; the lead goes down
    a, b = M["felt"], SPLASH; bed(a, b, sea, 0.20, 0.3, 0.05); bed(a, b, lambda d: howl(d, 360), 0.09, 0.3, 0.1); [put(a + x, burst(1.5, 60, 900, 2.2, 0.35), 0.40, 0.1) for x in (0.10, 0.95)]; put(M["depth"] + 0.05, rush(0.5, 300, 2400, 0.5), 0.14); put(M["depth"] + 0.1, stroke(0.8, 0.9), 0.030); put(b - 0.02, splash(0.9), 0.44); put(b + 0.05, bubbles(1.0, 120), 0.060)
    bed(b + 0.05, M["malta"], deep, 0.24, 0.05, 0.12); [(put(t, lowpass(stone(1.4, 74), 600), 0.40), put(t, brass(330, 2.2), 0.05), put(t + 0.02, noise(1.6, 120, 900) * np.exp(-secs(1.6) * 2.4)[:, None], 0.10), put(t + 0.05, bubbles(0.9, 40), 0.040)) for t in (HIT20, HIT15)]; whoosh(HIT15 - 0.62, 0.62, 80, 900, 0.9, 0.24)
    # 13 the bay today
    a, b = M["malta"], M["anchors"]; put(a, splash(1.2), 0.32); put(a, burst(1.0, 400, 5200, 5, 0.02), 0.20); bed(a + 0.3, b, calm, 0.12, 0.3, 0.05); [put(t, gull(g), 0.030, x) for t, g, x in ((a + 0.9, 1.0, 0.5), (a + 1.9, 0.8, -0.5))]
    for t, f in ((a + 1.26, 1480), (a + 1.38, 1760)): put(t, brass(f, 1.3), 0.075, 0.2)
    put(b - 0.02, splash(1.4), 0.40); bed(b + 0.08, M["pray"], deep, 0.24, 0.05, 0.3); put(b + 0.1, bubbles(1.0, 150), 0.055)
    for j, t in enumerate(ANCHOR): x = (-0.4, 0.4, -0.6, 0.2)[j]; put(t, lowpass(stone(1.6, 62), 700), 0.34, x); put(t, lowpass(iron(210, 1.2), 1500), 0.13, x); put(t + 0.02, noise(1.0, 100, 800) * np.exp(-secs(1.0) * 4)[:, None], 0.14); put(t - 0.25, lowpass(chain(0.3, 8), 1600), 0.10, x)
    # 14 the prayer; the ship breaks
    a, b = M["pray"], M["dawn"]; bed(a + 0.1, b, lambda d: sea(d, 0.45), 0.13, 0.3, 0.3); bed(a + 0.15, b - 0.2, murmur, 0.085, 0.4, 0.4); [put(t, creak(0.9, 66), 0.06, x) for t, x in ((a + 0.3, -0.4), (a + 1.2, 0.4))]
    a, b = M["dawn"], M["survived"]; bed(a, b, sea, 0.28, 0.3, 0.1); whoosh(a + 0.1, CRASH - a + 0.05, 60, 1500, 0.95, 0.72, (-0.5, 0.2)); boom(CRASH, 0.62, 3); put(CRASH, splash(2.0), 0.50); put(CRASH + 0.02, burst(1.8, 80, 3000, 2.4, 0.03), 0.46); [put(CRASH + x, split(g), 0.36, p_) for x, g, p_ in ((0.0, 1.2, 0), (0.13, 0.9, -0.5), (0.30, 1.0, 0.4), (0.52, 0.7, 0.2), (0.78, 0.6, -0.3))]; put(CRASH + 0.15, creak(1.0, 48), 0.30)
    # 15 everybody in the water; the beach
    a, b = M["survived"], M["all"]; put(a - 0.05, burst(1.1, 200, 4200, 3.4, 0.05), 0.34); bed(a + 0.1, b + 0.2, sea, 0.24, 0.1, 0.3); bed(a + 0.3, b, lambda d: murmur(d, 1.0), 0.13, 0.3, 0.3); [put(t, splash(0.6), 0.16, x) for t, x in ((a + 0.5, -0.5), (a + 0.95, 0.4), (a + 1.5, -0.2), (a + 1.9, 0.5))]
    put(b - 0.05, burst(1.8, 600, 6500, 2.2, 0.25), 0.26); a, b = M["all"], M["host"]; bed(a + 0.4, b, lambda d: sea(d, 0.5), 0.12, 0.4, 0.4); out[:] += fire(a + 0.1, M["marble"] - 0.1, 0.075); bed(a + 0.3, b, murmur, 0.11, 0.4, 0.4); whoosh(b - 0.10, 0.65, 200, 2600, 0.35, 0.30)
    # 16 the host, and his title in marble
    a, b = M["host"], M["marble"]; bed(a + 0.3, b, lambda d: sea(d, 0.35), 0.055, 0.4, 0.4); [put(a + x, burst(0.5, 200, 1500, 7, 0.05), 0.06) for x in (0.6, 1.9, 3.2)]; bed(b, M["wind2"] - 0.1, lambda d: noise(d, 80, 420), 0.012, 0.3, 0.2)
    for x in (0.55, 0.78, 1.01, 1.36, 1.59, 1.82): put(b + x, knock(1750 + 90 * rng.random(), 0.08), 0.13, 0.2); put(b + x + 0.02, burst(0.25, 1800, 8000, 16), 0.030, 0.2)
    # 17 checked, four times; out into space
    for j, k in enumerate(("wind2", "time2", "depth2", "title2")): turn(M[k], 0.34, 0.12, 0.18, (-0.6, 0.6) if j % 2 else (0.6, -0.6)); put(M[k], stone(1.0, 95), 0.26); put(M[k] + 0.20, stroke(0.16, 0.8), 0.050)
    put(M["depth2"] + 0.13, lowpass(stone(1.0, 80), 700), 0.30); boom(M["check"], 0.40, 2); whoosh(M["check"] - 0.1, 1.6, 120, 2600, 0.30, 0.42, (0, 0)); bed(M["check"] + 0.3, M["writer"], wind, 0.06, 0.4, 0.4)
    # 18 the man who wrote it down
    a, b = M["writer"], M["they"] - 0.10; bed(a + 0.1, M["informative"] + 0.8, lambda d: noise(d, 80, 420), 0.012, 0.4, 0.6); put(a + 0.2, fire(0, 5.2, 0.05)[: int(5.4 * SR)], 0.36); put(a + 0.7, rush(0.9, 260, 900, 0.45), 0.035); turn(b, 0.22, pan=(0, 0)); put(b + 0.35, lowpass(splash(0.25), 3000), 0.10, 0.4); put(b + 0.72, knock(1500, 0.05), 0.08, 0.3)
    pen = M["we"] - 0.12
    for x, d in ((0.00, 0.12), (0.16, 0.10), (0.30, 0.12), (0.46, 0.12), (0.61, 0.24), (0.89, 0.11), (1.03, 0.08), (1.14, 0.07), (1.24, 0.08), (1.35, 0.20), (1.58, 0.07), (1.67, 0.09)): put(pen + x, stroke(d, 0.6), 0.085, 0.05)
    t = M["informative"] - 0.12; put(t, bubbles(0.05, 1, 500, 700), 0.30); put(t + 0.02, lowpass(splash(0.3), 2400), 0.10)
    # 19 into the drop, into space, into the storm
    bed(t + 0.9, DUR, wind, 0.045, 1.4, 0.0); whoosh(DUR - 2.3, 2.3, 70, 1500, 0.97, 0.36); return circle(out)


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
    hush = 1 - 0.55 * window(M["hope"] + 0.2, M["desk"] - 0.1, 0.3, 0.4)[:N] - 0.35 * window(M["they"] + 0.05, M["we"] + 0.5, 0.4, 0.3)[:N]; score = score * hush[:, None]          # where hope goes, and before "we", the music holds its breath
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
