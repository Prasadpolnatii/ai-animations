"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

49 bars of four beats, 120 to the minute, in D minor. It turns to D major at the word "showed", when the land rises. At the river it stops dead, as the
drone does; only the water is left. Three notes that climb belong to the round mountain: they come when its light is seen, and again when it gets its name.
The last bar leads into the first. The narrator is never covered: the music bows slowly, it does not jump.
"""
import json
import pathlib
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, djembe, env, highpass, lowpass, place, reverb, rng
from orchestra import GM, Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

GM.update(piano=0, viola=41, woodblock=115)
ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR, BEAT, SAID = SCORE["marks"], SCORE["duration"], SCORE["beat"], SCORE["said"]
TAIL, BARS = 6, SCORE["bars"]
assert BARS == 49 and abs(DUR / BEAT - 4 * BARS) < 2e-2
N = round(DUR * SR)
ease = lambda x: x * x * (3 - 2 * x)

# ---- moments that the pictures set (lens/direct.h, lens/shots.h)
HALT = M["cross"] + 1.10                                       # the drone stands at the water
WATER = M["later"] - 0.30 + 0.455 * (M["wake"] - 0.02 - M["later"] + 0.30)       # it is over the river
LIGHT = M["wake"] + 0.42                                       # the light on the mountain
NAMES = [M[k] for k in ("gilead", "dan", "naphtali", "ephraim", "manasseh", "judah", "sea", "negev", "jericho", "zoar")]
WHIPS = [M[k] for k in ("north", "south", "east")]
HIDDEN = [SAID["D2"][i] for i in (4, 6, 12)]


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
KEY = {"C": 0, "D": 2, "Eb": 3, "E": 4, "F": 5, "G": 7, "A": 9, "Bb": 10, "B": 11}
# the harmony changes when the picture changes: (second, chord); "m": minor
HARMONY = [(0, "Dm"), (4 * BEAT, "Bb"), (8 * BEAT, "A"), (M["dive"], "Dm"), (M["wrong"], "Eb"), (M["moses"], "Dm"), (M["moses"] + 4 * BEAT, "F"), (M["look"], "Gm"), (M["west"], "Dm"), (M["north"], "F"), (M["south"], "Bb"), (M["east"], "A"), (M["list"], "Dm"), (M["map"], "A"),
           (48 * BEAT, "Dm"), (52 * BEAT, "Bb"), (56 * BEAT, "F"), (60 * BEAT, "C"), (64 * BEAT, "Gm"), (M["calc"], "Dm"), (M["yes"], "F"), (M["nosea"], "Gm"), (M["nodan"], "Eb"), (M["tenth"], "Am"), (M["light"], "Dm"), (M["round"], "F"), (M["remember"], "Dm"), (M["verse"], "F"), (M["saw"], "Gm"),
           (M["showed"], "A"), (M["whole"], "D"), (M["god"], "G"), (M["eyes"], "Bm"), (M["cross"], "A"), (HALT, "Dm"), (M["once"], "Bb"), (M["later"] - 0.35, "Gm"), (WATER, "A"), (LIGHT, "D"), (LIGHT + 4 * BEAT, "G"), (M["two"], "D"), (M["where"], "Bm"), (M["tradition"] - 0.6, "A"), (M["tabor"], "D"), (M["right"] + 4 * BEAT, "G"), (M["atlast"], "D"), (M["informative"], "G"), (M["next"], "Dm"), (M["closer"], "A")]
assert all(a < b for (a, _), (b, _) in zip(HARMONY, HARMONY[1:])), HARMONY


def harmony(t):
    """Which harmony is on at second t: its root, minor or not, and when it ends."""
    k = max(i for i, (a, _) in enumerate(HARMONY) if a <= t % DUR + 1e-3); name = HARMONY[k][1]; return KEY[name.rstrip("m")], name.endswith("m"), HARMONY[k + 1][0] if k + 1 < len(HARMONY) else DUR


def tones(t, low=48):
    """Root, third, fifth at second t, as piano keys from `low` upward."""
    r, minor, _ = harmony(t); k = low + (r - low) % 12; return k, k + (3 if minor else 4), k + 7


def music():
    names = "cello viola violins pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp piano ney reed timpani taiko bells celesta glock woodblock flute trumpet".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), harp2=Part("harp"), slow2=Part("slow_strings"), piano2=Part("piano"), horns2=Part("horns"))
    T = lambda bar, beat=0.0: (4 * bar + beat) * BEAT
    inside = lambda t, *spans: any(a <= t < b for a, b in spans)
    silent = (HALT - 0.02, M["once"] + 0.25)                                                                # at the river nothing plays but the water, and one lonely reed

    def tune(part, text, at, v=84, up=0, legato=0.98):
        """A melody from second `at`; "|" between its bars."""
        out, t = [], at
        for w in text.replace("|", " ").split():
            n, b = w.split(":"); out.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t)); t += float(b) * BEAT
        part.line(out + [(None, t)], v, legato)

    def all_of(at, length, v=100, who=(("trombones", 43, 1.0), ("horns", 50, .95), ("choir", 57, .85), ("strings", 62, .95))):
        for n, low, g in who: [p[n].note(k, at, length, v * g) for k in tones(at + 0.02, low)]

    def drum(t, v, k="D2"): p["taiko"].note(k, t, 0.6, min(127, v)); p["taiko"].note("A1", t, 0.6, min(127, v * 0.85))
    def run(a, b, lo, hi, who=("violins", "harp"), v0=56, v1=104, steps=(0, 2, 3, 5, 7, 8, 10)):
        """A scale of D that rushes from lo to hi and arrives at b."""
        keys = [k for k in range(lo, hi + 1) if (k - 2) % 12 in steps] if lo < hi else [k for k in range(lo, hi - 1, -1) if (k - 2) % 12 in steps]
        for j, k in enumerate(keys): t = a + (b - a) * j / len(keys); [p[n].note(k, t, (b - a) / len(keys) * 1.3, v0 + (v1 - v0) * j / len(keys)) for n in who]

    # 1 the engine of the flight: sixteenths of the low strings; how loud they are, scene by scene
    loud = curve((0, 92), (2.2, 78), (4.2, 88), (M["dive"], 116), (M["wrong"], 104), (M["wrong"] + 0.3, 0), (M["moses"], 0), (M["look"], 0), (M["west"] - 0.4, 0), (M["west"], 96), (M["list"] - 0.3, 108), (M["list"], 0), (M["map"], 0), (M["flight"], 88), (M["gilead"], 104), (M["zoar"], 116), (M["could"] - 0.2, 70), (M["could"] + 0.5, 0), (M["calc"], 0), (M["curve"], 62), (M["yes"], 78), (HIDDEN[0] - 0.3, 86), (HIDDEN[0], 0), (HIDDEN[0] + 0.8, 60), (HIDDEN[1] - 0.2, 84), (HIDDEN[1], 0), (M["light"] - 0.3, 0), (M["light"] + 0.4, 74), (M["round"] + 1.2, 58), (M["remember"], 0), (M["verse"] - 0.1, 0), (M["verse"] + 0.4, 80), (M["verse"] + 1.4, 0),
                 (M["showed"] - 0.5, 0), (M["showed"] + 0.8, 72), (M["whole"], 112), (M["god"] - 0.3, 106), (M["god"] + 0.3, 0), (M["cross"] - 0.3, 0), (M["cross"], 90), (HALT - 0.02, 120), (HALT, 0), (M["once"] + 1.0, 0), (M["later"] - 0.4, 66), (WATER, 112), (M["wake"] - 0.15, 104), (M["wake"], 0), (M["two"], 0), (M["where"], 0), (M["tabor"] - 0.1, 0), (M["tabor"] + 0.2, 80), (M["right"], 74), (M["atlast"], 96), (M["informative"], 70), (M["informative"] + 1.0, 34), (M["next"] - 0.3, 44), (M["next"], 0), (M["closer"] - 0.1, 0), (M["closer"] + 0.3, 84), (DUR, 96), (DUR + 5, 0))
    for h in range(16 * BARS):
        t = h * BEAT / 4; i = h % 16; v = loud[int(t * SR)]
        if v < 14: continue
        r, th, f = tones(t + 0.03, 38); R, TH, F_ = tones(t + 0.03, 57); v *= (1.12 if i % 8 == 0 else 1.0 if i % 4 == 0 else 0.76) * rng.uniform(0.95, 1.05); e = rng.uniform(0, 0.005)
        low = (r, r + 12, f, r + 12, th + 12, r + 12, f, r + 12, r, r + 12, f, r + 12, th + 12, f, r + 12, f)[i]; high = (R, F_, R + 12, F_, TH + 12, F_, R + 12, F_, R, F_, R + 12, F_, TH + 12, R + 12, F_, TH)[i]
        p["cello"].note(low, t + e, BEAT * 0.22, v)
        if v > 60: p["viola"].note(high, t + e, BEAT * 0.21, v * 0.74)
        if v > 92 and i % 2 == 0: p["violins"].note(high + 12, t + e, BEAT * 0.30, v * 0.50)
    # 2 long strings under everything: one harmony grows out of the other
    sw = ((0, 100), (2, 78), (4.2, 88), (4.5, 112), (6.4, 104), (6.7, 60), (8.4, 88), (8.6, 66), (11, 82), (12.4, 70), (14.3, 106), (17.7, 104), (18.1, 0), (21.4, 0), (22.2, 92), (24, 100), (31.8, 118), (32.9, 82), (34.6, 44), (35.4, 30), (38.6, 72), (40.8, 60), (HIDDEN[0], 20), (43.6, 40), (HIDDEN[1], 18), (46.6, 34), (48.3, 62), (51, 74), (52.1, 52), (53.6, 40), (56.2, 44), (58.4, 120), (60.2, 118), (60.7, 46), (62.5, 54), (64.1, 50), (HALT - 0.1, 116), (HALT, 0), (M["once"], 0), (M["once"] + 0.6, 40), (72.6, 76), (WATER, 112), (74.7, 100), (74.85, 14), (LIGHT - 0.05, 10), (LIGHT, 118), (77, 96), (80.4, 92), (81, 52), (84.3, 50), (84.7, 104), (87, 84), (89.8, 118), (91.2, 96), (92.2, 58), (93.9, 46), (94.2, 0), (96.7, 0), (97.9, 108), (DUR + 5, 40))
    for name in ("slow_strings", "slow2", "strings", "bass"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[name].swell(a, b, x, y)
    full = [(0, M["wrong"]), (M["west"], M["list"]), (M["flight"], M["could"]), (M["showed"], M["god"]), (WATER, M["wake"]), (LIGHT, M["two"]), (M["tabor"], M["right"]), (M["atlast"], M["informative"]), (M["closer"], DUR + 1)]
    for (a, _), (e, _) in zip(HARMONY, HARMONY[1:] + [(DUR, "")]):
        for s0, s1 in ((M["list"] - 0.1, M["map"]), silent, (M["wake"] - 0.02, LIGHT), (M["next"] + 0.1, M["closer"])):               # a page, the river, the sleepers, the page again: no carpet
            if s0 <= a < s1: a = min(s1, e)
            elif a < s0 < e: e = s0
        if e - a < 0.12: continue
        d = e - a + 0.05; r, th, f = tones(a + 0.03, 50); [p["slow_strings"].note(k, a, d, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, d, 66) for k in (th + 12, f + 12)]; p["bass"].note(tones(a + 0.03, 26)[0], a, d, 86)
        if inside(a + 0.05, *full): [p["strings"].note(k, a, d, 72) for k in (r + 12, th + 12, f + 12, r + 24)]
    # 3 the hook, and over the edge
    all_of(0.0, 1.5, 112); p["tuba"].note(26, 0.0, 2.0, 112); drum(0.0, 124); flight = "D4:1 A4:1.5 G4:.5 F4:1 | E4:.5 F4:.5 D4:1 A#3:1 C4:.8"; tune(p["horns"], flight, 0.02, 98); tune(p["cello2"], flight, 0.02, 92, -1); run(M["dive"] - 0.62, M["dive"], 62, 93)
    all_of(M["dive"], 1.8, 120); p["tuba"].note(26, M["dive"], 2.0, 120); drum(M["dive"], 127); tune(p["trombones"], "D4:.5 F4:.5 A4:1 G4:.5 F4:.5 D4:.8", M["dive"] + 0.02, 96); tune(p["violins"], "D5:.5 F5:.5 A5:1 G5:.5 F5:.5 D5:.8", M["dive"] + 0.02, 78); run(M["dive"] + 0.35, M["wrong"], 98, 45, ("harp", "violins"), 88, 60)
    # 4 something does not add up: a harmony that does not belong here; stars
    w = M["wrong"]; [p["tremolo"].note(k, w, M["moses"] - w - 0.1, 80) for k in (63, 67, 70, 74)]; p["tremolo"].swell(w, w + 1.1, 30, 104).swell(w + 1.1, M["moses"], 104, 20); p["bells"].note(39, w + 0.05, 2.6, 66); [p["celesta"].note(k, w + 0.18 + 0.13 * j, 0.5, 58 + 2 * j) for j, k in enumerate((87, 82, 79, 75, 79, 82, 87, 91, 87, 82))]; run(M["moses"] - 0.75, M["moses"] - 0.05, 55, 86, ("harp",), 40, 84, (0, 1, 3, 5, 8, 10))
    # 5 the old man: a noble song of the cello
    m = M["moses"]; tune(p["cello2"], "D3:1.5 A3:.5 G3:1 F3:1 | A3:2 C4:1.8 | A#3:1.5 A3:.5 G3:1 A#3:.8", m, 98); tune(p["horns"], "D4:4 | C4:2 F4:1.8 | D4:2", m, 58); [p["harp"].note(k, m + 0.5 * BEAT * j, 0.8, 60) for j, k in enumerate((50, 57, 62, 65, 69, 65, 62, 57, 53, 60, 65, 69, 72, 69, 65, 60))]
    [p["tremolo"].note(k, M["look"], M["west"] - M["look"], 80) for k in (62, 67, 70, 74, 79)]; p["tremolo"].swell(M["look"], M["west"], 14, 122); [p["timpani"].note("D2", M["west"] - 1.3 + 0.065 * j, 0.1, 22 + 3.6 * j) for j in range(20)]
    # 6 west, north, south, east: four blows, four harmonies
    for t, chord, low in ((M["west"], (50, 57, 62, 65), 26), (M["north"], (53, 60, 65, 69), 29), (M["south"], (46, 58, 62, 65), 34), (M["east"], (45, 57, 61, 64, 69), 33)): [(p["trombones"].note(k, t, 0.62, 100), p["horns"].note(k + 12, t, 0.62, 86), p["strings"].note(k + 12, t, 0.7, 90)) for k in chord]; p["tuba"].note(low, t, 0.7, 118); p["choir"].note(chord[-1] + 12, t, 0.7, 88); drum(t, 122); p["bells"].note(chord[1] + 12, t, 0.8, 54)
    run(M["list"] - 0.62, M["list"] - 0.02, 57, 100, ("violins", "harp", "flute"), 70, 118); drum(M["list"], 88)
    # 7 a boring list: one finger, one clock
    for a, b in ((M["list"] + 0.05, M["map"] - 0.05), (M["next"] + 0.12, M["closer"] - 0.05)):
        k0 = int(np.ceil(a / BEAT)); beats = [k0 + i for i in range(20) if (k0 + i) * BEAT < b]
        for i, x in enumerate(beats): p["pizz"].note((50, 57, 53, 57)[x % 4], x * BEAT, 0.25, 66 if x % 4 == 0 else 54); p["woodblock"].note(72 if x % 2 else 76, x * BEAT + 0.5 * BEAT, 0.08, 40)
        tune(p["piano"], "D5:1 D5:1 D5:1 D5:1 D5:1 D5:1", k0 * BEAT, 34)
    # 8 the mountains push through the page; the great flight: a name, a chord, a bell
    a, f = M["map"], M["flight"]; [p["timpani"].note("A1", a + 0.045 * j, 0.08, 34 + 4.6 * j) for j in range(int((f + 0.1 - a) / 0.045))]; run(a + 0.02, f + 0.10, 45, 93, ("harp", "violins", "viola"), 46, 116); drum(f + 0.02, 122); all_of(f + 0.02, 1.6, 108)
    song = "A3:1 C#4:.5 E4:.5 A4:1.5 G4:.5 | F4:1 D4:.5 F4:.5 A4:1.5 G4:.5 | F4:1 D4:.5 F4:.5 Bb4:2 | A4:1 F4:.5 A4:.5 C5:1.5 Bb4:.5 | G4:1 E4:.5 G4:.5 C5:1 E5:1 | D5:3"
    tune(p["horns"], song, T(11), 110); tune(p["trombones"], song, T(11), 88, -1); tune(p["violins"], song, T(11), 88, 1); tune(p["trumpet"], song, T(11), 56); [p["choir"].note(k, T(b), 3.9 * BEAT, 84) for b in (12, 13, 14, 15) for k in tones(T(b) + 0.02, 57)]
    for i, t in enumerate(NAMES): r, th, q = tones(t + 0.02, 74); left = max(0.35, min(1.2, harmony(t + 0.02)[2] - t)); p["bells"].note(r, t, left, 74); [p["glock"].note(k + 12, t + 0.03 * j, min(0.7, left), 60) for j, k in enumerate((r, th, q))]; drum(t, 96 + 2 * i); p["tuba"].note(tones(t + 0.02, 26)[0], t, 0.5, 100)
    # 9 but could he really see it? The harmony waits; night
    c = M["could"]; [p["oohs"].note(k, c, M["calc"] - c, 74) for k in (55, 62, 67, 70)]; p["oohs"].swell(c, c + 0.8, 40, 100).swell(c + 0.8, M["calc"], 100, 10); tune(p["ney"], "D5:1.7 C5:.5 Bb4:1.4 A4:1.3", c + 0.75, 66)
    # 10 the light runs over the land: glass and harp, climbing with it; then three times: hidden
    a, b = M["calc"] + 0.10, M["yes"] - 0.45; k = [n for n in range(50, 102) if (n - 2) % 12 in (0, 3, 5, 7, 10)]
    for j in range(len(k) * 2 - 1): t = a + (b - a) * (j / (2 * len(k))) ** 0.92; n = k[j // 2] if j % 2 == 0 else k[min(len(k) - 1, j // 2 + 2)]; p["celesta"].note(n if n < 99 else n - 12, t, 0.8, 50 + 0.8 * j); p["harp"].note(n, t, 1.0, 48 + 0.9 * j); (p["piano"].note(n - 12, t, 0.6, 40 + 0.6 * j) if j % 2 == 0 else None)
    p["choir"].swell(a, b, 10, 96); [p["choir"].note(x, a, M["yes"] - a, 78) for x in (62, 65, 69)]; [p["choir"].note(x, M["yes"], M["nosea"] - M["yes"], 78) for x in (60, 65, 69)]; p["choir"].swell(b, M["nosea"], 96, 60); all_of(SAID["D2"][1], 1.0, 92, (("horns", 53, 1), ("strings", 65, .9))); [p["bells"].note(x, SAID["D2"][1], 2.2, 66) for x in (65, 72, 77)]
    for t, chord, v in ((HIDDEN[0], (31, 38, 43), 118), (HIDDEN[1], (27, 34, 39), 122), (HIDDEN[2], (33, 40, 45), 127)): [p["piano2"].note(x, t, 2.6, v * 0.82) for x in chord]; p["tuba"].note(chord[0], t, 1.0, v); [p["trombones"].note(x + 12, t, 0.7, v * 0.8) for x in chord]; drum(t, v); drum(t + 0.05, v * 0.7)
    [p["tremolo"].note(x, M["tenth"], HIDDEN[2] - M["tenth"], 70) for x in (57, 60, 64)]; p["tremolo"].swell(M["tenth"], HIDDEN[2], 24, 112)
    # 11 north, along the last light: three notes that climb belong to the round mountain
    def mountain(t, v, major=False, who=("celesta", "ney", "horns"), slow=1.0):
        for j, n in enumerate((62, 66 if major else 65, 69)):
            for w_, up, g in zip(who, (24, 12, 0), (1, .82, .9)): p[w_].note(n + up, t + j * BEAT * slow, BEAT * slow * (3.2 if j == 2 else 1.05), v * g)
            p["bells"].note(n + 12, t + j * BEAT * slow, 2.4, v * 0.62)
    run(M["light"] + 0.02, M["round"], 74, 98, ("harp",), 40, 74); mountain(M["round"] + 0.62, 80); [p["harp2"].note(x, M["round"] + 0.4 + 0.25 * BEAT * j, 0.9, 50) for j, x in enumerate((57, 60, 65, 69, 72, 69, 65, 60) * 2)]; mountain(M["remember"] - 0.02, 66, False, ("celesta", "oohs", "glock"), 0.5)
    # 12 read the verse again
    v = M["verse"]; run(v - 0.02, v + 1.35, 95, 50, ("harp", "violins"), 72, 46); [p["pizz"].note(x, M["saw"] + BEAT * j, 0.3, 62) for j, x in enumerate((43, 50, 55, 50, 46))]; p["cello2"].note(43, M["saw"], M["showed"] - M["saw"], 66).swell(M["saw"], M["showed"], 40, 86)
    # 13 the LORD showed him: out of one low note the whole orchestra, and minor turns to major
    s, w = M["showed"], M["whole"]; p["choir"].swell(s - 0.1, w, 20, 126).swell(w, M["god"], 126, 112); p["horns"].swell(s, w, 50, 124); [p["choir"].note(x, s, w - s, 104) for x in (57, 61, 64, 69)]; [p["timpani"].note("A1", s + 0.9 + 0.055 * j, 0.08, 20 + 3.4 * j) for j in range(int((w - s - 0.9) / 0.055))]; run(s + 0.7, w, 45, 98, ("violins", "harp", "viola"), 40, 122, (0, 2, 4, 5, 7, 9, 11)); [p["tremolo"].note(x, s, w - s, 90) for x in (69, 73, 76, 81)]; p["tremolo"].swell(s, w, 10, 124)
    all_of(w, M["god"] - w, 122); p["tuba"].note(26, w, 2.0, 122); drum(w, 127); drum(w + 0.14, 100); [p["bells"].note(x, w + 0.02, 1.8, 90) for x in (62, 69, 74, 78)]; glory = "D5:1.5 A4:.5 F#5:1.5 E5:.5"; tune(p["trumpet"], glory, w, 92); tune(p["horns2"], glory, w, 118, -1); tune(p["violins"], glory, w, 100, 1); [drum(w + BEAT * x, g) for x, g in ((1, 84), (1.5, 72), (2, 112), (3, 92), (3.5, 84))]
    # 14 He speaks: choir without words; one cello
    g = M["god"]; [p["oohs"].note(x, g, M["eyes"] - g, 78) for x in (55, 62, 67, 71)]; [p["oohs"].note(x, M["eyes"], M["cross"] - M["eyes"] - 0.1, 78) for x in (54, 62, 66, 71)]; p["oohs"].swell(g, g + 0.6, 60, 96).swell(g + 0.6, M["cross"], 96, 74); tune(p["cello2"], "D4:1.5 B3:.5 C#4:.5 F#4:1.6", M["eyes"] - 0.02, 78); [p["harp"].note(x, M["eyes"] + BEAT * 0.5 * j, 0.9, 52) for j, x in enumerate((59, 62, 66, 71, 74, 71, 66))]
    # 15 but you will not cross over: down from the mountain, and stop
    c = M["cross"]; run(c - 0.05, HALT - 0.02, 90, 38, ("violins", "viola", "harp"), 92, 122); [drum(c + (HALT - c) * (j / 13) ** 0.86, 66 + 4.6 * j) for j in range(13)]; [p["tremolo"].note(x, c, HALT - c - 0.03, 92) for x in (57, 61, 64, 70)]; p["tremolo"].swell(c, HALT, 50, 127); [p["trombones"].note(x, c + 0.3, HALT - c - 0.33, 104) for x in (45, 52, 57)]; p["trombones"].swell(c + 0.3, HALT, 40, 124)
    # 16 the river: one reed; the last note of a piano
    d = M["dies"]; tune(p["reed"], "A4:1 F4:1 E4:.5 D4:2", d + 0.35, 74); tune(p["cello2"], "D3:4.5", d + 0.35, 44); [p["piano2"].note(x, M["river"] + 0.1, 1.7, 58) for x in (38, 50, 57)]; p["ney"].note(69, M["river"] + 0.65, 0.8, 40)
    # 17 only the staff; the years race
    o, l = M["once"], M["later"]; j, t = 0, o + 0.55
    while t < l - 0.35: q = (t - o - 0.55) / (l - 0.35 - o - 0.55); x = (62, 65, 70, 74, 77, 74, 70, 65)[j % 8]; p["harp"].note(x + (12 if q > 0.6 else 0), t, 0.5, 50 + 40 * q); p["celesta"].note(x + 12, t, 0.4, 44 + 34 * q); j += 1; t += BEAT * (0.5 - 0.30 * q)
    tune(p["horns"], "D4:1 F4:1 Bb4:1.5", SAID["G1"][5] - 0.1, 70); run(l - 0.35, WATER, 45, 93, ("violins", "viola", "harp"), 46, 118); [p["timpani"].note("A1", WATER - 0.72 + 0.048 * i, 0.08, 30 + 5 * i) for i in range(15)]
    # 18 it crosses the river
    all_of(WATER, 1.15, 116); p["tuba"].note(33, WATER, 1.2, 118); drum(WATER, 126); tune(p["horns2"], "A4:.5 C#5:.5 E5:.8 A5:.5", WATER, 100, -1); tune(p["violins"], "A4:.5 C#5:.5 E5:.8 A5:.5", WATER, 88, 1)
    # 19 the light: it stands there at once, and stays
    z, g2, w2 = M["where"], LIGHT + 4 * BEAT, M["two"]
    for a, b, ks, os_ in ((LIGHT, g2, (57, 62, 66, 69, 74), (50, 57, 66)), (g2, w2, (55, 62, 67, 71, 74), (50, 55, 67)), (w2, z, (57, 62, 66, 69, 74), (50, 57, 66))): [p["choir"].note(x, a, b - a + 0.03, 100) for x in ks]; [p["oohs"].note(x, a, b - a + 0.03, 86) for x in os_]
    p["choir"].swell(LIGHT, LIGHT + 1.4, 126, 100).swell(LIGHT + 1.4, z, 100, 66); p["oohs"].swell(LIGHT, z, 118, 40); [p["bells"].note(x, LIGHT + 0.01, 4 * BEAT, 88) for x in (50, 62, 69, 74, 78)]; [p["harp"].note(x, LIGHT + 0.02 * i, 1.6, 100 - i) for i, x in enumerate(n for n in range(38, 98) if (n - 2) % 12 in (0, 4, 7))]; [p["glock"].note(x, LIGHT + 0.12 + 0.11 * i, 1.0, 66 - 3 * i) for i, x in enumerate((86, 90, 93, 98, 93, 90, 86))]
    tune(p["horns"], "D4:2 A4:2 | G4:1 B4:1 D5:1.5", LIGHT, 80); tune(p["cello2"], "F#3:2 E3:1 D3:.5", M["two"], 90); [p["harp2"].note(x, g2 + BEAT * 0.5 * i, 0.5, 54) for i, x in enumerate((55, 62, 67, 71, 74, 71, 67))]; [p["harp2"].note(x, w2 + BEAT * 0.5 * i, 0.9, 54) for i, x in enumerate((57, 62, 66, 69, 74, 69, 66))]
    # 20 where was it? the question; then the three notes, and the mountain has its name
    p["celesta"].note(83, z + 0.1, 1.6, 60); p["celesta"].note(78, z + 0.1 + BEAT, 1.8, 52); tune(p["ney"], "B4:1 D5:1 C#5:2", SAID["H1"][1] + 0.1, 56); [p["tremolo"].note(x, M["tradition"] - 0.6, M["tabor"] - M["tradition"] + 0.6, 76) for x in (57, 61, 64, 69)]; p["tremolo"].swell(M["tradition"] - 0.6, M["tabor"], 10, 116); run(M["tabor"] - 0.5, M["tabor"], 57, 93, ("harp", "violins"), 44, 92, (0, 2, 4, 5, 7, 9, 11))
    b = M["tabor"]; all_of(b, 1.3, 92, (("horns", 50, .9), ("strings", 57, 1), ("choir", 57, .8))); drum(b, 96); mountain(b + 0.02, 96, True); mountain(M["roundone"] + 0.05, 88, True, ("celesta", "flute", "horns"), 0.5)
    # 21 if that is right: the song of the old man, in major; at last
    r = M["right"]; tune(p["cello2"], "D3:1.5 A3:.5 G3:1 F#3:1 | B3:.8 G3:.8", r, 98); tune(p["violins"], "F#4:2 A4:2 | B4:.8 D5:.8", r, 74); a = M["atlast"]; all_of(a, M["informative"] - a, 108); p["tuba"].note(38, a, 1.6, 96); drum(a, 104); [p["bells"].note(x, a, 1.25, 84) for x in (62, 74, 78, 81)]; tune(p["horns2"], "D5:1.5 A4:.5 F#5:1.2", a, 104, -1); tune(p["trumpet"], "D5:1.5 A4:.5 F#5:1.2", a, 66); [p["harp"].note(x, a + 0.028 * i, 0.95, 92 - i) for i, x in enumerate(n for n in range(50, 98) if (n - 2) % 12 in (0, 4, 7))]; run(a - 0.45, a, 57, 90, ("violins", "harp2"), 40, 88, (0, 2, 4, 5, 7, 9, 11))
    # 22 softly over the water
    i0 = M["informative"]; [p["harp"].note(x, i0 + 0.35 + BEAT * 0.5 * j, 1.6, 58 - j) for j, x in enumerate((55, 62, 67, 71, 74, 71, 67, 62, 55, 62))]; tune(p["flute"], "B4:1 D5:1 F#5:1.5", i0 + 0.5, 54); [p["oohs"].note(x, i0, M["next"] - i0, 60) for x in (59, 62, 67)]
    # 23 look closer: into the page, and round again
    q = M["closer"]; run(q + 0.05, DUR - 0.02, 45, 93, ("violins", "harp", "viola"), 40, 120, (0, 2, 3, 5, 7, 8, 11)); [p["timpani"].note("A1", q + 0.35 + 0.05 * j, 0.08, 18 + 4.4 * j) for j in range(int((DUR - q - 0.37) / 0.05))]; [p["tremolo"].note(x, q, DUR - q - 0.02, 86) for x in (57, 61, 64, 69)]; p["tremolo"].swell(q, DUR, 16, 122)
    # 24 drums under the flight
    for a, b, pat, g in ((0.0, M["dive"] - 0.6, (96, 0, 0, 58, 0, 0, 78, 0), 0.8), (M["dive"], M["wrong"] - 0.1, (110, 0, 60, 84, 0, 62, 96, 54), 1.0), (M["west"], M["list"] - 0.4, (80, 0, 54, 70, 0, 54, 74, 50), 0.9), (M["flight"], M["could"] - 0.3, (108, 0, 60, 84, 0, 64, 96, 60), 1.0), (M["whole"], M["god"] - 0.2, (104, 0, 62, 80, 0, 66, 92, 60), 0.9), (WATER, M["wake"] - 0.2, (112, 0, 64, 88, 0, 66, 98, 62), 1.0), (M["tabor"] + BEAT, M["right"], (70, 0, 0, 52, 0, 0, 60, 0), 0.8), (M["atlast"], M["informative"] - 0.3, (84, 0, 50, 66, 0, 52, 72, 50), 0.8)):
        for h in range(int((b - a) / (BEAT / 2))): (drum(a + h * BEAT / 2, pat[h % 8] * g) if pat[h % 8] and h else None)
    for (a, b) in ((0, M["wrong"]), (M["flight"], M["could"] - 0.2), (M["whole"], M["god"]), (WATER, M["wake"] - 0.1), (M["atlast"], M["informative"])):
        for x in range(int(np.ceil(a / BEAT)), int(b / BEAT) + 1): p["timpani"].note(tones(x * BEAT + 0.03, 36)[0 if x % 4 != 3 else 2], x * BEAT, 0.6, 92 if x % 4 == 0 else 62) if x * BEAT < b else None
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.86, cello2=.98, viola=.60, violins=.50, pizz=.90, slow_strings=.62, slow2=.50, strings=.44, tremolo=.36, bass=.80, horns=.70, horns2=.62, trombones=.54, tuba=.60, trumpet=.34, choir=.62, oohs=.60, harp=.72, harp2=.46, piano=.50, piano2=.80, ney=.60, reed=.66, timpani=.74, taiko=.92, bells=.44, celesta=.60, glock=.24, woodblock=.30, flute=.52)
    pan = dict(cello=.18, cello2=-.05, viola=-.3, violins=-.35, pizz=-.15, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, horns2=.25, trombones=.3, tuba=.2, trumpet=.2, choir=0, oohs=0, harp=-.35, harp2=.4, piano=-.1, piano2=.05, ney=.1, reed=-.08, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3, woodblock=.35, flute=-.2)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += hand_drums(); cut = 1 - window(HALT, M["dies"] + 0.20, 0.03, 0.10)[:, None]; wet = reverb(dry * (0.25 + 0.75 * cut), 3.4, 1.0); m = min(len(wet), len(dry)); out = dry * cut; out[:m] = out[:m] * 0.80 + wet[:m] * 0.34 * (0.30 + 0.70 * cut[:m]); return circle(out)          # at the river even the echo is short


def hand_drums():
    """Drums of skin under the two great flights."""
    out = buf()
    for a, b, g in ((M["dive"], M["wrong"], 0.22), (M["flight"], M["could"] - 0.3, 0.24), (WATER, M["wake"] - 0.15, 0.24)):
        for i in range(int((b - a) / (BEAT / 4))):
            c = "D.t.tkD.t.tkD.tk"[i % 16]; t = a + i * BEAT / 4; u = min(1, (t - a) / 0.5 + 0.5) * min(1, (b - t) / 0.7 + 0.25)
            if c != ".": place(out, djembe({"D": "bass", "t": "tone", "k": "slap"}[c]), t, g * u * {"D": 1, "t": .55, "k": .5}[c], {"D": .1, "t": -.2, "k": .25}[c])
    return out


# ---------------------------------------------------------------- the sounds of things
def rush(d, lo, hi, peak=0.6, pan=(0, 0)):
    """Air rushing past: noise whose colour rises and falls. Its 28 colours melt into each other."""
    n = int(d * SR); t = np.arange(n) / n; x = rng.standard_normal(n); out = np.zeros(n); steps = 28; L = max(8, min(400, n // steps // 2 - 1))
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps; c = lo * (hi / lo) ** np.exp(-((k / steps - peak) / 0.33) ** 2); i, j = max(0, a - L) if k else 0, min(n, b + L) if k < steps - 1 else n; h = max(0, i - 900); y = bandpass(x[h:j], c * 0.6, c * 1.7)[i - h :]; w = np.ones(j - i)
        if k: w[: 2 * L] = np.linspace(0, 1, 2 * L)
        if k < steps - 1: w[-2 * L :] *= np.linspace(1, 0, 2 * L)
        out[i:j] += y * w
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


def stone(size=1.0, f=170):
    """Something heavy lands."""
    t = secs(0.55); return size * (np.sin(2 * np.pi * np.cumsum(f * 0.45 + f * np.exp(-t * 40)) / SR) * np.exp(-t * 14) + 0.7 * bandpass(rng.standard_normal(len(t)), 140, 1700) * np.exp(-t * 26))


def knock(f=1900, d=0.09, size=1.0):
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 60), (1.62, 0.6, 80), (2.41, 0.4, 110))) * 0.5 + bandpass(rng.standard_normal(len(t)), 700, 5200) * np.exp(-t * 140))


def brass(f=1250, d=2.2, size=1.0):
    """A blow on brass: a long clear ring."""
    t = secs(d); return size * sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 2.0), (2.76, 0.55, 3.4), (5.4, 0.28, 6), (8.93, 0.12, 10))) * np.minimum(1, t / 0.002)


def heart(size=1.0):
    def one(a): u = np.maximum(0, secs(0.46) - a); return np.sin(2 * np.pi * (46 * u + 40 / 45 * (1 - np.exp(-u * 45)))) * np.exp(-u * 17) * np.minimum(1, u / 0.006)
    return size * (one(0) + 0.7 * one(0.19)) * np.minimum(1, (0.46 - secs(0.46)) / 0.05)


def splash(size=1.0):
    t = secs(1.3); return size * (bandpass(rng.standard_normal(len(t)), 260, 6200) * np.exp(-t * 7) * np.minimum(1, t / 0.008) + np.sin(2 * np.pi * np.cumsum(300 * np.exp(-t * 9) + 70) / SR) * np.exp(-t * 11) * 0.8 + 0.5 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.32) / 0.16) ** 2))


def flap(size=1.0):
    """Wet cloth that beats in the wind."""
    t = secs(0.30); return size * (bandpass(rng.standard_normal(len(t)), 70, 800) * np.exp(-((t - 0.05) / 0.045) ** 2) * 1.3 + 0.6 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.07) / 0.03) ** 2))


def crickets(d):
    """Three insects that do not agree."""
    n = int(d * SR); out = np.zeros((n, 2)); t = np.arange(n) / SR
    for f, every, at, pan, g in ((4350, 0.62, 0.05, -0.6, 1.0), (4720, 0.71, 0.31, 0.5, 0.7), (3980, 0.83, 0.18, 0.1, 0.5)):
        x = np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 33 * t - 1.5)) ** 2 * ((t - at) % every < 0.24); x = lowpass(x, 9000); out[:, 0] += x * np.cos((pan + 1) * np.pi / 4) * g; out[:, 1] += x * np.sin((pan + 1) * np.pi / 4) * g
    return out


def paper(d, speed=16, lo=1100, hi=7600):
    """A sheet that is moved: a rustle with small cracks in it."""
    n = int(d * SR); x = noise(d, lo, hi) * (slowly(n, speed, 0.05) ** 1.8)[:, None]; cracks = np.zeros(n); k = rng.integers(0, max(1, n - 400), int(d * 46)); cracks[k] = rng.uniform(0.3, 1.0, len(k)); c = fftconvolve(cracks, np.exp(-secs(0.006) * 700) * rng.standard_normal(int(0.006 * SR)))[:n]; return x + bandpass(c, 1400, 9000)[:, None] * 1.4


def birds(d, count=9):
    out = np.zeros((int(d * SR), 2))
    for _ in range(count):
        a = rng.uniform(0.0, max(0.05, d - 0.5)); f0 = rng.uniform(2700, 4300); pan = rng.uniform(-0.8, 0.8)
        for k in range(int(rng.integers(2, 5))): m = rng.uniform(0.05, 0.11); t = secs(m); f = f0 * (1 + rng.uniform(-0.15, 0.3) * np.sin(np.pi * t / m)); place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(np.sin(np.pi * t / m), 0, 1) ** 1.4, a + k * 0.13, rng.uniform(0.3, 1.0), pan)
    return out


def rotors(d, speed, gain=None):
    """Four small propellers: a hum with many overtones, never quite together. speed: [(second, factor), ...]"""
    n = int(d * SR); t = np.arange(n) / SR; s = np.interp(t, *zip(*speed)); out = np.zeros((n, 2))
    for i, (f, pan) in enumerate(((172, -.5), (178, .4), (185, -.15), (191, .6))):
        wob = 1 + 0.012 * np.sin(2 * np.pi * (3.1 + i) * t + i) + 0.006 * np.sin(2 * np.pi * (11 + 2 * i) * t); ph = 2 * np.pi * np.cumsum(f * s * wob) / SR; x = sum(g * np.sin(k * ph + k * i) for k, g in ((1, .8), (2, 1), (3, .55), (4, .42), (6, .24), (8, .13))); out += (x * (0.85 + 0.15 * np.sin(ph / 2)))[:, None] * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)])
    air = noise(d, 700, 5200) * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(180 * s) / SR))[:, None]; out = out * 0.16 + air * 0.22; return out if gain is None else out * np.interp(t, *zip(*gain))[:, None]


def shimmer(d, lo=1800, hi=9000, count=90):
    """Light, if one could hear it: many tiny bells that begin one after the other."""
    out = np.zeros((int((d + 1.2) * SR), 2))
    for i in range(count): f = lo * (hi / lo) ** rng.random(); q = secs(rng.uniform(0.25, 0.9)); place(out, np.sin(2 * np.pi * f * q) * np.exp(-q * 7) * np.minimum(1, q / 0.004), d * (i / count) ** 1.0 + rng.uniform(0, 0.03), rng.uniform(0.15, 0.6), rng.uniform(-0.8, 0.8))
    return out


def brook(d):
    """A quiet river: water that licks at stones."""
    n = int(d * SR); out = noise(d, 180, 1100) * (slowly(n, 2.2, 0.35) * 0.5)[:, None] + noise(d, 1100, 5200) * (slowly(n, 5.0, 0.1) ** 1.6 * 0.42)[:, None]
    for _ in range(int(d * 15)): f = rng.uniform(380, 1500); q = secs(rng.uniform(0.03, 0.10)); place(out, np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * q / q[-1])) / SR) * np.clip(np.sin(np.pi * q / q[-1]), 0, 1) ** 1.5, rng.uniform(0, max(0.01, d - 0.12)), rng.uniform(0.03, 0.15), rng.uniform(-0.8, 0.8))
    return out


def effects():
    """Every sound belongs to something seen (lens/direct.h, lens/shots.h)."""
    out = buf(); put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan)
    whoosh = lambda a, d, lo, hi, peak=0.6, g=0.3, pan=(0, 0): put(a, rush(d, lo, hi, peak, pan), g)
    bed = lambda a, b, x, g, rise=0.4, fall=0.4: put(a - rise, x(b + fall - a + rise) * env(int((b + fall - a + rise) * SR), rise, fall)[:, None], g) if a - rise >= 0 else put(0.0, x(b + fall) * env(int((b + fall) * SR), 0.004, fall)[:, None], g)
    wind = lambda d: noise(d, 140, 900) * slowly(int(d * SR), 1.2, 0.3)[:, None] + noise(d, 900, 2600) * (slowly(int(d * SR), 1.9, 0.05) ** 2)[:, None] * 0.35
    boom = lambda t, g, k=1: put(t, sound(f"boom-{k}", 0, 2.4, 0.6), g)
    def turn(t, g=0.40, a=0.18, b=0.24, pan=(-0.6, 0.6)): whoosh(t - a, a + b, 260, 3800, a / (a + b), g, pan)          # the head is turned
    def cloak(a, b, g=0.075):
        for t in np.arange(a, b, 0.31): put(t + rng.uniform(-0.09, 0.09), flap(rng.uniform(0.5, 1.1)), g, rng.uniform(-0.1, 0.5))
    # 1 a mountain, an old man, a drone; it dives
    D, W = M["dive"], M["wrong"]; boom(0.0, 0.34); bed(0.0, D, wind, 0.070, 0, 0.2); cloak(0.2, D); put(0.0, rotors(D + 0.35, [(0, 1.20), (0.5, 1.12), (1.3, 0.96), (2.2, 1.0), (D - 0.6, 1.0), (D, 1.42), (D + 0.35, 1.7)], [(0, 0.85), (0.25, 1.0), (0.7, 0.62), (1.4, 0.34), (2.4, 0.24), (D - 0.6, 0.24), (D - 0.1, 0.6), (D + 0.35, 0.0)]), 0.135)
    whoosh(D - 0.30, 0.85, 300, 5200, 0.45, 0.36, (-0.5, 0.5)); boom(D + 0.02, 0.34, 2); whoosh(D + 0.1, W - D + 0.2, 120, 4200, 0.80, 0.56, (0.3, -0.3)); bed(D + 0.2, W, wind, 0.16, 0.2, 0.15); put(D + 0.25, rotors(W - D - 0.1, [(0, 1.6), (0.7, 1.9), (1.9, 1.75)], [(0, 0.3), (0.5, 0.42), (W - D - 0.1, 0.0)]), 0.10)
    # 2 the loop: up into the stars, over, and down again
    whoosh(W - 0.05, 1.25, 140, 2400, 0.35, 0.42, (-0.4, 0.4)); bed(W + 0.5, W + 1.2, lambda d: noise(d, 60, 300), 0.03, 0.3, 0.3); whoosh(W + 0.95, 1.28, 120, 4600, 0.86, 0.60, (0.5, -0.2)); put(M["moses"] + 0.06, burst(0.5, 200, 2600, 9, 0.02), 0.10)
    # 3 round the old man; his eyes; a blink
    m, w = M["moses"], M["west"]; bed(m, w, wind, 0.075, 0.3, 0.1); cloak(m + 0.1, w - 0.9, 0.085); whoosh(m + 0.4, 2.8, 110, 800, 0.5, 0.10, (-0.6, 0.6)); put(w - 0.95, heart(0.8), 0.30); put(w - 0.30, heart(1.0), 0.34); put(w - 0.10, burst(0.16, 60, 500, 22, 0.02), 0.14)
    # 4 west, north, south, east
    boom(w, 0.26, 3); [(turn(t, 0.44, 0.16, 0.24, q), boom(t + 0.03, 0.24, 3)) for t, q in zip(WHIPS, ((-0.7, 0.7), (0.7, -0.7), (0.7, -0.7)))]; bed(w, M["list"] - 0.3, wind, 0.075, 0.1, 0.1)
    # 5 up like a rocket; the page; a clock
    l, p_ = M["list"], M["map"]; whoosh(l - 0.62, 0.95, 160, 5400, 0.62, 0.60); put(l - 0.02, paper(0.55, 14, 800, 7000) * env(int(0.55 * SR), 0.02, 0.3)[:, None], 0.20); bed(l + 0.2, p_, lambda d: noise(d, 80, 380), 0.010, 0.2, 0.1)
    # 6 mountains push through the page
    put(p_ - 0.05, sound("deep-rumble", 0, 1.7, 0.4), 0.50); put(p_, paper(0.95, 17, 500, 6000) * env(int(0.95 * SR), 0.08, 0.4)[:, None], 0.34); [put(p_ + 0.06 + 0.085 * i + rng.uniform(0, 0.04), stone(rng.uniform(0.4, 0.9), rng.uniform(80, 170)), 0.16, rng.uniform(-0.6, 0.6)) for i in range(9)]; whoosh(p_ + 0.15, 1.2, 100, 3600, 0.72, 0.46)
    # 7 the flight along the names: every name goes by
    f, c = M["flight"], M["could"]; bed(f + 0.1, c - 0.6, wind, 0.110, 0.3, 0.3); put(f + 0.2, rotors(c - f - 0.7, [(0, 1.3), (1.2, 1.5), (4, 1.42), (7, 1.55), (c - f - 0.7, 1.3)], [(0, 0), (0.6, 0.30), (c - f - 1.6, 0.30), (c - f - 0.7, 0)]), 0.10)
    for i, t in enumerate(NAMES): whoosh(t + 0.22, 0.72, 160, 2900, 0.55, 0.30, (-0.8, 0.8) if i % 2 else (0.8, -0.8)); put(t, stone(0.8, 95), 0.13)
    bed(M["sea"] - 0.2, M["negev"], lambda d: sea(d, 0.4), 0.10, 0.4, 0.4); bed(M["jericho"], M["zoar"] + 0.5, lambda d: sea(d, 0.3), 0.07, 0.4, 0.4); turn(M["zoar"] - 0.28, 0.34, 0.18, 0.26, (0.7, -0.7))
    # 8 back over his shoulder; evening, night
    whoosh(M["zoar"] + 0.35, 1.45, 110, 3800, 0.55, 0.50, (-0.4, 0.4)); bed(c - 0.1, M["calc"], wind, 0.060, 0.4, 0.4); cloak(c + 0.1, M["calc"] + 0.4, 0.06); bed(M["calc"] - 0.5, M["curve"], crickets, 0.010, 0.4, 0.6)
    # 9 the light runs over the land
    a, y = M["calc"] + 0.10, M["yes"]; put(a, shimmer(y - 0.45 - a, 1500, 8200, 120), 0.075); whoosh(a, y - a, 90, 1700, 0.82, 0.34); put(a, lowpass(noise(y - a, 50, 240), 240) * np.linspace(0.2, 1, int((y - a) * SR))[:, None], 0.10); whoosh(y - 0.42, 0.85, 200, 4200, 0.55, 0.44, (0.4, -0.4)); put(SAID["D2"][1], shimmer(0.3, 2200, 7000, 16), 0.10)
    # 10 the sea? Dan? Darkness closes like a door
    whoosh(M["nosea"] - 0.20, 0.80, 160, 3900, 0.52, 0.46, (0.5, -0.5)); whoosh(M["nodan"] - 0.22, 0.80, 160, 4200, 0.50, 0.50, (-0.7, 0.7)); [(boom(t, g, 2), put(t, stone(1.3, 62), 0.42), put(t + 0.02, burst(0.9, 40, 260, 5, 0.01), 0.26)) for t, g in zip(HIDDEN, (0.36, 0.38, 0.46))]; bed(M["nosea"] + 0.6, M["nodan"] - 0.3, lambda d: sea(d, 0.25), 0.050, 0.3, 0.2)
    whoosh(M["tenth"] - 0.18, 1.05, 120, 3200, 0.55, 0.44); whoosh(M["light"] - 0.12, 1.15, 110, 3600, 0.66, 0.46); bed(M["light"] + 0.9, M["verse"], wind, 0.050, 0.4, 0.3); whoosh(M["light"] + 0.9, 2.2, 120, 1200, 0.4, 0.20, (0.5, -0.5)); bed(M["round"] + 1.0, M["verse"], crickets, 0.012, 0.5, 0.3)
    # 11 back to him
    v = M["verse"]; whoosh(v - 0.08, 1.60, 110, 4200, 0.45, 0.52, (0.3, -0.3)); bed(v + 1.2, M["showed"], wind, 0.045, 0.4, 0.3); cloak(v + 1.5, M["showed"] + 0.4, 0.05); put(SAID["E1"][10] + 0.22, burst(0.22, 1200, 7000, 16, 0.02), 0.13)
    # 12 the land rises: stone, water, wind; the world stands up
    s, w2, g = M["showed"], M["whole"], M["god"]; put(s - 0.1, sound("deep-rumble", 0, None, 0.6), 0.95); bed(s + 0.3, g - 0.1, lambda d: noise(d, 32, 170) * slowly(int(d * SR), 6, 0.4)[:, None], 0.34, 0.8, 0.6); bed(s + 0.9, g, lambda d: sea(d, 0.9), 0.17, 0.9, 0.5); whoosh(s + 0.2, 2.5, 80, 2600, 0.84, 0.66, (-0.4, 0.4)); [put(s + 0.35 + 2.0 * (i / 30) ** 0.9 + rng.uniform(0, 0.06), stone(rng.uniform(0.6, 1.5), rng.uniform(52, 130)), 0.22, rng.uniform(-0.8, 0.8)) for i in range(30)]; boom(w2 + 0.02, 0.50, 1); boom(w2 + 0.05, 0.30, 2); put(w2, shimmer(1.6, 1800, 9000, 80), 0.085); bed(s + 0.5, g, wind, 0.14, 0.6, 0.4); cloak(s + 0.6, g, 0.12)
    # 13 round to his face; his eye
    whoosh(g + 0.05, 1.45, 120, 2600, 0.55, 0.36, (0.6, -0.6)); e, c = M["eyes"], M["cross"]; bed(e, c - 0.1, wind, 0.030, 0.3, 0.2); [put(t, heart(0.9), 0.32) for t in (e + 0.05, e + 0.95, e + 1.75)]; put(e + 0.56, burst(0.14, 70, 600, 24, 0.02), 0.09)
    # 14 down once more, and the drone stands
    whoosh(c - 0.18, HALT - c + 0.24, 120, 5200, 0.86, 0.80, (-0.3, 0.3)); bed(c + 0.1, HALT - 0.02, wind, 0.18, 0.2, 0.03); put(c, rotors(HALT - c + 0.10, [(0, 1.5), (0.8, 2.0), (HALT - c - 0.08, 1.9), (HALT - c + 0.10, 0.9)], [(0, 0.1), (0.4, 0.5), (HALT - c, 0.6), (HALT - c + 0.10, 0.0)]), 0.13); put(HALT - 0.02, burst(0.7, 90, 1500, 7, 0.01), 0.26)
    bed(HALT, M["once"], brook, 0.150, 0.04, 0.5); bed(HALT + 0.3, M["river"], lambda d: birds(d, 7), 0.022, 0.3, 0.3); bed(M["dies"] + 0.8, M["once"], crickets, 0.012, 0.8, 0.4); put(HALT + 0.12, rotors(1.6, [(0, 0.92), (1.6, 0.95)], [(0, 0.0), (0.15, 0.30), (1.0, 0.16), (1.6, 0.0)]), 0.07)
    # 15 the staff; days and nights
    o, z = M["once"], M["later"]; whoosh(o - 0.06, 0.95, 130, 3400, 0.60, 0.44, (0.4, -0.2)); bed(o + 0.5, z - 0.3, wind, 0.055, 0.3, 0.2)
    for j in range(3): t = o + 0.62 + 2.0 * (j / 3) ** 0.85; whoosh(t, 0.72 - 0.10 * j, 240, 3200, 0.5, 0.15 + 0.03 * j, (0.8, -0.8))
    j, t = 0, o + 0.55
    while t < z - 0.35: put(t, knock(2300 if j % 2 else 1900, 0.04), 0.050); t += 0.17 - 0.09 * (t - o) / (z - o); j += 1
    # 16 over the river, by night; north
    whoosh(z - 0.34, WATER - z + 0.75, 120, 3800, 0.72, 0.62, (-0.2, 0.2)); put(z - 0.1, rotors(M["wake"] - z, [(0, 1.3), (WATER - z, 1.55), (M["wake"] - z, 1.8)], [(0, 0), (0.4, 0.4), (M["wake"] - z - 0.3, 0.35), (M["wake"] - z, 0)]), 0.10); put(WATER - 0.02, splash(0.8), 0.20); put(WATER, shimmer(0.5, 1600, 6000, 24), 0.085); bed(WATER - 0.35, WATER + 0.2, brook, 0.10, 0.1, 0.2); whoosh(WATER + 0.30, 1.05, 130, 3400, 0.6, 0.44, (0.6, -0.6))
    # 17 a quiet night on a mountain; the light
    k = M["wake"]; bed(k, LIGHT - 0.02, crickets, 0.030, 0.06, 0.02); whoosh(LIGHT - 0.40, 0.42, 200, 5200, 0.94, 0.40); boom(LIGHT, 0.36, 1); put(LIGHT, shimmer(1.3, 1500, 9500, 130), 0.15); put(LIGHT, burst(1.6, 500, 7800, 2.6, 0.01), 0.20); bed(LIGHT + 0.1, M["where"], lambda d: noise(d, 260, 520) * slowly(int(d * SR), 2, 0.5)[:, None], 0.030, 0.2, 0.6); put(LIGHT + 0.35, burst(0.5, 300, 2600, 8, 0.05), 0.06, -0.4)
    # 18 away, up; morning; birds
    h = M["where"]; whoosh(h - 0.35, 1.7, 110, 2400, 0.40, 0.34, (-0.3, 0.3)); bed(h + 0.4, M["right"], wind, 0.055, 0.6, 0.4); bed(M["tabor"] - 0.1, M["right"], lambda d: birds(d, 13), 0.030, 0.4, 0.4); put(M["tabor"], stone(0.9, 80), 0.16); put(M["tabor"], shimmer(0.4, 1800, 6000, 18), 0.07)
    # 19 from one mountain to the other; at last
    r = M["right"]; whoosh(r - 0.12, 1.75, 110, 3600, 0.50, 0.46, (0.4, -0.4)); bed(r + 1.4, M["informative"], wind, 0.055, 0.4, 0.4); put(M["atlast"] - 0.02, shimmer(0.9, 1800, 9000, 60), 0.10)
    # 20 over the morning sea
    i0, n0 = M["informative"], M["next"]; whoosh(i0 - 0.1, 1.5, 120, 2600, 0.45, 0.36, (-0.4, 0.4)); bed(i0 + 0.9, n0 - 0.2, lambda d: sea(d, 0.35), 0.085, 0.5, 0.3); put(i0 + 0.4, rotors(n0 - i0 - 0.6, [(0, 1.1), (n0 - i0 - 0.6, 1.15)], [(0, 0), (0.6, 0.30), (n0 - i0 - 1.2, 0.28), (n0 - i0 - 0.6, 0)]), 0.065); bed(i0 + 0.8, n0 - 0.3, wind, 0.035, 0.4, 0.3)
    # 21 the page once more; look closer: into it, and round again
    q = M["closer"]; whoosh(n0 - 0.36, 0.95, 160, 5000, 0.60, 0.50); put(n0 + 0.06, paper(0.55, 14, 800, 7000) * env(int(0.55 * SR), 0.02, 0.3)[:, None], 0.19); bed(n0 + 0.3, q, lambda d: noise(d, 80, 380), 0.010, 0.2, 0.1); whoosh(q - 0.05, DUR - q + 0.10, 110, 4600, 0.80, 0.66, (0.2, -0.2)); put(q + 0.12, paper(0.6, 17, 500, 6000) * env(int(0.6 * SR), 0.05, 0.3)[:, None], 0.24); bed(q + 0.7, DUR, wind, 0.100, 0.3, 0.0)
    return circle(out)


# ---------------------------------------------------------------- the mix
def follow(x, seconds):
    n = int(seconds * SR); return np.sqrt(uniform_filter1d(x**2, n).clip(1e-12))


def make_room(voice, bed, clear=11.0):
    """The music bows to the narrator, slowly: it begins to go down a little before he speaks, stays down through his short breaths and
    comes back over more than a second, so that nobody hears it move. Only the part of the sound where words live is touched."""
    if not np.abs(voice).max(): return bed
    low = sosfiltfilt(butter(2, 220, "low", fs=SR, output="sos"), bed, axis=0); high = sosfiltfilt(butter(2, 5600, "high", fs=SR, output="sos"), bed, axis=0); mid = bed - low - high
    words = sosfiltfilt(butter(2, [350, 4500], "band", fs=SR, output="sos"), voice); word = maximum_filter1d(follow(words, 0.10), int(0.24 * SR)); speech = follow(words, 0.5); speech = maximum_filter1d(speech, int(1.1 * SR)); talk = np.clip((speech - 0.010) / 0.035, 0, 1)
    need = np.clip(speech / (follow(mid.mean(1), 0.45) * 10 ** (clear / 20)), 0.22, 1); gain = 1 - talk * (1 - need); gain = minimum_filter1d(gain, int(0.30 * SR)); gain = np.exp(sosfiltfilt(butter(1, 0.75, "low", fs=SR, output="sos"), np.log(np.r_[gain[::-1][: 4 * SR][::-1], gain, gain[: 4 * SR]])))[4 * SR : -4 * SR].clip(0.2, 1)
    quick = np.clip(word / (follow(mid.mean(1), 0.06) * 10 ** ((clear - 0.5) / 20)) / gain, 0.22, 1); quick = sosfiltfilt(butter(1, 7, "low", fs=SR, output="sos"), 1 - np.clip((word - 0.010) / 0.03, 0, 1) * (1 - quick)).clip(0.22, 1)          # no single blow may cover a word
    return low * (1 - 0.18 * talk)[:, None] + mid * (gain * quick)[:, None] + high * np.sqrt(gain)[:, None]


def limit(x, top):
    """Holds back only the short peaks, a few thousandths of a second ahead."""
    n = int(0.006 * SR); g = np.minimum(1, top / maximum_filter1d(np.abs(x).max(1), 2 * n + 1).clip(1e-9)); w = np.hanning(2 * n + 1); g = fftconvolve(minimum_filter1d(g, n), w / w.sum(), "same"); slow = np.exp(-1 / (0.09 * SR)); y = np.empty_like(g); v = 1.0
    for i in range(0, len(g), 48): v = min(1 - (1 - v) * slow**48, g[i : i + 48].min()); y[i : i + 48] = v
    return x * np.minimum(g, uniform_filter1d(y, 480))[:, None]


def loudness(x):
    p = ROOT / "out" / "measure.wav"; p.parent.mkdir(exist_ok=True); sf.write(p, x, SR, subtype="FLOAT"); t = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr; p.unlink(); return float(t.split("I:")[-1].split("LUFS")[0])


def main():
    f = ROOT / "public" / "audio" / "voice.wav"; voice = sf.read(f)[0][:N] if f.exists() else np.zeros(N); voice = np.pad(voice, (0, N - len(voice)))
    with ProcessPoolExecutor(2) as pool: a, b = pool.submit(effects), pool.submit(music); fx, score = a.result(), b.result()
    score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.15
    # quiet scenes come nearer, loud ones step back a little: a slow hand on the fader, never a jump
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); quiet = 1 - window(HALT - 0.05, M["once"], 0.05, 0.6)[:N]; score = score * (((0.080 / level) ** 0.42).clip(0.45, 2.4) * quiet + 1.1 * (1 - quiet))[:, None] * 1.45; level = around(fx, 3.0); fx = fx * ((0.055 / level) ** 0.25).clip(0.6, 1.7)[:, None] * 1.10
    both = make_room(voice, score + fx); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
    raw, gain = np.tanh(sum(parts.values()) * 0.92), 1.0
    for _ in range(4): mix = limit(raw * gain, 0.745); gain *= 10 ** ((-15.1 - loudness(mix)) / 20)          # as loud as the other films, the peaks held
    assert np.abs(mix).max() < 0.78, np.abs(mix).max(); (ROOT / "public" / "audio").mkdir(exist_ok=True); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        (ROOT / "out").mkdir(exist_ok=True); sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()); names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):12s}{a:5.1f}  music {db(score[s]):6.1f}  effects {db(fx[s]):6.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
