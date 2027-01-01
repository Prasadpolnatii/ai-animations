"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

42 bars of four beats, in D minor. Everything is made of four notes that climb: A D E F. They are the throw at the beginning, the four drops of ink, the four
torches of Rome, and the four scrolls that roll over the newspaper. When the empires fall they come the other way round: F E D A. At "the word of our God stands
forever", when the four Hebrew words get up from the leather, they climb once more, and the last one is F sharp: the only place where the piece is in major with
the whole orchestra. "Again." stops everything; four notes lead into the first bar. The narrator is never covered: the music bows slowly, it does not jump.
"""
import json
import pathlib
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, djembe, env, frame_drum, highpass, lowpass, place, reverb, rng
from orchestra import GM, Kit, Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

GM.update(piano=0, viola=41, woodblock=115)
ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR, BEAT, SAID = SCORE["marks"], SCORE["duration"], SCORE["beat"], SCORE["said"]
TAIL, BARS = 6, SCORE["bars"]
assert BARS == 42 and abs(DUR / BEAT - 4 * BARS) < 2e-2
N = round(DUR * SR)
ease = lambda x: x * x * (3 - 2 * x)

# ---- moments that the pictures set (lens/scroll.h, lens/direct.h, lens/press.h, lens/reading.h)
DROPS = [M["dots"] + d for d in (0.16, 0.40, 0.64, 0.88)]      # the pen sets four dots
TORCH = [M["rome"] + 0.02 + 0.30 * k for k in range(4)]
HIT = M["now"]                                                 # the stone strikes the jar
FALL = HIT + 1.95                                              # time runs again: the pieces come down
STEPS = [55.58 - 55.41 + M["runs"] + d for d in (0, 0.25, 0.49, 0.72, 0.95, 1.17)]
PUSH, CATCH = M["worthless"] + 0.55, M["shoemaker"] + 0.60     # the roll leaves one hand and lies in the other
CLACK = [M["misc"] + d for d in (-.189, -.174, -.160, -.146, -.132, -.118, -.103, -.088, -.073, -.057, -.041, -.025, -.008, .009, .027, .045, .064, .084, .104, .124, .146, .168, .191, .216, .241, .268, .296, .327, .359, .394, .432, .474, .522, .578, .647, .742, 1.055)]        # the drum of the press has turned a little further
ROLLS = [M["four"] - 0.46 + 0.29 * i for i in range(4)]        # four scrolls roll in, 0.82 s each
LAMPS = [M["older"] + d for d in (.64, .87, 1.06, 1.24, 1.40, 1.54, 1.68, 1.82, 1.96, 2.11)]
LEAVE = [M["same"] - 1.62 + 0.052 * i for i in range(19)]      # the letters leave the book; 1.42 s later they lie on the scroll
RISE = [M["word"] - 0.10 + 0.072 * j for j in range(20)]       # the letters stand up; the four words begin at 0, 4, 11, 15
WORDS = [RISE[j] + 0.16 for j in (0, 4, 11, 15)]
NIGHTS = [(94.84, 95.19), (96.21, 96.77)]
TAKE, SEEN, BACK, FREE = M["came"] + 0.46, M["stone"] - 0.04, M["again"] - 0.40, M["again"]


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
KEY = {"C": 0, "C#": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "Bb": 10, "B": 11}
B2 = 2 * BEAT
# the harmony changes when the picture changes: (second, chord); "m": minor
HARMONY = [(0, "Dm"), (M["lands"], "Bb"), (M["oldest"], "F"), (M["oldest"] + B2, "C"), (M["nobody"], "Gm"), (M["nobody"] + B2, "A"), (M["stop"], "Dm"), (M["jars"], "Gm"), (M["empty"], "Dm"), (M["this1"], "Bb"), (M["inside"], "F"), (M["copy"], "Dm"), (M["pen"], "F"), (M["pen"] + B2, "C"), (M["missing"], "Gm"), (M["gap"], "A"),
           (M["squeeze"], "Dm"), (M["squeeze"] + B2, "C"), (M["name"], "Bb"), (M["dots"], "Dm"), (M["awe"], "Bb"), (M["awe"] + B2, "A"), (M["rome"], "Dm"), (M["closes"], "Bb"), (M["dark"], "Dm"), (M["turns"], "Bb"), (M["turns"] + B2, "F"), (M["falls"], "Dm"), (M["caliphs"], "C"), (M["crusaders"], "Bb"), (M["sultans"], "A"), (M["rule"], "Dm"), (M["rule"] + B2, "Bb"),
           (M["gone"], "Gm"), (M["stays"], "Dm"), (M["until"], "A"), (HIT, "Dm"), (FALL, "Bb"), (M["scared"], "Dm"), (M["runs"], "Gm"), (M["treasure"], "Dm"), (M["treasure"] + B2, "F"), (M["leather"], "Gm"), (M["leather"] + B2, "A"), (M["worthless"], "Dm"), (M["worthless"] + B2, "Gm"), (M["shoemaker"], "A"), (M["seven"], "Bb"), (M["paper"], "F"), (M["misc"], "C"), (M["misc"] + B2, "F"),
           (M["four"], "Dm"), (M["dollars"], "Bb"), (M["dollars"] + B2, "A"), (M["older"], "Dm"), (M["older"] + B2, "Bb"), (M["older"] + 2 * B2, "F"), (M["older"] + 2 * B2 + 0.95, "A"), (M["same"], "D"), (M["same"] + B2, "G"), (M["line"], "Bm"), (M["line"] + B2, "G"), (M["beside"], "D"), (M["beside"] + B2, "A"), (M["grass"], "Bm"), (M["flower"], "G"), (M["flower"] + 1.05, "A"),
           (M["word"], "D"), (M["word"] + 0.95, "G"), (M["forever"], "D"), (M["informative"], "G"), (M["informative"] + B2, "D"), (M["empires"], "Dm"), (M["empires"] + B2, "Bb"), (M["empires"] + 2 * B2, "C"), (M["came"], "Dm"), (M["stone"], "Bb"), (BACK - 0.10, "A")]
assert all(a < b for (a, _), (b, _) in zip(HARMONY, HARMONY[1:])), [(a, b) for a, b in zip(HARMONY, HARMONY[1:]) if a[0] >= b[0]]
D_MINOR, D_HARM, D_MAJOR = (2, 4, 5, 7, 9, 10, 0), (2, 4, 5, 7, 9, 10, 1), (2, 4, 6, 7, 9, 11, 1)


def harmony(t):
    """Which harmony is on at second t: its root, minor or not, and when it ends."""
    k = max(i for i, (a, _) in enumerate(HARMONY) if a <= t % DUR + 1e-3); name = HARMONY[k][1]; return KEY[name.rstrip("m")], name.endswith("m"), HARMONY[k + 1][0] if k + 1 < len(HARMONY) else DUR


def tones(t, low=48):
    """Root, third, fifth at second t, as piano keys from `low` upward."""
    r, minor, _ = harmony(t); k = low + (r - low) % 12; return k, k + (3 if minor else 4), k + 7


def music():
    names = "cello viola violins pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp piano ney reed sorna oud santur timpani taiko bells celesta glock woodblock flute trumpet melodic_tom".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), slow2=Part("slow_strings"), piano2=Part("piano"), horns2=Part("horns"), oohs2=Part("oohs"), brush=Kit())
    inside = lambda t, *spans: any(a <= t < b for a, b in spans)

    def tune(part, text, at, v=84, up=0, legato=0.98):
        """A melody from second `at`; "|" between its bars."""
        out, t = [], at
        for w in text.replace("|", " ").split():
            n, b = w.split(":"); out.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t)); t += float(b) * BEAT
        part.line(out + [(None, t)], v, legato)

    def all_of(at, length, v=100, who=(("trombones", 43, 1.0), ("horns", 50, .95), ("choir", 57, .85), ("strings", 62, .95))):
        for n, low, g in who: [p[n].note(k, at, length, v * g) for k in tones(at + 0.02, low)]

    def drum(t, v, k="E2"): p["taiko"].note(k, t, 0.6, min(127, v)); p["taiko"].note("B1", t, 0.6, min(127, v * 0.85))
    def run(a, b, lo, hi, who=("violins", "harp"), v0=56, v1=104, scale=D_MINOR):
        """A scale that rushes from lo to hi and arrives at b."""
        keys = [k for k in range(lo, hi + 1) if k % 12 in scale] if lo < hi else [k for k in range(lo, hi - 1, -1) if k % 12 in scale]
        for j, k in enumerate(keys): t = a + (b - a) * j / len(keys); [p[n].note(k, t, (b - a) / len(keys) * 1.3, v0 + (v1 - v0) * j / len(keys)) for n in who]
    def roll(a, b, v0, v1, key="B1"): n = max(2, int((b - a) / 0.052)); [p["timpani"].note(key, a + (b - a) * j / n, 0.08, v0 + (v1 - v0) * j / n) for j in range(n)]
    def held(part, keys, a, b, v): [p[part].note(k, a, b - a, v) for k in keys]
    def four(times, last, who, keys=(57, 62, 64, 65)):
        """The four notes, each when something happens."""
        for i, (t, k) in enumerate(zip(times, keys)):
            end = times[i + 1] if i < 3 else last
            for part, up, v in who: p[part].note(k + up, t, max(0.12, end - t), v * (0.90 + 0.05 * i))

    # 1 the engine: sixteenths of the low strings; how loud they are, scene by scene
    e_ = M["empires"]; loud = curve((0, 104), (M["threw"], 70), (M["lands"], 86), (M["oldest"], 48), (M["nobody"], 56), (M["stop"] - 0.06, 112), (M["stop"], 0), (M["rome"] - 0.1, 0), (M["rome"] + 0.1, 84), (M["closes"] - 0.05, 112), (M["dark"] - 0.2, 90), (M["dark"], 0), (M["turns"] - 0.1, 0), (M["turns"] + 0.5, 60), (M["falls"] - 0.05, 96), (M["falls"], 104), (M["sultans"], 114), (M["rule"], 110), (M["gone"] - 0.05, 120), (M["gone"] + 1.0, 60), (M["stays"], 0), (M["until"], 0), (M["until"] + 0.1, 70), (HIT - 0.24, 124), (HIT - 0.2, 0),
                 (M["runs"] - 0.1, 0), (M["runs"], 92), (M["treasure"] - 0.05, 78), (M["treasure"], 0), (M["seven"] - 0.1, 0), (M["seven"] + 0.4, 74), (M["misc"] - 0.05, 96), (M["misc"], 108), (M["misc"] + 0.95, 40), (M["misc"] + 1.1, 0), (ROLLS[0], 0), (ROLLS[0] + 0.1, 70), (M["dollars"] - 0.05, 104), (M["dollars"], 90), (M["older"] - 0.4, 50), (M["older"], 0), (e_ + 0.3, 0), (e_ + 0.9, 46), (M["came"], 58), (SEEN, 74), (BACK, 96), (FREE - 0.04, 118), (FREE, 0), (DUR - 0.55, 0), (DUR - 0.5, 50), (DUR, 110), (DUR + 5, 0))
    for h in range(16 * BARS):
        t = h * BEAT / 4; i = h % 16; v = loud[int(t * SR)]
        if v < 14: continue
        r, th, f = tones(t + 0.03, 38); R, TH, F_ = tones(t + 0.03, 57); v *= (1.12 if i % 8 == 0 else 1.0 if i % 4 == 0 else 0.76) * rng.uniform(0.95, 1.05); e = rng.uniform(0, 0.005)
        low = (r, r + 12, r, r + 12, th + 12, r + 12, f, r + 12, r, r + 12, f, r + 12, th + 12, f, r + 12, f)[i]; high = (R, F_, R + 12, F_, TH + 12, F_, R + 12, F_, R, F_, R + 12, F_, TH + 12, R + 12, F_, TH)[i]
        p["cello"].note(low, t + e, BEAT * 0.22, v)
        if v > 60: p["viola"].note(high, t + e, BEAT * 0.21, v * 0.74)
        if v > 92 and i % 2 == 0: p["violins"].note(high + 12, t + e, BEAT * 0.30, v * 0.50)
    # 2 long strings under everything: one harmony grows out of the other
    s_ = lambda k, d=0.0: M[k] + d
    sw = ((0, 110), (s_("threw"), 84), (s_("lands"), 96), (s_("oldest"), 78), (s_("nobody"), 60), (s_("stop", -.08), 118), (s_("stop"), 8), (s_("first"), 30), (s_("jars"), 44), (s_("this1"), 56), (s_("inside"), 76), (s_("copy"), 66), (s_("pen"), 74), (s_("missing"), 50), (s_("gap"), 26), (s_("squeeze"), 50), (s_("name"), 62), (s_("dots"), 40), (s_("awe"), 62), (s_("rome", -.1), 44), (s_("rome"), 100), (s_("closes"), 112), (s_("dark"), 44), (s_("dark", 1.0), 14), (s_("turns"), 84), (s_("falls"), 112), (s_("rule"), 122), (s_("gone"), 114), (s_("stays"), 40), (s_("until"), 44), (HIT - 0.22, 122), (HIT - 0.16, 4), (HIT, 124), (HIT + 1.2, 70), (FALL, 84), (s_("scared"), 38),
          (s_("runs"), 66), (s_("treasure"), 34), (s_("leather"), 44), (s_("worthless"), 40), (s_("shoemaker"), 50), (s_("seven"), 88), (s_("paper"), 100), (s_("misc"), 70), (s_("four"), 74), (s_("dollars"), 112), (s_("older"), 66), (s_("older", 2.2), 84), (s_("same", -1.6), 70), (s_("same"), 108), (s_("line"), 64), (s_("beside"), 60), (s_("grass"), 56), (s_("flower"), 60), (s_("word", -.4), 40), (s_("word"), 96), (s_("forever"), 124), (s_("informative"), 74), (s_("informative", 2.4), 60), (s_("empires"), 74), (s_("came"), 62), (s_("stone"), 78), (FREE - 0.05, 116), (FREE, 6), (DUR - 0.6, 20), (DUR, 104))
    for n in ("slow_strings", "slow2", "bass", "strings"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[n].swell(a, b, x, y)
    full = ((0, M["stop"]), (M["rome"], M["dark"]), (M["turns"], M["stays"]), (HIT, M["scared"]), (M["seven"], M["misc"]), (M["dollars"], M["older"]), (M["same"], M["line"]), (M["word"], M["informative"]))
    silent = ((M["stop"], M["stop"] + 0.9), (HIT - 0.16, HIT), (FREE + 0.02, DUR - 0.55))
    for i, (a, _) in enumerate(HARMONY):
        e = HARMONY[i + 1][0] if i + 1 < len(HARMONY) else DUR
        for s0, s1 in silent:
            if s0 <= a < s1: a = s1
            elif a < s0 < e: e = s0
        if e - a < 0.12: continue
        d = e - a + 0.05; r, th, f = tones(a + 0.03, 50); [p["slow_strings"].note(k, a, d, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, d, 66) for k in (th + 12, f + 12)]; p["bass"].note(tones(a + 0.03, 26)[0], a, d, 86)
        if inside(a + 0.05, *full): [p["strings"].note(k, a, d, 72) for k in (r + 12, th + 12, f + 12, r + 24)]

    # 3 the throw: four notes that climb
    L, O, Q, Z = (M[k] for k in ("lands", "oldest", "nobody", "stop")); all_of(0.0, 1.3, 116); p["tuba"].note(26, 0.0, 1.5, 116); drum(0.0, 124); held("bells", (50, 62, 69), 0.0, 2.6, 84); [p["harp"].note(k, 0.016 * j, 1.2, 98 - j) for j, k in enumerate(n for n in range(38, 99) if n % 12 in (2, 5, 9))]
    t = "A3:1 D4:1 E4:1 F4:2.05"; tune(p["horns"], t, 0.0, 110); tune(p["horns2"], t, 0.0, 100); tune(p["violins"], t, 0.0, 84, 1); tune(p["trombones"], "A2:1 D3:1 E3:1 F3:2.05", 0.0, 84); tune(p["trumpet"], t, 0.0, 52); held("choir", (57, 62, 65, 69), 0.0, L, 88); p["choir"].swell(0, 0.7, 118, 84).swell(0.7, L, 84, 108).swell(L, O, 110, 84).swell(O, Z - 0.05, 76, 118)
    all_of(L, 0.9, 100); drum(L, 110); p["tuba"].note(34, L, 1.1, 104); held("choir", (58, 62, 65, 70), L, O, 84); t = "D4:1 F4:1 G4:.5 A4:.8"; tune(p["horns"], t, L, 98); tune(p["violins"], t, L, 82, 1); tune(p["cello2"], t, L, 84, -1)
    # the rock turns to glass
    held("oohs", (57, 60, 65, 69), O, O + B2, 78); held("oohs", (55, 60, 64, 67), O + B2, Q, 78); [(p["celesta"].note(k, O + 0.10 + 0.085 * j, 0.7, 72 - 0.7 * j), p["harp"].note(k - 12, O + 0.10 + 0.085 * j, 0.8, 66 - 0.7 * j)) for j, k in enumerate((77, 81, 84, 89, 93, 89, 84, 81, 77, 81, 84, 89, 76, 79, 84, 88, 91, 88, 84, 79, 76, 79, 84, 88))]; tune(p["flute"], "C5:1 F5:1 | G5:1 E5:1.4", O + 0.05, 62); tune(p["horns"], "A3:1 C4:1 | E4:1 C4:1.4", O + 0.05, 58)
    held("oohs", (55, 58, 62, 67), Q, Q + B2, 62); held("tremolo", (57, 61, 64, 69), Q + B2, Z - 0.05, 86); held("tremolo", (58, 62, 67), Q, Q + B2, 60); p["tremolo"].swell(Q, Z - 0.05, 24, 124); tune(p["cello2"], "Bb3:1 A3:.5 G3:.5 | A3:1.4", Q, 88); run(Z - 0.60, Z - 0.03, 57, 97, ("violins", "harp", "viola"), 50, 118, D_HARM); roll(Z - 0.9, Z - 0.03, 20, 118)
    # 4 stop: nothing but one very high note. Then the dark
    p["violins"].note(93, Z + 0.10, M["first"] - Z + 0.6, 30); held("piano2", (26, 38), Z + 0.02, 2.2 + Z, 100); F, J, E, T1, I = (M[k] for k in ("first", "jars", "empty", "this1", "inside")); held("oohs", (50, 57), F, J, 56); tune(p["ney"], "D5:1.1 E5:.3 F5:.5 E5:.4 D5:.9", F + 0.12, 62); held("oohs", (55, 58, 62), J, E, 50); held("oohs", (50, 57, 65), E, T1, 50); [p["pizz"].note(k, J + 0.12 + 0.5 * BEAT * j, 0.3, 62 - 2 * j) for j, k in enumerate((43, 50, 55, 58, 50, 57, 62, 65, 62, 57))]; tune(p["reed"], "A4:.6 G4:.4 F4:.6 D4:1.3", E + 0.15, 50)
    held("choir", (58, 62, 65), T1, I, 66); p["choir"].swell(Z, T1, 60, 30).swell(T1, I, 30, 92).swell(I, M["copy"], 92, 60); [p["harp"].note(k, T1 + 0.05 + 0.04 * j, 1.0, 58 + j) for j, k in enumerate((46, 53, 58, 62, 65, 70, 74, 77, 82, 86))]; tune(p["horns"], "D4:.7 F4:.7", T1 + 0.02, 62); run(I - 0.35, I + 0.02, 58, 88, ("harp", "violins"), 44, 78)
    # 5 inside the scroll; a man writes
    C, P, MI, G, SQ, NA, DO, AW, R = (M[k] for k in ("copy", "pen", "missing", "gap", "squeeze", "name", "dots", "awe", "rome")); held("choir", (57, 60, 65), I, C, 72); held("oohs", (53, 57, 60, 65), I, C, 66); tune(p["flute"], "C5:.5 A4:.5 F4:.9", I + 0.10, 54); held("oohs", (50, 57, 62, 65), C, P, 60)
    n, t = 0, C
    while t < MI - 0.08: r, th, f = tones(t + 0.02, 50); k = (r, f, r + 12, th + 12, f + 12, th + 12, r + 12, f)[n % 8]; p["harp"].note(k, t, 0.9, 64 if n % 4 == 0 else 50); (p["oud"].note(k - 12, t, 0.8, 58) if n % 4 == 0 else None); n += 1; t = C + n * BEAT / 2
    tune(p["cello2"], "A3:.75 D4:1.9", C + 0.02, 92); tune(p["cello2"], "E4:.5 F4:1.5 | E4:1 C4:1.05", P, 92); tune(p["ney"], "C5:.5 A4:1.4", P + 1.2 * BEAT, 44)
    held("oohs", (55, 58, 62), MI, G, 48); tune(p["cello2"], "D4:1.4", MI, 74); p["piano2"].note(45, G + 0.02, 1.0, 58); p["celesta"].note(85, G + 0.35, 0.8, 34)        # the place without a line: the music has a hole too
    small = (81, 86, 88, 89, 88, 86, 88, 89, 84, 88, 89, 91, 89, 88, 86, 84); [(p["pizz"].note(k - 12, SQ + 0.05 + BEAT / 4 * j, 0.2, 58), p["glock"].note(k, SQ + 0.05 + BEAT / 4 * j, 0.25, 34), p["celesta"].note(k, SQ + 0.05 + BEAT / 4 * j, 0.3, 48)) for j, k in enumerate(small) if SQ + 0.05 + BEAT / 4 * j < NA - 0.1]        # the second hand writes the same notes, only smaller
    held("oohs", (58, 62, 65), NA, DO, 64); held("oohs2", (46, 53), NA, DO, 60); tune(p["horns"], "D4:1.2 F4:1.5", NA + 0.05, 50); tune(p["cello2"], "Bb3:1.2 D4:1.5", NA + 0.05, 78); four(DROPS, R - 0.1, (("bells", 12, 66), ("harp", 12, 74), ("celesta", 12, 70), ("santur", 0, 34)), (57, 62, 64, 65)); held("oohs", (50, 57, 62), DO, AW, 44)
    held("oohs", (58, 62, 65, 70), AW, AW + B2, 60); held("oohs", (57, 61, 64, 69), AW + B2, R - 0.05, 60); held("choir", (58, 62, 65), AW, AW + B2, 50); held("choir", (57, 61, 64), AW + B2, R - 0.05, 54); p["choir"].swell(AW, R - 0.05, 30, 70); p["cello2"].note(46, AW, B2, 60); p["cello2"].note(45, AW + B2, R - AW - B2, 64); roll(R - 0.8, R, 8, 70, "D2")
    # 6 the drops are torches: the same four notes, in bronze
    CL, DA, TU, FA = (M[k] for k in ("closes", "dark", "turns", "falls")); four(TORCH, TORCH[3] + 1.1, (("trombones", -12, 116), ("horns", 0, 110), ("horns2", -12, 104), ("trumpet", 0, 54))); [drum(x, 112 + 4 * i) for i, x in enumerate(TORCH)]; p["tuba"].note(26, R, 1.1, 112); held("choir", (50, 57, 62, 65), TORCH[3], CL, 92); p["choir"].swell(R, CL, 90, 116).swell(CL, DA, 112, 50)
    t = "D3:.5 D3:.25 D3:.25 F3:.5 E3:.5 D3:.5 D3:.25 D3:.25 Bb2:.65"; tune(p["trombones"], t, CL, 98); tune(p["horns"], t, CL, 92, 1); held("choir", (50, 58, 62, 65), CL, DA, 84); held("piano2", (26, 38), DA + 0.02, DA + 2.2, 96)
    # 7 above it the world turns: four empires, the four notes the other way round
    PL = TU - 0.95; held("oohs", (50, 57, 62), PL, TU, 60); held("choir", (57, 62, 65), PL, TU, 66); p["choir"].swell(PL - 0.2, PL, 50, 14).swell(PL, TU + 0.2, 14, 104).swell(TU + 0.2, FA, 100, 118); held("choir", (58, 62, 65, 70), TU, TU + B2, 88); held("choir", (57, 60, 65, 69), TU + B2, FA - 0.02, 92); held("tremolo", (62, 65, 69, 74), PL, TU, 72); p["tremolo"].swell(PL, TU, 10, 100); drum(TU, 104); all_of(TU, 1.1, 92); t = "D4:1 F4:1 | A4:1 C5:1.3"; tune(p["horns"], t, TU, 100); tune(p["violins"], t, TU, 86, 1); tune(p["cello2"], t, TU, 84, -1)
    [p["celesta"].note((74, 77, 82, 86, 82, 77)[j % 6] if j < 8 else (72, 77, 81, 84, 81, 77)[j % 6], TU + BEAT / 4 * j, 0.3, 52) for j in range(int((FA - TU) / (BEAT / 4)))]
    falls = [(FA, 65), (M["caliphs"], 64), (M["crusaders"], 62), (M["sultans"], 57)]; ends = [M["caliphs"], M["crusaders"], M["sultans"], M["rule"]]; high = [(62, 65, 69), (60, 64, 67), (58, 62, 65), (57, 61, 64)]
    for i, ((t, k), e, h) in enumerate(zip(falls, ends, high)): all_of(t, min(0.9, e - t - 0.05), (116, 102, 102, 98)[i]); p["tuba"].note(tones(t + 0.02, 26)[0], t, 0.8, 114); drum(t, (122, 104, 104, 98)[i]); [p[w].note(k + up, t, e - t - 0.04, v * (1, .88, .88, .82)[i]) for w, up, v in (("horns", 0, 114), ("horns2", 0, 106), ("trombones", -12, 104), ("trumpet", 12, 64), ("violins", 12, 92))]; held("choir", (*h, k), t, e, 104); (run(t - 0.30, t - 0.02, k + 31, k + 12, ("violins", "harp"), 60, 92, D_HARM) if i else None)
    RU, GO, ST, UN = (M[k] for k in ("rule", "gone", "stays", "until")); p["choir"].swell(FA, M["sultans"], 112, 120).swell(M["sultans"], GO, 120, 110).swell(GO, ST, 116, 24); all_of(RU, 1.0, 118); drum(RU, 124); p["tuba"].note(26, RU, 1.1, 118); t = "A3:.5 D4:.5 E4:.5 F4:.5 | A4:.75 G4:.25 F4:.3"
    for w, v, up in (("horns", 112, 0), ("horns2", 104, 0), ("violins", 92, 1), ("trombones", 96, -1), ("trumpet", 66, 0)): tune(p[w], t, RU, v, up)
    held("choir", (57, 62, 65, 69), RU, RU + B2, 100); held("choir", (58, 62, 65, 70), RU + B2, GO, 100); all_of(GO, 0.6, 118); drum(GO, 122); run(GO + 0.05, GO + 1.05, 98, 38, ("violins", "viola", "harp"), 104, 44); held("trombones", (43, 50, 55), GO + 0.1, ST - 0.2, 70); held("choir", (55, 58, 62), GO, ST, 88); tune(p["horns"], "F4:.5 E4:.5 D4:.5 A3:.6", GO, 98); [drum(GO + 0.12 + 0.95 * (j / 11) ** 1.3, 104 - 7 * j) for j in range(1, 11)]
    held("piano2", (26, 38, 45), ST + 0.02, ST + 2.0, 84); held("oohs", (50, 57), ST, UN, 50); tune(p["cello2"], "A3:1 D4:2.2", ST + 0.10, 66)
    held("tremolo", (57, 61, 64, 69), UN, HIT - 0.18, 104); held("tremolo", (73, 76), UN + 0.3, HIT - 0.18, 84); p["tremolo"].swell(UN, HIT - 0.18, 18, 127); roll(UN, HIT - 0.18, 20, 127); run(UN + 0.12, HIT - 0.17, 45, 100, ("violins", "harp", "viola"), 40, 124, D_HARM); held("trombones", (45, 49, 52), UN + 0.35, HIT - 0.18, 96); p["trombones"].swell(UN, HIT - 0.18, 40, 124).swell(HIT - 0.18, HIT, 124, 120)
    # 8 the jar: a breath of nothing, then the loudest blow of the film. After it time hardly moves
    all_of(HIT, 1.5, 127); p["tuba"].note(26, HIT, 2.0, 127); drum(HIT, 127); drum(HIT + 0.07, 118); held("bells", (50, 57, 62), HIT, HIT + 2.6, 96); held("piano2", (26, 33, 38), HIT, HIT + 2.6, 118); held("choir", (57, 62, 65, 69), HIT, FALL, 112); p["choir"].swell(HIT - 0.18, HIT, 20, 126).swell(HIT, HIT + 0.7, 126, 70).swell(HIT + 0.7, FALL, 70, 104).swell(FALL, M["scared"], 100, 20); held("violins", (86, 93), HIT + 0.15, FALL, 44); [p["celesta"].note((93, 89, 86, 81, 84, 89, 86, 98)[j % 8], HIT + 0.20 + 0.115 * j, 0.6, 52 - j) for j in range(14)]
    SC, RN, TR, LE, WO, SH, SE, PA, MS = (M[k] for k in ("scared", "runs", "treasure", "leather", "worthless", "shoemaker", "seven", "paper", "misc")); held("choir", (58, 62, 65), FALL, SC, 80); drum(FALL, 92); run(FALL, FALL + 0.75, 89, 50, ("harp", "viola"), 80, 40); tune(p["cello2"], "F3:.8 D3:.7", FALL, 84)
    # 9 he looks in, and runs
    held("tremolo", (62, 65, 69), SC, RN, 70); p["tremolo"].swell(SC, SC + 0.4, 20, 84).swell(SC + 0.4, RN, 84, 110); [(p["pizz"].note(38, SC + 0.15 + 0.42 * j, 0.2, 86), p["pizz"].note(38, SC + 0.29 + 0.42 * j, 0.2, 66)) for j in range(3)]; p["celesta"].note(93, SC + 0.35, 0.5, 40)
    n = 0
    while RN + n * BEAT / 4 < TR - 0.10: k = (55, 58, 62, 67, 70, 67, 62, 58, 57, 60, 64, 69)[n % 12]; p["pizz"].note(k + 12, RN + n * BEAT / 4, 0.15, 92); (p["reed"].note(k + 12, RN + n * BEAT / 4, 0.12, 58) if n % 2 == 0 else None); n += 1
    drum(RN, 92); tune(p["sorna"], "G4:.25 A4:.25 Bb4:.25 A4:.25 G4:.5 D5:.7", RN + 0.02, 52)
    # 10 they come back: treasure? leather
    held("oohs", (50, 57, 62), TR, TR + B2, 50); held("oohs", (53, 57, 60), TR + B2, LE, 56); [p["celesta"].note(k, TR + 0.45 + 0.12 * j, 0.6, 40 + 2 * j) for j, k in enumerate((81, 86, 88, 89, 93, 96, 101))]; tune(p["ney"], "D5:.6 F5:.4 A5:1.6", TR + 0.30, 50); run(LE - 0.30, LE, 65, 89, ("harp",), 40, 74); tune(p["reed"], "G4:.7 F4:.4 D4:1.0 | C#4:1.2", LE + 0.30, 62); held("oohs", (55, 58, 62), LE, LE + B2, 48); held("oohs", (57, 61, 64), LE + B2, WO, 46); [p["harp"].note(k, LE + 0.35 + 0.5 * BEAT * j, 0.7, 46) for j, k in enumerate((55, 62, 58, 67, 57, 61))]
    # 11 a shop: an oud, two hands on a drum
    for a, x in ((WO, "D4:.5 F4:.25 E4:.25 D4:.5 C4:.5 | Bb3:.5 D4:.25 G4:.25 F4:.5 D4:.4"), (SH, "E4:.5 C#4:.25 D4:.25 E4:.5 G4:.5 | F4:.25 E4:.2")): tune(p["oud"], x, a + 0.02, 98); tune(p["pizz"], x, a + 0.02, 56, -1); tune(p["santur"], x, a + 0.02, 34, 1)
    held("oohs", (50, 57), WO, WO + B2, 38); held("oohs", (55, 58), WO + B2, SH, 40); held("oohs", (57, 61, 64), SH, SE, 46); run(SE - 0.55, SE, 45, 86, ("harp", "violins"), 40, 96)
    # 12 out over the earth: New York, 1954
    drum(SE, 100); all_of(SE, 1.0, 84, (("horns", 50, .9), ("strings", 62, 1.0), ("choir", 57, .8))); t = "D4:1 F4:1 Bb4:.61 | A4:1 G4:.5 F4:1.11"; tune(p["violins"], t, SE, 96, 1); tune(p["horns"], t, SE, 86); tune(p["cello2"], t, SE, 84); held("choir", (58, 62, 65, 70), SE, PA, 80); held("choir", (57, 60, 65, 69), PA, MS, 84); [p["harp"].note(k, SE + BEAT / 4 * j, 0.5, 60) for j, k in enumerate((46, 53, 58, 62, 65, 70, 65, 62, 58, 53, 41, 48, 53, 57, 60, 65, 69, 65, 60, 57))]
    for b in range(int((M["older"] - 0.35 - SE) / BEAT)):         # brushes and a walking bass
        t = SE + b * BEAT; r, th, f = tones(t + 0.03, 33); p["brush"].note(51, t, 0.1, 62).note(42, t + BEAT * 0.66, 0.05, 40); (p["brush"].note(40, t, 0.3, 50) if b % 2 else p["brush"].note(36, t, 0.1, 58)); p["pizz"].note((r, th, f, f + 2)[b % 4], t, 0.4, 88)
    FO, DL, OL = M["four"], M["dollars"], M["older"]; [p["horns"].note(k, MS + x, 0.13, 92) for x in (0.0, 0.18, 0.44) for k in (52, 55, 60)]; [p["trombones"].note(k, MS + x, 0.13, 84) for x in (0.0, 0.18, 0.44) for k in (40, 48)]; p["trumpet"].note(72, MS, 0.16, 50); tune(p["reed"], "A4:.5 C5:.25 D5:.25 F5:.9", MS + B2, 66); tune(p["flute"], "A4:.5 C5:.25 D5:.25 F5:.9", MS + B2, 40, 1); p["celesta"].note(89, MS + 1.5, 0.8, 50)
    four([t + 0.42 for t in ROLLS], DL - 0.02, (("trombones", -12, 104), ("horns", 0, 98), ("tuba", -24, 100), ("cello2", -12, 84))); [drum(t + 0.42, 92 + 6 * i) for i, t in enumerate(ROLLS)]
    all_of(DL, 1.1, 110); p["tuba"].note(34, DL, 1.2, 108); drum(DL, 116); held("bells", (58, 65, 70), DL, DL + 1.6, 78); held("trumpet", (70, 74), DL, DL + 1.1, 60); [p["glock"].note(k, DL + 0.05 * j, 0.6, 62) for j, k in enumerate((82, 86, 89, 94, 98, 101))]; tune(p["violins"], "D5:.5 F5:.5 Bb5:1.0 | A5:.5 G5:.5 E5:.2", DL, 84); held("choir", (58, 62, 65, 70), DL, DL + B2, 92); held("choir", (57, 61, 64), DL + B2, OL, 70); p["choir"].swell(TR, SE, 40, 84).swell(SE, DL, 90, 100).swell(DL, OL, 116, 44)
    # 13 back through ten centuries: every lamp has its note
    SA, LI, BE, GR, FL, WD, FV, IN, EM = (M[k] for k in ("same", "line", "beside", "grass", "flower", "word", "forever", "informative", "empires")); held("oohs", (50, 57, 62, 65), OL, OL + B2, 58); held("oohs", (53, 58, 62, 65), OL + B2, OL + 2 * B2, 62); held("oohs", (53, 57, 60, 65), OL + 2 * B2, OL + 2 * B2 + 0.95, 64); held("oohs", (52, 57, 61, 64), OL + 2 * B2 + 0.95, SA, 66)
    [(p["bells"].note(k, t, 1.6, 60 + 2 * i), p["harp"].note(k - 12, t, 1.6, 66), p["celesta"].note(k + 12, t, 0.9, 46)) for i, (t, k) in enumerate(zip(LAMPS, (62, 65, 67, 69, 72, 74, 77, 79, 81, 84)))]; tune(p["cello2"], "A3:1 D4:1 | F4:1.5 D4:.5 | C4:1 A3:.55 | C#4:.5 E4:.6", OL + 0.03, 92); [p["harp"].note(k, OL + 2 * B2 + BEAT / 2 * j, 0.8, 50) for j, k in enumerate((53, 60, 65, 57, 61, 64))]
    [(p["celesta"].note(k, t + 1.42, 0.5, 54), p["harp"].note(k - 12, t, 0.4, 36 + j), p["glock"].note(k + 12, t + 1.42, 0.3, 30)) for j, (t, k) in enumerate(zip(LEAVE, (74, 76, 78, 81, 83, 86, 88, 90, 86, 88, 90, 93, 90, 88, 86, 90, 93, 95, 98)))]; run(SA - 0.5, SA, 57, 81, ("violins", "harp"), 30, 70, D_MAJOR)
    held("choir", (57, 62, 66, 69), SA, SA + B2, 82); held("choir", (55, 59, 62, 67), SA + B2, LI, 80); p["choir"].swell(OL, SA - 0.3, 20, 60).swell(SA - 0.3, SA + 0.3, 60, 106).swell(SA + 0.3, LI, 104, 50); all_of(SA, 0.9, 80, (("horns", 50, .9), ("strings", 62, 1.0))); drum(SA, 74); t = "A3:1 D4:1 | E4:1 G4:.5 F#4:.6"; tune(p["horns"], t, SA, 88); tune(p["violins"], t, SA, 78, 1); tune(p["cello2"], t, SA, 90)
    # 14 the missing line; the grass, the flower
    held("oohs", (54, 59, 62), LI, LI + B2, 52); held("oohs", (55, 59, 62), LI + B2, BE, 52); held("oohs", (54, 57, 62), BE, BE + B2, 54); held("oohs", (52, 57, 61), BE + B2, GR, 54); four([LI + 0.36 + 0.055 * i for i in range(4)], LI + 0.9, (("celesta", 12, 66), ("harp", 12, 60)), (57, 62, 64, 66)); [p["harp"].note(k, LI + 0.75 + BEAT / 3 * j, 0.7, 46) for j, k in enumerate((59, 62, 66, 71, 67, 62, 59, 66, 69, 74, 69, 66, 64, 69, 73))]; tune(p["ney"], "F#5:.8 E5:.4 D5:1.6", LI + 0.9, 42); tune(p["cello2"], "D4:1 F#4:1 | E4:1.2", BE, 72)
    held("oohs", (54, 59, 62), GR, FL, 50); held("oohs", (55, 59, 62), FL, FL + 1.05, 50); held("oohs", (52, 57, 61), FL + 1.05, WD, 50); tune(p["flute"], "F#5:.8 E5:.4 D5:.5 B4:.75", GR + 0.03, 74); tune(p["flute"], "B4:.4 D5:.4 G5:1.0 E5:.3 C#5:.3 A4:.6", FL, 72); [p["harp"].note(k, GR + BEAT / 2 * j, 0.7, 50 - 0.6 * j) for j, k in enumerate((59, 66, 71, 74, 71, 55, 62, 67, 71, 57, 64))]; [p["celesta"].note(k, FL + 0.62 + 0.075 * j, 0.4, 44 - 2 * j) for j, k in enumerate((95, 93, 91, 88, 86, 85, 83, 81, 79, 76, 74))]; run(WD - 0.42, WD - 0.05, 45, 81, ("harp", "viola"), 26, 70, D_MAJOR)
    # 15 but the word: four words get up, and the last note is F sharp
    end = FV - 0.02; four(WORDS, end, (("horns", 0, 112), ("horns2", 0, 104), ("trumpet", 0, 62), ("trombones", -12, 92), ("violins", 12, 92), ("cello2", -12, 96)), (57, 62, 64, 66)); [drum(x, 88 + 6 * i) for i, x in enumerate(WORDS)]; p["tuba"].note(26, WORDS[0], WD + 0.95 - WORDS[0], 96); p["tuba"].note(31, WD + 0.95, FV - WD - 0.95, 100); held("choir", (57, 62, 66, 69), WD, WD + 0.95, 94); held("choir", (59, 62, 67, 71), WD + 0.95, FV, 100); p["choir"].swell(WD - 0.3, WD, 20, 80).swell(WD, FV, 88, 118).swell(FV, FV + 0.6, 126, 112).swell(FV + 0.6, IN, 112, 60)
    run(FV - 0.42, FV, 57, 98, ("violins", "harp", "viola"), 50, 118, D_MAJOR); roll(FV - 0.55, FV, 24, 112, "D2"); all_of(FV, 1.4, 118); p["tuba"].note(26, FV, 1.5, 116); drum(FV, 122); held("bells", (62, 69, 74), FV, FV + 2.4, 88); held("choir", (57, 62, 66, 69, 74), FV, IN, 106); t = "A4:.75 F#4:.25 D5:1.55"; tune(p["horns"], t, FV, 108); tune(p["violins"], t, FV, 96, 1); tune(p["trumpet"], t, FV, 60); [p["harp"].note(k, FV + 0.02 * j, 1.6, 92 - j) for j, k in enumerate(n for n in range(38, 99) if n % 12 in (2, 6, 9))]; [p["glock"].note(k, FV + 0.10 + 0.09 * j, 0.7, 52) for j, k in enumerate((86, 90, 93, 98, 102))]
    # 16 softly
    [p["harp"].note(k, IN + 0.15 + BEAT * 0.5 * j, 0.6, 60 - j) for j, k in enumerate((55, 62, 67, 71, 62, 57, 62, 66, 69, 74))]; tune(p["flute"], "B4:1 D5:1 | F#5:.75 E5:.25 D5:1.4", IN + 0.10, 54); held("oohs", (55, 59, 62), IN, IN + B2, 54); held("oohs", (54, 57, 62), IN + B2, EM - 0.05, 54); p["cello2"].note(43, IN, B2, 60); p["cello2"].note(50, IN + B2, EM - IN - B2, 60)
    # 17 nineteen hundred years; then a shepherd
    CA, SN = M["came"], M["stone"]; held("oohs", (50, 57, 62, 65), EM, EM + B2, 60); held("oohs", (53, 58, 62), EM + B2, EM + 2 * B2, 60); held("oohs", (52, 55, 60), EM + 2 * B2, CA, 62); held("piano2", (26, 38), EM + 0.05, EM + 2.4, 88); tune(p["cello2"], "F4:.75 E4:.75 D4:1.0 | A3:1.0 C4:1.3 D4:.9", EM + 0.35, 86); [drum(a, 74) for a, _ in NIGHTS]; [p["trombones"].note(k, a, b - a + 0.15, 60) for a, b in NIGHTS for k in (38, 45)]
    held("oohs", (50, 57, 62), CA, SN, 58); t = "A3:.6 D4:.6 E4:.6 F4:.45"; tune(p["horns"], t, CA + 0.02, 78); tune(p["cello2"], t, CA + 0.02, 78); held("tremolo", (58, 62, 65, 70), SN, BACK - 0.1, 76); held("tremolo", (57, 61, 64, 69), BACK - 0.1, FREE - 0.03, 104); held("tremolo", (73, 76, 81), BACK - 0.1, FREE - 0.03, 86); p["tremolo"].swell(SN, FREE - 0.03, 22, 126); tune(p["horns"], "D4:.6 F4:.6 Bb4:.5", SN + 0.02, 88); roll(SN + 0.3, FREE - 0.03, 14, 124); run(BACK - 0.05, FREE - 0.02, 52, 100, ("violins", "harp", "viola"), 56, 122, D_HARM); p["choir"].swell(IN, EM, 40, 40).swell(EM, SN, 30, 60).swell(SN, FREE - 0.03, 50, 120); held("choir", (57, 61, 64, 69), BACK - 0.1, FREE - 0.03, 90)
    # 18 again: time stands still. One high note; then four notes into the first bar
    drum(FREE, 112); held("piano2", (26, 38), FREE, FREE + 1.0, 104); p["violins"].note(93, FREE + 0.12, 1.02, 34); p["celesta"].note(93, FREE + 0.14, 0.8, 50); four([DUR - 0.60 + 0.15 * i for i in range(4)], DUR, (("horns", 0, 92), ("violins", 12, 84), ("trombones", -12, 80)), (57, 62, 64, 65)); roll(DUR - 0.6, DUR - 0.01, 16, 112); [p["harp"].note(k, DUR - 0.6 + 0.6 * j / 18, 0.2, 40 + 3 * j) for j, k in enumerate(n for n in range(57, 90) if n % 12 in D_MINOR)][:0]
    # 19 drums under the flights
    for a, b, pat, g in ((0.0, O - 0.1, (0, 0, 54, 74, 0, 54, 84, 0), 0.8), (R + 1.2, CL, (108, 0, 60, 84, 0, 62, 96, 70), 0.9), (CL, DA - 0.1, (112, 58, 64, 92, 58, 66, 100, 62), 0.95), (TU, FA - 0.1, (92, 0, 50, 70, 0, 54, 80, 0), 0.9), (FA, GO, (108, 0, 62, 88, 0, 66, 98, 64), 1.0), (SN, BACK, (80, 0, 50, 66, 0, 58, 84, 60), 0.9)):
        for h in range(int((b - a) / (BEAT / 2))): (drum(a + h * BEAT / 2, pat[h % 8] * g) if pat[h % 8] and h else None)
    for (a, b) in ((0, Z - 0.1), (R, DA - 0.1), (TU, ST - 0.3), (SE, MS), (DL, OL - 0.4), (WD, IN - 0.4)):
        for x in range(int((b - a) / BEAT)): p["timpani"].note(tones(a + x * BEAT + 0.03, 36)[0 if x % 4 != 3 else 2], a + x * BEAT, 0.5, 88 if x % 4 == 0 else 58)
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.86, cello2=.98, viola=.60, violins=.50, pizz=.90, slow_strings=.62, slow2=.50, strings=.44, tremolo=.36, bass=.80, horns=.70, horns2=.56, trombones=.54, tuba=.60, trumpet=.34, choir=.62, oohs=.60, oohs2=.5, harp=.72, piano=.50, piano2=.80, ney=.62, reed=.60, sorna=.20, oud=.72, santur=.42, timpani=.74, taiko=.92, bells=.44, celesta=.60, glock=.24, woodblock=.34, flute=.50, melodic_tom=.40, brush=.42)
    pan = dict(cello=.18, cello2=-.05, viola=-.3, violins=-.35, pizz=-.15, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, horns2=.25, trombones=.3, tuba=.2, trumpet=.2, choir=0, oohs=0, oohs2=0, harp=-.35, piano=-.1, piano2=.05, ney=.1, reed=-.08, sorna=.15, oud=.3, santur=-.3, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3, woodblock=.35, flute=-.2, melodic_tom=.12, brush=.1)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += hand_drums()
    # from inside the jar one hears the legion through the mouth; when the lid is on, only through the clay
    a = curve((M["closes"] - 0.10, 0), (M["closes"] + 0.30, 0.55), (M["closes"] + 1.5, 1.0), (M["dark"] + 0.9, 1.0), (M["turns"] - 0.95, 0.0))[:, None] * window(M["closes"] - 0.1, M["turns"] - 0.95, 0.1, 0.1)[:, None]; dry = dry * (1 - a) + (lowpass(dry, 420, 2) * 1.15) * a
    cut = 1 - np.maximum.reduce([window(M["stop"], M["first"] - 0.35, 0.02, 0.4) * 0.72, window(HIT - 0.15, HIT - 0.02, 0.02, 0.015), window(FREE + 0.10, DUR - 0.66, 0.05, 0.1) * 0.55])[:, None]; wet = reverb(dry * (0.25 + 0.75 * cut), 3.4, 1.0); m = min(len(wet), len(dry)); out = dry * cut; out[:m] = out[:m] * 0.80 + wet[:m] * 0.34 * (0.22 + 0.78 * cut[:m]); return circle(out)


def hand_drums():
    """Drums of skin: the march of the legion, the turning world, a man who runs, a shop."""
    out = buf()
    for a, b, g, pat in ((M["rome"] + 1.2, M["dark"] - 0.1, 0.24, "D.t.tkD.t.tkD.tk"), (M["turns"], M["falls"], 0.13, "D...t.k.D.t...k."), (M["falls"], M["gone"] + 0.4, 0.24, "D.tkD.tkD.tkDktk"), (M["runs"], M["treasure"] - 0.1, 0.24, "DktkDktkDktkDktk"), (M["worthless"], M["seven"] - 0.2, 0.22, "D..kt.k.D.D.t.k."), (M["stone"], M["again"] - 0.05, 0.16, "D.t.k.t.D.t.tktk")):
        for i in range(int((b - a) / (BEAT / 4))):
            c = pat[i % 16]; t = a + i * BEAT / 4; u = min(1, (t - a) / 0.6 + 0.4) * min(1, (b - t) / 0.7 + 0.25)
            if c != ".": place(out, djembe({"D": "bass", "t": "tone", "k": "slap"}[c]), t, g * u * {"D": 1, "t": .55, "k": .5}[c], {"D": .1, "t": -.2, "k": .25}[c]); place(out, frame_drum("doum" if c == "D" else "tek"), t, g * u * .5, .3)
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


def stone(size=1.0, f=170):
    """Something heavy lands."""
    t = secs(0.55); return size * (np.sin(2 * np.pi * np.cumsum(f * 0.45 + f * np.exp(-t * 40)) / SR) * np.exp(-t * 14) + 0.7 * bandpass(rng.standard_normal(len(t)), 140, 1700) * np.exp(-t * 26))


def knock(f=1900, d=0.09, size=1.0):
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 60), (1.62, 0.6, 80), (2.41, 0.4, 110))) * 0.5 + bandpass(rng.standard_normal(len(t)), 700, 5200) * np.exp(-t * 140))


def birds(d, count=9):
    out = np.zeros((int(d * SR), 2))
    for _ in range(count):
        a = rng.uniform(0.0, max(0.05, d - 0.5)); f0 = rng.uniform(2700, 4300); pan = rng.uniform(-0.8, 0.8)
        for k in range(int(rng.integers(2, 5))): m = rng.uniform(0.05, 0.11); t = secs(m); f = f0 * (1 + rng.uniform(-0.15, 0.3) * np.sin(np.pi * t / m)); place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(np.sin(np.pi * t / m), 0, 1) ** 1.4, a + k * 0.13, rng.uniform(0.3, 1.0), pan)
    return out


def shimmer(d, lo=1800, hi=9000, count=90):
    """Light, if one could hear it: many tiny bells that begin one after the other."""
    out = np.zeros((int((d + 1.2) * SR), 2))
    for i in range(count): f = lo * (hi / lo) ** rng.random(); q = secs(rng.uniform(0.25, 0.9)); place(out, np.sin(2 * np.pi * f * q) * np.exp(-q * 7) * np.minimum(1, q / 0.004), d * (i / count) ** 1.0 + rng.uniform(0, 0.03), rng.uniform(0.15, 0.6), rng.uniform(-0.8, 0.8))
    return out


def metal(f=420, d=1.8, size=1.0, dull=0.0, hard=1.0):
    """A round plate that is struck. dull: 0 it sings for a long time .. 1 a pot."""
    t = secs(d); y = sum(np.sin(2 * np.pi * f * m * t + 3 * m) * np.exp(-t * (1.6 + 1.2 * i) * (1 + 7 * dull)) / (1 + 0.34 * i) for i, m in enumerate((1, 1.73, 2.33, 3.02, 3.91, 4.63, 5.42, 6.71)) if f * m < 15000); return size * (y * 0.42 * np.minimum(1, t / 0.0015) + hard * 0.8 * bandpass(rng.standard_normal(len(t)), 1400, 8200) * np.exp(-t * 190)) * np.minimum(1, (d - t) / 0.08)


def crumbs(d=0.4, count=14):
    """Small stones that fall."""
    out = np.zeros((int((d + 0.1) * SR), 2))
    for _ in range(count): f = rng.uniform(900, 4200); q = secs(rng.uniform(0.008, 0.03)); place(out, np.sin(2 * np.pi * f * q) * np.exp(-q * 160) + 0.5 * bandpass(rng.standard_normal(len(q)), 1200, 8000) * np.exp(-q * 200), rng.uniform(0, d), rng.uniform(0.2, 0.9), rng.uniform(-0.7, 0.7))
    return out


def scrape(d, lo=160, hi=1500):
    """Stone slides on stone."""
    n = int(d * SR); x = noise(d, lo, hi) * (slowly(n, 24, 0.15) ** 1.5)[:, None]; return x + noise(d, 40, 160) * (slowly(n, 8, 0.4))[:, None] * 1.2


def fire(d):
    """Torches: a soft roar, and they spit."""
    n = int(d * SR); out = noise(d, 70, 420) * (slowly(n, 7, 0.5) * 1.1)[:, None] + noise(d, 900, 4200) * (slowly(n, 11, 0.1) ** 1.6 * 0.30)[:, None]
    for _ in range(int(d * 40)): q = secs(rng.uniform(0.004, 0.02)); place(out, bandpass(rng.standard_normal(len(q) + 400), 1500, 9000)[400:] * np.exp(-q * 260), rng.uniform(0, max(0.01, d - 0.03)), rng.uniform(0.3, 1.2), rng.uniform(-0.6, 0.6))
    return out


def feet(count=9, soft=0.0):
    """One step of several people in sandals, their shields and spears with them."""
    out = np.zeros((int(0.45 * SR), 2))
    for i in range(count):
        a, pan, g = rng.uniform(0, 0.045 if count > 1 else 0.001), rng.uniform(-0.7, 0.7) if count > 1 else 0.0, rng.uniform(0.5, 1.0); q = secs(0.16); place(out, np.sin(2 * np.pi * np.cumsum(62 + 80 * np.exp(-q * 50)) / SR) * np.exp(-q * 30) + 0.8 * bandpass(rng.standard_normal(len(q)), 300, 2400) * np.exp(-q * 60), a, g, pan)
        if count > 1: place(out, metal(rng.uniform(1300, 3000), 0.22, 1, 0.3, 0.1), a + rng.uniform(0.0, 0.08), 0.05 * g, pan)
    return lowpass(out, 6000 - 5300 * soft)


def clay(f=240, d=0.5, size=1.0, wet=0.0):
    """Fired clay that is touched: it answers for a moment, and no longer."""
    t = secs(d); y = sum(g * np.sin(2 * np.pi * f * m * t + 2 * m) * np.exp(-t * k) for m, g, k in ((1, 1, 16), (1.52, .7, 21), (2.31, .5, 28), (3.42, .35, 40), (5.1, .2, 60))); return size * (0.40 * y * (1 - 0.6 * wet) + 0.55 * bandpass(rng.standard_normal(len(t)), 500, 5200) * np.exp(-t * 130)) * np.minimum(1, t / 0.0012) * np.minimum(1, (d - t) / 0.05)


def sherds(d=0.9, count=120, first=0.0):
    """A jar goes to pieces: a hundred small plates, most of them at once."""
    out = np.zeros((int((d + 0.5) * SR), 2))
    for i in range(count): x = rng.random(); f = rng.uniform(700, 4600); q = secs(rng.uniform(0.05, 0.30)); place(out, sum(g * np.sin(2 * np.pi * f * m * q + m) for m, g in ((1, 1), (1.71, .6), (2.63, .35))) * np.exp(-q * rng.uniform(18, 60)) * np.minimum(1, q / 0.0008), first + d * x**2.4, rng.uniform(0.12, 0.8) * (1 - 0.6 * x), rng.uniform(-0.9, 0.9))
    return out


def nib(d, fine=0.0):
    """One stroke of a reed on leather."""
    t = secs(d); lo, hi = 1500 + 900 * fine, 5200 + 1800 * fine; x = bandpass(rng.standard_normal(len(t)), lo, hi) * (0.65 + 0.35 * np.sin(2 * np.pi * rng.uniform(55, 90) * t + rng.uniform(0, 6))); return (x + 0.35 * bandpass(rng.standard_normal(len(t)), 350, 1100)) * np.clip(np.sin(np.pi * t / d), 0, 1) ** 0.7


def drop(f=620, size=1.0):
    """A drop of ink that is set down: tock, and it closes."""
    t = secs(0.34); return size * (np.sin(2 * np.pi * np.cumsum(f * (1 + 0.55 * (1 - np.exp(-t * 42)))) / SR) * np.exp(-t * 19) * np.minimum(1, t / 0.0015) + 0.7 * np.sin(2 * np.pi * np.cumsum(70 + 110 * np.exp(-t * 55)) / SR) * np.exp(-t * 22) + 0.35 * bandpass(rng.standard_normal(len(t)), 800, 4200) * np.exp(-t * 170))


def flare(size=1.0, d=0.6):
    """A flame takes hold."""
    t = secs(d); return size * np.stack([bandpass(rng.standard_normal(len(t)), 110, 900) for _ in range(2)], 1) * (np.minimum(1, t / 0.045) * np.exp(-t * 7) * (0.8 + 0.2 * np.sin(2 * np.pi * 23 * t)))[:, None]


def tread(soft=0.0):
    """One foot in gravel."""
    out = np.zeros((int(0.30 * SR), 2)); q = secs(0.20); place(out, np.sin(2 * np.pi * np.cumsum(58 + 70 * np.exp(-q * 50)) / SR) * np.exp(-q * 30), 0, 0.9)
    for _ in range(16): u = secs(rng.uniform(0.01, 0.04)); place(out, bandpass(rng.standard_normal(len(u) + 300), 900, 6200)[300:] * np.exp(-u * 90), rng.uniform(0, 0.09), rng.uniform(0.15, 0.6), rng.uniform(-0.4, 0.4))
    return lowpass(out, 7000 - 5800 * soft)


def bleat(f=360, d=0.55, size=1.0):
    """A goat."""
    t = secs(d); ff = f * (1 + 0.10 * np.sin(np.pi * t / d) + 0.035 * np.sin(2 * np.pi * 11.5 * t)); x = 2 * ((np.cumsum(ff) / SR) % 1) - 1; x = sum(bandpass(x, c * 0.84, c * 1.18) * g for c, g in ((720, 1), (1500, .8), (2700, .45))); return size * x * (0.62 + 0.38 * np.sign(np.sin(2 * np.pi * 11.5 * t)) * np.minimum(1, t / 0.08)) * np.clip(np.sin(np.pi * t / d), 0, 1) ** 0.6


def rolling(d, turns=9.0, lo=70, hi=620, slow=1.6):
    """A roll of leather runs over wood and comes to rest."""
    n = int(d * SR); u = np.arange(n) / n; ph = turns * (1 - (1 - u) ** slow); bump = 0.45 + 0.55 * np.clip(np.sin(2 * np.pi * ph), 0, 1) ** 2; v = (1 - u) ** (slow - 1); return noise(d, lo, hi) * (bump * (0.25 + 0.75 * v) * np.minimum(1, u * 12))[:, None] + noise(d, 1400, 4200) * (bump**2 * v * 0.16)[:, None]


def paper(d, lo=900, hi=9500):
    """A sheet is turned: it bends, flutters, lies down."""
    n = int(d * SR); u = np.arange(n) / n; x = noise(d, lo, hi) * ((0.35 + 0.65 * slowly(n, 34, 0.05) ** 1.6) * np.clip(np.sin(np.pi * u**0.8), 0, 1) ** 1.3)[:, None]
    for _ in range(int(d * 46)): q = secs(rng.uniform(0.003, 0.012)); place(x, bandpass(rng.standard_normal(len(q) + 300), 1800, 9000)[300:] * np.exp(-q * 300), d * rng.beta(2, 2), rng.uniform(0.2, 0.9), rng.uniform(-0.5, 0.5))
    return x


def rustle(d, lo=1700, hi=8200):
    """Dry leaves and grass."""
    n = int(d * SR); return noise(d, lo, hi) * (slowly(n, 17, 0.05) ** 1.8 * np.clip(np.sin(np.pi * np.arange(n) / n), 0, 1) ** 0.8)[:, None]


def pencil(d):
    n = int(d * SR); u = np.arange(n) / SR; return noise(d, 1500, 6200) * ((0.55 + 0.45 * np.sin(2 * np.pi * 46 * u)) * slowly(n, 9, 0.45) * np.minimum(1, u / 0.03) * np.minimum(1, (d - u) / 0.05))[:, None]


def effects():
    """Every sound belongs to something seen (lens/direct.h, lens/shots.h)."""
    out, outside = buf(), buf(); put = lambda a, x, g, pan=0.0, where=None: place(out if where is None else where, x, max(0.0, a), g, pan)
    whoosh = lambda a, d, lo, hi, peak=0.6, g=0.3, pan=(0, 0), where=None: put(a, rush(d, lo, hi, peak, pan), g, 0.0, where)
    def bed(a, b, x, g, rise=0.4, fall=0.4, where=None):
        if a - rise >= 0: put(a - rise, x(b + fall - a + rise) * env(int((b + fall - a + rise) * SR), rise, fall)[:, None], g, 0.0, where)
        else: put(0.0, x(b + fall) * env(int((b + fall) * SR), 0.004, fall)[:, None], g, 0.0, where)
    wind = lambda d: noise(d, 140, 900) * slowly(int(d * SR), 1.2, 0.3)[:, None] + noise(d, 900, 2600) * (slowly(int(d * SR), 1.9, 0.05) ** 2)[:, None] * 0.35
    air = lambda d: noise(d, 70, 420) * slowly(int(d * SR), 0.9, 0.5)[:, None]
    boom = lambda t, g, k=1: put(t, sound(f"boom-{k}", 0, 2.4, 0.6), g)
    # 1 the stone in the air: it turns, and the air with it
    L, O, Q, Z = (M[k] for k in ("lands", "oldest", "nobody", "stop")); boom(0.0, 0.34); whoosh(0.0, 1.5, 110, 2600, 0.10, 0.44, (0.1, -0.3)); bed(0.0, O, wind, 0.050, 0, 0.5)
    for i in range(7): whoosh(0.35 + 0.62 * i, 0.72, 90, 700 + 60 * i, 0.5, 0.13, (-0.4 + 0.1 * i, 0.3))
    put(2.25, bleat(372, 0.50), 0.055, 0.6); whoosh(M["threw"] + 0.05, 0.9, 200, 2600, 0.5, 0.16, (-0.6, 0.2)); whoosh(L - 0.15, 1.55, 110, 3400, 0.5, 0.50, (-0.8, 0.8))
    put(O - 0.20, shimmer(1.5, 1500, 9000, 110), 0.105); whoosh(O - 0.25, 1.3, 80, 1500, 0.45, 0.34); put(O, sound("deep-rumble", 0, 2.4, 0.7), 0.42); bed(O + 0.2, Q, lambda d: noise(d, 180, 260) + 0.7 * noise(d, 392, 440), 0.030, 0.6, 0.5); put(O + 0.75, metal(660, 2.0, 1, 0, 0.1), 0.045, 0.4)
    put(Q - 0.02, scrape(0.62, 90, 1100) * env(int(0.62 * SR), 0.15, 0.06)[:, None], 0.24); put(Q + 0.60, stone(1.3, 70), 0.36); put(Q + 0.62, crumbs(0.5, 16), 0.10); bed(Q + 0.3, Z - 0.2, wind, 0.045, 0.3, 0.1); whoosh(Z - 1.05, 1.08, 90, 4200, 0.94, 0.62, (0.3, 0))
    # 2 stop: the world holds its breath
    boom(Z, 0.44, 3); put(Z, stone(1.2, 60), 0.30); put(Z + 0.05, metal(1320, 1.4, 1, 0, 0.0), 0.018); F, J, E, T1, I = (M[k] for k in ("first", "jars", "empty", "this1", "inside")); cave = lambda d: noise(d, 55, 240) * slowly(int(d * SR), 0.8, 0.5)[:, None]; whoosh(F - 0.10, 1.55, 80, 1300, 0.6, 0.36, (-0.4, 0.3)); bed(F + 0.8, I - 0.1, cave, 0.075, 0.8, 0.3); whoosh(J - 0.55, 1.35, 90, 1900, 0.45, 0.34, (0.5, -0.4))
    [put(t, drop(rng.uniform(900, 1500), 1.0), g, p_) for t, g, p_ in ((J + 0.25, 0.050, 0.6), (J + 1.12, 0.035, -0.7), (E + 1.30, 0.040, 0.5))]; whoosh(E + 0.05, 0.95, 90, 1200, 0.55, 0.22, (-0.3, 0.3)); bed(E + 0.45, E + 1.15, lambda d: noise(d, 165, 205) + 0.6 * noise(d, 330, 372), 0.13, 0.25, 0.35); whoosh(T1 - 0.35, 0.95, 110, 2200, 0.55, 0.34, (-0.6, 0.6)); put(T1 + 0.02, clay(196, 0.9), 0.10, 0.2)
    # 3 through the clay into the scroll; the pen
    C, P, MI, G, SQ, NA, AW, R = (M[k] for k in ("copy", "pen", "missing", "gap", "squeeze", "name", "awe", "rome")); whoosh(I - 0.35, 0.95, 60, 900, 0.5, 0.52); put(I, stone(0.9, 52), 0.22); whoosh(I + 0.30, 1.2, 120, 2400, 0.5, 0.26, (-0.5, 0.5)); put(I + 0.35, scrape(0.9, 300, 2100) * env(int(0.9 * SR), 0.3, 0.3)[:, None], 0.045); whoosh(C - 0.05, 1.7, 110, 2900, 0.6, 0.34, (0.5, -0.5)); bed(I + 0.4, R - 0.4, lambda d: noise(d, 80, 300), 0.022, 0.5, 0.4)
    for a, b, fine, g in ((P - 0.08, MI + 0.40, 0.0, 0.125), (SQ + 0.18, NA - 0.12, 1.0, 0.105), (NA + 0.05, DROPS[0] - 0.42, 1.0, 0.075)):
        t = a
        while t < b: d = rng.uniform(0.07, 0.17) * (1 - 0.35 * fine); put(t, nib(d, fine), g * rng.uniform(0.6, 1.1), 0.12 + 0.10 * np.sin(3 * t)); t += d + rng.uniform(0.03, 0.10) + (0.12 if rng.random() < 0.16 else 0)
    whoosh(G - 0.35, 0.8, 90, 900, 0.6, 0.16); whoosh(NA - 0.15, 1.3, 100, 1700, 0.55, 0.18, (0.4, -0.4)); [(put(t, drop((440, 587, 659, 698)[i], 1.0), (0.17, 0.17, 0.30, 0.32)[i], 0.15 - 0.1 * i), put(t, stone(0.5, 72), 0.12)) for i, t in enumerate(DROPS)]; whoosh(AW - 0.05, 1.5, 70, 1100, 0.55, 0.20); whoosh(R - 0.75, 0.85, 90, 1500, 0.9, 0.24)
    # 4 four torches; the legion marches past, and is shut out by a lid
    CL, DA, TU, FA = (M[k] for k in ("closes", "dark", "turns", "falls"))
    for i, t in enumerate(TORCH): put(t, flare(1.0), 0.50, 0.3 - 0.2 * i); put(t, stone(1.0, 58), 0.22)
    bed(R + 0.1, DA + 0.2, fire, 0.17, 0.15, 0.3, outside); t = R + 0.30
    while t < DA: put(t, feet(22), 0.30, 0.0, outside); t += BEAT
    whoosh(R + 0.35, 1.7, 90, 2200, 0.55, 0.34, (0.3, -0.3)); bed(R + 0.4, DA, wind, 0.050, 0.4, 0.3, outside); whoosh(CL - 0.25, 0.75, 80, 1200, 0.45, 0.40); put(CL + 0.55, scrape(DA - CL - 0.62, 220, 2600) * env(int((DA - CL - 0.62) * SR), 0.25, 0.06)[:, None], 0.20, 0.1); put(DA - 0.06, clay(150, 0.8), 0.52); put(DA - 0.05, stone(1.5, 48), 0.50); boom(DA - 0.03, 0.26, 2); bed(DA + 0.3, TU - 0.9, lambda d: noise(d, 34, 110), 0.055, 0.3, 0.4)
    # the torch is carried away: steps behind the clay, each one farther off and farther to the right
    dice = rng.bit_generator.state; [put(DA + 0.20 + 0.225 * i, feet(2), 0.42 * 0.74 ** i, -0.25 + 0.24 * i, outside) for i in range(5)]; bed(DA - 0.05, DA + 1.15, fire, 0.15, 0.05, 1.0, outside); rng.bit_generator.state = dice        # (the dice go back: everything after this stays as it was)
    # 5 the world turns; what is built on it falls
    PL, RU, GO, ST, UN = TU - 0.95, *(M[k] for k in ("rule", "gone", "stays", "until")); whoosh(PL - 0.1, 2.3, 45, 900, 0.62, 0.52); put(PL + 0.2, sound("deep-rumble", 0, None, 0.8), 0.55); whoosh(TU + 0.35, 1.8, 90, 3000, 0.6, 0.44, (-0.5, 0.4)); bed(TU + 0.6, ST, lambda d: wind(d) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * np.arange(int(d * SR)) / SR / 1.7)))[:, None], 0.085, 0.8, 0.5)
    for i, t in enumerate((FA - 0.62, FA, M["caliphs"], M["crusaders"], M["sultans"])):
        boom(t, (0.22, 0.28, 0.17, 0.17, 0.18)[i], 1 + i % 3); put(t, stone(1.7, 50), (0.46, 0.46, 0.32, 0.32, 0.30)[i])
        if i: whoosh(t - 0.32, 0.6, 130, 2600, 0.5, 0.26, (0.6, -0.6) if i % 2 else (-0.6, 0.6)); [put(t + 0.05 + 0.65 * rng.random() ** 1.4, stone(rng.uniform(0.5, 1.2), rng.uniform(60, 170)), 0.16, rng.uniform(-0.7, 0.7)) for _ in range(20)]; put(t + 0.10, crumbs(0.7, 34), 0.14)
    [whoosh(a - 0.32, 0.66, 70, 1300, 0.5, 0.30, (0.7, -0.7)) for a in (RU + 0.33, RU + 1.06)]        # two more nights run over the land
    boom(GO, 0.46, 1); put(GO, sound("deep-rumble", 0, 2.4, 0.6), 0.75); [put(GO + 0.05 + 1.1 * rng.random() ** 1.3, stone(rng.uniform(0.5, 1.5), rng.uniform(50, 160)), 0.17, rng.uniform(-0.8, 0.8)) for _ in range(46)]; put(GO + 0.15, crumbs(1.3, 80), 0.16); whoosh(ST - 0.25, 2.4, 90, 3200, 0.7, 0.46, (0.4, -0.2)); bed(ST + 0.2, UN + 0.2, wind, 0.055, 0.4, 0.3)
    whoosh(UN - 0.05, HIT - 0.15 - UN + 0.05, 80, 5200, 0.97, 0.80, (-0.2, 0.1)); put(HIT - 0.62, sound("rise", 0, 0.47, 0.03), 0.42)
    # 6 the jar
    boom(HIT, 0.86, 1); boom(HIT + 0.01, 0.52, 3); put(HIT, clay(172, 1.2), 1.05); put(HIT + 0.004, clay(286, 0.9), 0.80, -0.2); put(HIT, stone(2.0, 58), 0.85); put(HIT, sherds(0.55, 170), 0.46); put(HIT + 0.02, burst(0.6, 900, 9000, 11), 0.26); put(HIT + 0.1, sound("deep-rumble", 0, None, 0.8), 0.95); whoosh(HIT + 0.15, 2.0, 60, 1500, 0.35, 0.34, (-0.5, 0.5))
    for i in range(16): put(HIT + 0.45 + 0.092 * i + rng.uniform(-0.03, 0.03), metal(rng.uniform(1300, 3600), 0.9, 1, 0.10, 0.1), 0.020, rng.uniform(-0.8, 0.8))
    whoosh(FALL - 0.55, 0.62, 90, 2600, 0.95, 0.40); boom(FALL, 0.30, 2)
    for i in range(74): x = rng.random(); t = FALL + 0.95 * x**1.25; put(t, clay(rng.uniform(420, 1900), rng.uniform(0.12, 0.40), 1), 0.17 * (1 - 0.5 * x), rng.uniform(-0.85, 0.85)); (put(t, stone(0.5, rng.uniform(90, 170)), 0.09, rng.uniform(-0.6, 0.6)) if i % 3 == 0 else None)
    put(FALL + 0.1, crumbs(1.2, 60), 0.12); SC, RN, TR, LE, WO, SH, SE, PA, MS = (M[k] for k in ("scared", "runs", "treasure", "leather", "worthless", "shoemaker", "seven", "paper", "misc")); bed(HIT + 0.5, SC + 1.2, lambda d: noise(d, 2600, 9000) * 0.5 + noise(d, 90, 500), 0.026, 0.4, 0.8)
    # 7 a face; he runs, the goats with him
    put(SC - 0.12, crumbs(0.6, 18), 0.09, 0.1); put(SC + 0.05, rustle(0.45, 500, 3200), 0.13); bed(SC, RN - 0.1, cave, 0.055, 0.1, 0.1); whoosh(RN - 0.12, 0.7, 150, 3400, 0.45, 0.42, (-0.5, 0.5)); bed(RN, TR - 0.1, wind, 0.070, 0.08, 0.1); [(put(t, tread(), 0.50, 0.15), put(t + 0.03, rustle(0.16, 600, 3500), 0.08)) for t in STEPS]; put(RN + 0.12, bleat(402, 0.46), 0.105, -0.5); put(RN + 0.62, bleat(338, 0.60), 0.080, 0.6); put(RN + 1.12, bleat(431, 0.34), 0.055, -0.2)
    for i in range(26): put(RN + 0.12 + 1.35 * rng.random(), stone(0.35, rng.uniform(110, 190)), 0.11, rng.uniform(-0.8, 0.8))
    whoosh(RN + 0.85, 1.0, 100, 2400, 0.6, 0.26, (0.3, -0.3))
    # 8 the lid is lifted; through the mouth into his hands
    whoosh(TR - 0.12, 0.45, 70, 800, 0.4, 0.34); bed(TR + 0.1, LE - 0.1, lambda d: noise(d, 50, 200), 0.060, 0.2, 0.1); put(TR + 0.26, scrape(0.75, 260, 3000) * env(int(0.75 * SR), 0.08, 0.2)[:, None], 0.24); put(TR + 0.24, clay(205, 0.6), 0.24); whoosh(TR + 0.75, 1.0, 100, 2000, 0.5, 0.16); whoosh(LE - 0.32, 0.75, 120, 3000, 0.55, 0.42); bed(LE + 0.1, WO - 0.15, cave, 0.055, 0.2, 0.1); put(LE + 0.10, rustle(0.55, 700, 4600), 0.15); [put(LE + a, scrape(b, 240, 1500) * env(int(b * SR), 0.06, 0.10)[:, None], 0.055, 0.1) for a, b in ((0.55, 0.42), (1.45, 0.45), (1.85, 0.22))]; put(LE + 0.74, rustle(0.62, 380, 2600), 0.17, 0.35); put(LE + 1.22, lowpass(stone(0.5, 90), 900), 0.12, 0.4); whoosh(LE + 0.55, 1.25, 90, 1500, 0.5, 0.18, (-0.3, 0.5))
    # 9 along a table
    whoosh(WO - 0.24, 0.50, 200, 5200, 0.5, 0.56, (-0.9, 0.9)); room = lambda d: noise(d, 110, 520) * slowly(int(d * SR), 1.4, 0.5)[:, None]; bed(WO + 0.1, SE - 0.3, room, 0.028, 0.2, 0.2); put(WO + 0.03, stone(0.7, 120), 0.20); put(PUSH - 0.03, stone(0.8, 95), 0.24, -0.3); put(PUSH, rolling(CATCH - PUSH, 11.0), 0.36); [put(PUSH + a, metal(f, 0.5, 1, 0.12, 0.5), 0.060, p_) for a, f, p_ in ((0.42, 2350, -0.4), (0.47, 3010, -0.3), (0.86, 2620, 0.2), (0.90, 3380, 0.3))]; whoosh(PUSH + 0.35, 1.5, 100, 1700, 0.5, 0.20, (-0.4, 0.5)); put(CATCH - 0.02, stone(1.0, 88), 0.44, 0.1); put(CATCH, rustle(0.22, 500, 3000), 0.18); put(CATCH + 0.10, metal(2100, 0.4, 1, 0.2, 0.4), 0.035, 0.5)
    # 10 through the roll, out over the earth; it unrolls from Bethlehem to New York
    whoosh(SE - 0.52, 0.95, 90, 2600, 0.60, 0.62); bed(SE + 0.2, MS - 0.1, wind, 0.085, 0.3, 0.1); whoosh(SE + 0.30, 2.9, 80, 2300, 0.55, 0.40, (0.5, -0.6)); put(SE + 0.15, rolling(MS - SE - 0.25, 15.0, 60, 480, 1.15), 0.20)
    for i in range(22): put(SE + 0.3 + 0.128 * i, rustle(0.12, 500, 3600), 0.065, 0.3 * np.sin(i))
    # 11 the press; a pencil; four scrolls
    FO, DL, OL = M["four"], M["dollars"], M["older"]; whoosh(MS - 0.24, 0.50, 180, 5400, 0.5, 0.56, (0.2, -0.2)); bed(MS - 0.05, MS + 0.95, lambda d: noise(d, 60, 300) + 0.4 * noise(d, 900, 2600), 0.15, 0.08, 0.15)
    for i, t in enumerate(CLACK): put(t, knock(rng.uniform(900, 1500), 0.10, 1.0) + 0.0, 0.10 + 0.0055 * i, -0.2 if i % 2 else 0.2); (put(t, stone(0.6, 84), 0.05 + 0.006 * i) if i % 2 == 0 or i > 24 else None)
    put(MS + 0.10, paper(1.0, 1400, 9000), 0.085); put(MS + 1.05, stone(1.1, 64), 0.40); put(MS + 1.05, metal(240, 0.8, 1, 0.5, 0.8), 0.11); put(MS + 1.17, pencil(0.68), 0.21, 0.1); whoosh(ROLLS[0] - 0.25, 1.0, 90, 1500, 0.35, 0.16)
    for i, t in enumerate(ROLLS): put(t, rolling(0.84, 6.0, 60 + 8 * i, 520 + 40 * i, 2.2), 0.25, (-0.5, 0.5, -0.4, 0.4)[i]); put(t + 0.42, stone(1.1, (55, 62, 68, 74)[i]), 0.15); put(t + 0.80, stone(0.7, 100), 0.10)
    whoosh(DL - 0.20, 1.2, 100, 2400, 0.4, 0.28, (-0.3, 0.3)); put(DL + 0.02, metal(2093, 1.6, 1, 0, 0.4), 0.050, 0.2); put(DL + 0.09, metal(2637, 1.5, 1, 0, 0.3), 0.044, -0.2); whoosh(OL - 0.95, 0.75, 90, 1500, 0.7, 0.18)
    # 12 the page is turned; ten lamps; letters under way
    put(OL - 0.30, paper(0.78), 0.40); whoosh(OL - 0.28, 0.80, 160, 3000, 0.5, 0.34, (0.7, -0.7)); put(OL + 0.42, stone(0.7, 78), 0.16); SA, LI, BE, GR, FL, WD, FV, IN, EM = (M[k] for k in ("same", "line", "beside", "grass", "flower", "word", "forever", "informative", "empires")); bed(OL + 0.2, LI, lambda d: noise(d, 60, 260), 0.036, 0.4, 0.5); whoosh(OL + 0.42, 2.3, 80, 2200, 0.55, 0.40, (0.0, 0.0))
    [(put(t, flare(0.9, 0.5), 0.24, 0.5 * (-1) ** i), put(t, knock(2300, 0.05, 0.4), 0.05, 0.5 * (-1) ** i)) for i, t in enumerate(LAMPS)]; bed(LAMPS[-1], LI - 0.3, fire, 0.030, 0.5, 0.4); put(LEAVE[0] - 0.25, shimmer(1.7, 1700, 8200, 110), 0.090)
    for i, t in enumerate(LEAVE): pan = 0.7 * np.sin(i * 1.9); whoosh(t + 0.30, 1.0, 300, 3000, 0.72, 0.050, (pan, -0.4 * pan)); put(t + 1.42, knock(rng.uniform(1700, 2500), 0.08, 0.7), 0.14, 0.4 - 0.045 * i); put(t + 1.42, stone(0.35, 130), 0.10, 0.4 - 0.045 * i)
    # 13 down to the missing line; grass; a flower
    whoosh(LI - 0.88, 1.15, 90, 2600, 0.6, 0.34, (0.3, -0.2)); put(LI - 0.10, shimmer(3.0, 2200, 8800, 84), 0.045); whoosh(LI + 1.05, 0.95, 90, 1300, 0.5, 0.15, (0.5, -0.5)); whoosh(BE + 0.35, 1.3, 90, 1500, 0.5, 0.16, (-0.4, 0.4)); bed(GR - 0.9, WD - 0.9, lambda d: birds(d, 11), 0.022, 0.4, 0.5); bed(GR - 0.9, WD - 0.4, lambda d: noise(d, 160, 700) * slowly(int(d * SR), 1.1, 0.3)[:, None], 0.030, 0.4, 0.4)
    [put(GR - 0.95 + 0.115 * i, rustle(0.22, 2200, 9000), 0.055 + 0.002 * i, 0.6 * np.sin(2.3 * i)) for i in range(11)]; [put(GR + 0.55 + 0.10 * i, rustle(0.20, 1500, 7000), 0.070, 0.6 * np.sin(1.7 * i)) for i in range(10)]; put(FL - 0.75, shimmer(0.8, 2600, 8000, 30), 0.040); [put(FL + 0.66 + 0.075 * i, rustle(0.10, 900, 4200), 0.060, 0.5 * np.sin(i)) for i in range(15)]
    # 14 wind takes the grass; the letters get up
    whoosh(WD - 1.15, 1.9, 130, 3600, 0.62, 0.66, (-0.9, 0.9)); put(WD - 1.0, rustle(1.5, 1200, 8000), 0.24); bed(WD - 0.6, EM - 0.3, wind, 0.060, 0.5, 0.3)
    for j, t in enumerate(RISE): put(t + 0.03, scrape(0.20, 260, 2000) * env(int(0.20 * SR), 0.05, 0.08)[:, None], 0.075, 0.5 - 0.05 * j); put(t + 0.20, stone(0.8, 84 + 2 * j), 0.19, 0.5 - 0.05 * j); put(t + 0.20, metal((587, 740, 880, 1175)[j % 4], 1.1, 1, 0.04, 0.3), 0.030, 0.5 - 0.05 * j)
    boom(FV, 0.34, 2); put(FV, shimmer(1.8, 1500, 8800, 110), 0.095); whoosh(FV - 0.5, 1.6, 90, 1900, 0.45, 0.28)
    # 15 sand; the earth is a stone; days and nights
    whoosh(EM - 0.85, 1.65, 220, 7000, 0.55, 0.62, (-0.7, 0.7)); put(EM - 0.6, noise(1.2, 2600, 10000) * env(int(1.2 * SR), 0.5, 0.6)[:, None], 0.055); CA = M["came"]; bed(EM + 0.1, FREE, wind, 0.060, 0.4, 0.02); put(EM + 0.05, sound("deep-rumble", 0, 2.4, 0.7), 0.50); whoosh(EM + 0.35, 2.4, 70, 1600, 0.5, 0.24)
    for a, b in NIGHTS: whoosh(a - 0.30, 0.55 + b - a, 70, 1300, 0.5, 0.42, (0.6, -0.6)); boom(a, 0.16, 2)
    # 16 a hand; the arm goes back, and
    put(CA + 0.05, bleat(355, 0.42), 0.040, 0.7); put(TAKE - 0.42, rustle(0.40, 500, 3400), 0.15, 0.4); put(TAKE - 0.03, scrape(0.20, 500, 4200) * env(int(0.20 * SR), 0.01, 0.12)[:, None], 0.26, 0.2); put(TAKE, crumbs(0.45, 16), 0.14, 0.2); whoosh(TAKE + 0.02, 0.95, 110, 1900, 0.5, 0.28, (0.3, 0.0)); put(SEEN + 0.30, rustle(0.55, 400, 2800), 0.14, 0.5); whoosh(SEEN + 0.30, 0.70, 90, 1300, 0.5, 0.22, (0.0, 0.7)); whoosh(BACK - 0.02, FREE - BACK + 0.10, 160, 6200, 0.84, 1.05, (0.8, 0.0)); put(BACK + 0.05, rustle(0.34, 400, 4200), 0.24, 0.4)
    # 17 again: time stands still
    boom(FREE, 0.46, 3); put(FREE, stone(1.0, 58), 0.24); whoosh(FREE + 0.10, 1.05, 60, 1000, 0.45, 0.34, (-0.7, 0.7)); put(FREE + 0.05, metal(1320, 1.1, 1, 0, 0.0), 0.016); whoosh(DUR - 0.45, 0.47, 100, 2600, 0.95, 0.34)
    a = curve((M["closes"] - 0.10, 0), (M["closes"] + 0.30, 0.55), (M["closes"] + 1.5, 1.0), (M["dark"] + 0.9, 1.0), (DUR + 5, 1.0))[:, None]; out += outside * (1 - a) + lowpass(outside, 330, 2) * 1.35 * a          # behind the clay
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
    # quiet scenes come nearer, loud ones step back a little: a slow hand on the fader, never a jump. The blow on the jar stays the loudest moment of the film
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); alone = 1 - np.maximum(window(M["stop"], M["first"], 0.05, 0.5), window(FREE, DUR - 0.6, 0.05, 0.3))[:N]; score = score * (((0.080 / level) ** 0.42).clip(0.45, 2.4) * alone + 1.0 * (1 - alone))[:, None] * 1.45; level = around(fx, 3.0); fx = fx * ((0.055 / level) ** 0.25).clip(0.6, 1.7)[:, None] * 1.10
    blow = 1 + 0.55 * window(HIT - 0.001, HIT + 0.55, 0.001, 0.8)[:N, None]; score, fx = score * blow, fx * blow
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
