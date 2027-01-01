"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

35 bars of four beats, in D minor. The giant has a tune of his own, in the low brass: D D Eb D, F Eb D. At "the giant got smaller" the same tune is played by a
celesta. Six blows for six cubits (the last one, the span, is lighter), four notes for "four". Twice the music is really silent: before the jar breaks, and when
he has fallen. At "God" the piece is in D major, for the first time. The narrator is never covered: the music bows slowly, it does not jump.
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
assert BARS == 35 and abs(DUR / BEAT - 4 * BARS) < 2e-2
N = round(DUR * SR)
ease = lambda x: x * x * (3 - 2 * x)

# ---- moments that the pictures set (lens/fight.h, journey.h, cave.h, shreds.h, fit.h)
HIT = M["hit"]                                                 # the stone strikes the giant; the world is slow until BACK1
BACK1 = HIT + 0.72
SLAM = [M["most"] + 0.62 + (M["span"] + 0.10 - M["most"] - 0.62) * (i / 5) ** 0.94 for i in range(6)]        # the blocks come down
UP = M["lost"] - 0.25                                          # straight up into the sky
SUNS = [M["then"] + d for d in (-0.17, 0.25, 0.74)] + [M["y47"] + 0.50]                                       # a new day; the last one is 1947
GATE = M["less"] + 0.34                                        # through the middle of the year
LEFT = M["throws"] + 0.55                                      # the stone leaves the shepherd's hand
IN = M["into"]                                                 # through the hole
BREAK = M["breaks"]                                            # the wall of the jar bursts; the world is slow until BREAK + 1.45
LIGHTS = [M["hunt"] + 0.28] + [M["eleven"] - 0.10 + 0.085 * i for i in range(10)]                            # eleven caves
FOUR = M["four"] + 0.03                                        # two cubits are knocked out
LAND = FOUR + 0.81                                             # what stood on them lands
DIFF = [M["letter"], M["spelling"], M["aword"]]
STEPS = [t for t in (M["falls"] + 0.2 + (n - 0.08) / (2 * 1.30 / 1.62) for n in range(-20, 1)) if M["and2"] - 0.2 < t < M["every"]]        # the giant walks
RUNS = [t for t in (M["every"] + 0.05 + 0.183 * n for n in range(40)) if t < M["loose"] - 0.45]              # the boy runs
SPIN = [t for t in (M["every"] + 0.10 + 2 * np.pi / 15.5 * n for n in range(20)) if t < M["loose"] - 0.25]   # the sling goes round
LET = M["loose"] - 0.42 + 0.786                                # his stone leaves it, slowly
PAST = LET + 0.71                                              # and flies past us
STRUCK = M["falls"] + 0.05
DOWN = M["down"]
SUN = M["god"] + 0.72                                          # the sun stands over the edge of the Earth
COMES, COVERS = DUR - 0.98, DUR - 0.32                         # the stone before the sun; it covers everything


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
HARMONY = [(0, "Dm"), (HIT, "Bb"), (BACK1, "F"), (M["notd"], "Gm"), (M["this1"], "A"), (M["most"], "Dm"), (SLAM[2], "Bb"), (SLAM[5], "C"), (M["three"], "F"), (UP, "C"), (M["lost"], "Bb"), (M["lost"] + 1.2, "F"), (M["gone"], "Gm"), (M["nobody"], "A"), (M["then"], "Dm"), (SUNS[3], "Bb"), (GATE, "F"), (GATE + 1.15, "C"), (M["another"] + 0.02, "Dm"), (LEFT, "Gm"), (IN, "Dm"),
           (BREAK, "Dm"), (BREAK + 1.25, "Bb"), (M["scrolls"], "F"), (M["older"], "Bb"), (M["older"] + B2, "C"), (M["older"] + 2 * B2, "A"), (M["hunt"], "Dm"), (M["eleven"] - 0.10, "Bb"), (M["texts"], "Gm"), (M["texts"] + B2, "A"), (M["cave4"], "Dm"), (M["cave4"] + B2, "Bb"), (M["thousands"], "F"), (M["onone"], "C"), (M["stands"], "Dm"), (M["notsix"], "Gm"), (M["notsix"] + B2, "A"),
           (FOUR, "Bb"), (LAND, "F"), (M["changed"], "Gm"), (M["changed"] + B2, "A"), (M["test"], "Dm"), (M["copying"], "Bb"), (M["copying"] + B2, "F"), (M["differ"], "C"), (M["differ"] + B2 + 0.5, "A"), (M["tiny"], "Dm"), (DIFF[0], "Bb"), (DIFF[1], "Gm"), (DIFF[2], "C"), (M["same"], "F"), (M["same"] + B2, "C"), (M["and2"], "Dm"), (M["threeor"], "Bb"), (M["threeor"] + 1.0, "C"),
           (M["every"], "Dm"), (M["boy"], "Bb"), (M["stone2"], "C"), (M["loose"] - 0.42, "A"), (M["loose"] + 0.02, "Dm"), (STRUCK, "Gm"), (DOWN, "Dm"), (M["smaller"], "Bb"), (M["smaller"] + B2, "Gm"), (M["god"] - 0.85, "A"), (M["god"] + 0.11, "D"), (SUN, "G"), (SUN + 0.9, "D"), (M["informative"], "G"), (M["informative"] + B2, "D"), (COMES, "Gm"), (COVERS, "A")]
assert all(a < b for (a, _), (b, _) in zip(HARMONY, HARMONY[1:])), [(a, b) for a, b in zip(HARMONY, HARMONY[1:]) if a[0] >= b[0]]
D_MINOR, D_HARM, D_MAJOR, OLD = (2, 4, 5, 7, 9, 10, 0), (2, 4, 5, 7, 9, 10, 1), (2, 4, 6, 7, 9, 11, 1), (2, 3, 6, 7, 9, 10, 0)


def harmony(t):
    """Which harmony is on at second t: its root, minor or not, and when it ends."""
    k = max(i for i, (a, _) in enumerate(HARMONY) if a <= t % DUR + 1e-3); name = HARMONY[k][1]; return KEY[name.rstrip("m")], name.endswith("m"), HARMONY[k + 1][0] if k + 1 < len(HARMONY) else DUR


def tones(t, low=48):
    """Root, third, fifth at second t, as piano keys from `low` upward."""
    r, minor, _ = harmony(t); k = low + (r - low) % 12; return k, k + (3 if minor else 4), k + 7


def music():
    names = "cello viola violins pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp piano ney reed sorna oud santur timpani taiko bells celesta glock woodblock flute trumpet melodic_tom marimba".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), slow2=Part("slow_strings"), piano2=Part("piano"), horns2=Part("horns"), oohs2=Part("oohs"), shout=Part("choir"))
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
    def shout(t, v=112, d=0.16): [p["shout"].note(k, t, d, v) for k in tones(t + 0.02, 50)]; [p["shout"].note(k, t, d, v * .9) for k in tones(t + 0.02, 62)[:2]]

    ND, T1, MO, TH, LO, GO, NO, TN, LE, AN = (M[k] for k in ("notd", "this1", "most", "three", "lost", "gone", "nobody", "then", "less", "another")); SO, SC, OL, HU, EL, TX, C4, TO, ON, ST, NS = (M[k] for k in ("something", "scrolls", "older", "hunt", "eleven", "texts", "cave4", "thousands", "onone", "stands", "notsix"))
    CH, TE, CO, DI, TI, SA, A2, TR, EV, BO, S2, LS, SM, GD, INF = (M[k] for k in ("changed", "test", "copying", "differ", "tiny", "same", "and2", "threeor", "every", "boy", "stone2", "loose", "smaller", "god", "informative"))
    # 1 the engine: sixteenths of the low strings; how loud they are, scene by scene
    loud = curve((0, 108), (HIT - 0.05, 122), (HIT, 0), (MO - 0.05, 0), (MO + 0.1, 74), (SLAM[5], 96), (TH, 78), (UP, 88), (LO - 0.02, 110), (LO + 0.05, 0), (TN + 0.1, 0), (TN + 0.4, 58), (SUNS[3] - 0.05, 112), (SUNS[3], 104), (GATE, 112), (AN - 0.05, 104), (AN + 0.1, 72), (LEFT, 84), (IN - 0.10, 120), (IN - 0.04, 0), (HU, 0), (HU + 0.3, 58), (EL, 66), (TX, 78), (C4 - 0.12, 112), (C4 - 0.05, 0),
                 (ST - 0.1, 0), (ST + 0.1, 44), (NS, 58), (FOUR - 0.30, 116), (FOUR - 0.22, 0), (CO - 0.1, 0), (CO + 0.2, 62), (DI, 84), (DI + 1.7, 92), (TI - 0.25, 0), (A2, 0), (A2 + 0.2, 56), (TR, 66), (EV - 0.05, 92), (EV, 108), (S2, 114), (LS - 0.47, 124), (LS - 0.40, 0), (GD - 1.35, 0), (GD - 0.9, 60), (GD + 0.02, 118), (GD + 0.09, 0), (SUN - 0.02, 0), (SUN + 0.02, 70), (SUN + 1.2, 40), (INF - 0.3, 0), (COMES, 0), (COMES + 0.2, 48), (DUR, 112), (DUR + 5, 112))
    for h in range(16 * BARS):
        t = h * BEAT / 4; i = h % 16; v = loud[int(t * SR)]
        if v < 14: continue
        r, th, f = tones(t + 0.03, 38); R, TH_, F_ = tones(t + 0.03, 57); v *= (1.14 if i % 8 == 0 else 1.0 if i % 4 == 0 else 0.74) * rng.uniform(0.95, 1.05); e = rng.uniform(0, 0.005)
        low = (r, r, r + 12, r, r, r + 12, r, th + 12, r, r, r + 12, r, f, r + 12, th + 12, r + 12)[i]; high = (R, F_, R + 12, F_, TH_ + 12, F_, R + 12, F_, R, F_, R + 12, F_, TH_ + 12, R + 12, F_, TH_)[i]
        p["cello"].note(low, t + e, BEAT * 0.22, v)
        if v > 60: p["viola"].note(high, t + e, BEAT * 0.21, v * 0.74)
        if v > 92 and i % 2 == 0: p["violins"].note(high + 12, t + e, BEAT * 0.30, v * 0.50)
    # 2 long strings under everything: one harmony grows out of the other
    sw = ((0, 104), (HIT - 0.03, 124), (HIT, 110), (HIT + 0.9, 62), (ND - 0.2, 84), (ND, 46), (T1, 58), (MO - 0.05, 96), (MO, 70), (SLAM[5], 92), (TH, 108), (UP, 96), (LO, 118), (LO + 0.8, 62), (GO, 54), (NO, 34), (TN, 40), (SUNS[3] - 0.03, 118), (SUNS[3], 108), (GATE, 116), (AN, 96), (AN + 0.3, 58), (LEFT, 66), (IN - 0.06, 124), (IN - 0.02, 6), (BREAK - 0.02, 6), (BREAK, 120), (BREAK + 0.9, 70), (SC - 0.2, 88), (SC, 72), (OL, 86), (OL + 2.4, 112), (HU, 44), (EL, 56), (TX, 70), (C4 - 0.05, 120),
          (C4, 40), (TO, 60), (ON, 50), (ST, 56), (NS, 52), (FOUR - 0.25, 120), (FOUR - 0.20, 6), (FOUR - 0.01, 6), (FOUR, 112), (LAND, 92), (CH - 0.2, 60), (CH, 26), (TE, 32), (CO, 66), (DI, 88), (TI - 0.2, 60), (TI, 24), (SA - 0.05, 44), (SA, 92), (SA + 1.2, 116), (A2, 50), (TR, 66), (EV, 92), (LS - 0.45, 122), (LS - 0.38, 8), (LS, 14), (STRUCK, 40), (DOWN - 0.03, 110), (DOWN, 30), (DOWN + 0.5, 4), (SM - 0.25, 4), (SM, 44), (GD - 1.0, 52), (GD + 0.05, 120), (GD + 0.11, 112), (SUN, 127), (SUN + 1.0, 104), (INF, 56), (COMES, 50), (DUR - 0.02, 118), (DUR + TAIL, 110))
    for n in ("slow_strings", "slow2", "bass", "strings"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[n].swell(a, b, x, y)
    full = ((0, ND), (SLAM[5], GO), (SUNS[3], AN), (BREAK, SC), (OL, HU), (FOUR, CH), (CO, TI), (SA, A2), (EV, LS - 0.42), (GD, INF)); silent = ((IN - 0.02, BREAK), (FOUR - 0.20, FOUR), (DOWN + 0.35, SM - 0.25))
    for i, (a, _) in enumerate(HARMONY):
        e = HARMONY[i + 1][0] if i + 1 < len(HARMONY) else DUR
        for s0, s1 in silent:
            if s0 <= a < s1: a = s1
            elif a < s0 < e: e = s0
        if e - a < 0.12: continue
        d = e - a + 0.05; r, th, f = tones(a + 0.03, 50); [p["slow_strings"].note(k, a, d, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, d, 66) for k in (th + 12, f + 12)]; p["bass"].note(tones(a + 0.03, 26)[0], a, d, 86)
        if inside(a + 0.05, *full): [p["strings"].note(k, a, d, 72) for k in (r + 12, th + 12, f + 12, r + 24)]

    # 3 the stone is in the air; it strikes, and the world is slow
    all_of(0.0, 0.5, 112); p["tuba"].note(26, 0.0, 0.9, 112); drum(0.0, 124); [drum(x, v) for x, v in ((BEAT * .5, 70), (BEAT * .75, 84), (BEAT, 112), (BEAT * 1.5, 92), (BEAT * 1.75, 104), (BEAT * 1.875, 112))]; tune(p["horns"], "A3:.5 D4:.5 Eb4:.5 D4:.5", 0.0, 108); tune(p["trombones"], "A2:.5 D3:.5 Eb3:.5 D3:.5", 0.0, 96); run(HIT - 0.62, HIT - 0.01, 57, 93, ("violins", "harp", "viola"), 60, 122, OLD); roll(HIT - 0.55, HIT, 40, 124)
    all_of(HIT, 1.3, 127); p["tuba"].note(34, HIT, 1.5, 127); p["tuba"].note(22, HIT, 1.5, 110); drum(HIT, 127); drum(HIT + 0.07, 116); held("bells", (58, 65, 70), HIT, HIT + 2.2, 88); held("piano2", (22, 34, 46), HIT, HIT + 2.0, 116); held("choir", (58, 62, 65, 70), HIT, ND - 0.05, 112); p["choir"].swell(0, HIT - 0.02, 40, 100).swell(HIT - 0.02, HIT, 100, 127).swell(HIT, HIT + 0.8, 127, 66).swell(HIT + 0.8, ND - 0.06, 66, 112)
    held("violins", (86, 93), HIT + 0.12, BACK1, 40); [(p["celesta"].note(k, HIT + 0.16 + 0.085 * j, 0.5, 58 - 1.2 * j), p["glock"].note(k + 12, HIT + 0.20 + 0.085 * j, 0.4, 30)) for j, k in enumerate((98, 93, 89, 94, 86, 89, 82, 86, 77, 81, 74, 77, 70))]; drum(BACK1, 80); run(ND - 0.34, ND, 50, 86, ("harp", "violins"), 40, 82)
    # 4 the boy; and the stone in the dust
    [p["harp"].note(k, ND + 0.02 + BEAT / 2 * j, 0.9, 62 - 2 * j) for j, k in enumerate((43, 50, 55, 58, 62))]; tune(p["ney"], "D5:.5 C5:.25 Bb4:.25 A4:.5 G4:1.1", ND + 0.06, 74); tune(p["flute"], "D5:.5 C5:.25 Bb4:.25 A4:.5 G4:1.1", ND + 0.06, 40); held("oohs", (55, 58, 62), ND, T1, 52)
    held("tremolo", (57, 61, 64), T1, MO - 0.04, 74); p["tremolo"].swell(T1, MO - 0.04, 26, 112); p["cello2"].note(45, T1, MO - T1, 84); p["piano2"].note(33, T1 + 0.02, 1.0, 92); [p["bells"].note(k, T1 + 0.05, 1.2, 46) for k in (69,)]; tune(p["horns"], "A3:.5 Bb3:.25 A3:.9", T1 + 0.12, 62); roll(MO - 0.5, MO, 14, 96); run(MO - 0.30, MO, 45, 74, ("harp", "viola"), 40, 88, D_HARM)
    # 5 six blows, one for each cubit; the last one is only a span
    drum(MO, 104); p["tuba"].note(26, MO, 0.5, 100)
    for i, (t, k) in enumerate(zip(SLAM, (38, 41, 43, 45, 46, 48))):
        v = (104, 106, 108, 112, 116, 86)[i]; drum(t, v); p["tuba"].note(k - 12, t, 0.34, v); [p["trombones"].note(k + x, t, 0.34, v * .92) for x in (0, 7)]; [p["horns"].note(k + x, t, 0.30, v * .9) for x in (12, 19)]; shout(t, v * .92); [p["celesta"].note(k + 36, t + 0.03, 0.4, 40) for _ in (0,)]
    # almost three metres: they look up
    drum(TH, 114); all_of(TH, 1.0, 104); p["tuba"].note(29, TH, 1.1, 104); held("choir", (57, 60, 65, 69), TH, UP, 100); held("choir", (55, 60, 64, 67), UP, LO, 96); p["choir"].swell(SLAM[5], TH - 0.05, 60, 110).swell(TH, UP, 118, 84).swell(UP, LO, 84, 122).swell(LO, LO + 1.5, 112, 70).swell(GO, NO, 70, 24)
    tune(p["horns"], "C4:.5 F4:.5 A4:1.05", TH + 0.01, 104); tune(p["violins"], "C5:.5 F5:.5 A5:1.05", TH + 0.01, 90); run(UP, LO, 48, 96, ("violins", "harp", "viola"), 60, 112, (0, 2, 4, 5, 7, 9, 10)); roll(UP - 0.1, LO, 30, 112)
    # 6 the whole land: a light for every copy; and one after the other goes out
    all_of(LO, 0.8, 96); drum(LO, 106); held("choir", (58, 62, 65, 70), LO, LO + 1.2, 84); held("oohs", (57, 60, 65, 69), LO + 1.2, GO, 72); held("oohs", (55, 58, 62, 67), GO, NO, 60); [(p["celesta"].note(k, LO + 0.55 + 0.072 * j, 0.6, 46 + 1.0 * j), p["harp"].note(k - 12, LO + 0.55 + 0.072 * j, 0.6, 50)) for j, k in enumerate((70, 74, 77, 82, 74, 77, 82, 86, 77, 81, 84, 89, 81, 84, 89, 93))]
    tune(p["cello2"], "D4:1 C4:.5 Bb3:.5 | C4:.5 A3:.6", LO + 0.05, 92); tune(p["cello2"], "Bb3:.5 A3:.5 G3:.66 | A3:2.0", GO, 88); [(p["celesta"].note(k, GO + 0.05 + 0.105 * j, 0.6, 62 - 4 * j), p["harp"].note(k - 24, GO + 0.05 + 0.105 * j, 0.5, 52 - 3 * j)) for j, k in enumerate((94, 91, 86, 82, 79, 74, 70, 67, 62))]
    held("oohs", (45, 52), NO, TN, 44); p["violins"].note(88, NO + 0.2, TN - NO - 0.1, 24); p["piano2"].note(33, NO + 0.02, 1.2, 62)
    # 7 the years run: every new day is a stroke, and the last one is 1947
    for i, t in enumerate(SUNS[:3]): drum(t, 76 + 10 * i); p["timpani"].note(38, t, 0.5, 74 + 10 * i); held("trombones", (38, 45), t, t + 0.22, 60 + 12 * i); [p["harp"].note(k, t + 0.02 * j, 0.5, 52 + 4 * i) for j, k in enumerate((50, 57, 62, 65, 69, 74))]
    for j in range(40):
        t = TN + 0.08 + (SUNS[3] - TN - 0.10) * (j / 40) ** 0.80; p["woodblock"].note((76, 71)[j % 2], t, 0.05, 34 + 1.6 * j)
    held("tremolo", (57, 62, 65, 69), TN, SUNS[3] - 0.03, 84); p["tremolo"].swell(TN, SUNS[3] - 0.03, 12, 122); held("choir", (57, 62, 65), TN + 0.3, SUNS[3] - 0.02, 84); p["choir"].swell(TN, SUNS[3] - 0.02, 20, 120); run(SUNS[3] - 0.45, SUNS[3], 50, 89, ("violins", "harp", "viola"), 52, 116); roll(SUNS[3] - 0.6, SUNS[3], 24, 118)
    # 8 the flight: over the hills to the Dead Sea
    Y = SUNS[3]; all_of(Y, 1.0, 118); drum(Y, 124); p["tuba"].note(34, Y, 1.0, 114); held("bells", (58, 65), Y, Y + 1.5, 70); held("choir", (58, 62, 65, 70), Y, GATE, 104); held("choir", (57, 60, 65, 72), GATE, GATE + 1.15, 108); held("choir", (55, 60, 64, 67), GATE + 1.15, AN, 102); p["choir"].swell(Y, GATE, 116, 108).swell(GATE, GATE + 0.4, 124, 110).swell(GATE + 0.4, AN, 110, 112)
    t_ = "D4:.5 F4:.5 Bb4:.9"; [tune(p[w], t_, Y, v, up) for w, v, up in (("horns", 112, 0), ("horns2", 104, 0), ("violins", 96, 1), ("trumpet", 62, 0))]; t_ = "C5:.75 A4:.25 F5:.92 | E5:.5 D5:.5 C5:.8"; [tune(p[w], t_, GATE, v, up) for w, v, up in (("horns", 114, -1), ("horns2", 104, 0), ("violins", 98, 0), ("trumpet", 64, 0))]; drum(GATE, 120); all_of(GATE, 0.7, 104); drum(GATE + 1.15, 104)
    # 9 a shepherd: an oud, and two hands on a drum. He throws, and then there is nothing
    drum(AN + 0.02, 96); t_ = "D4:.5 Eb4:.25 D4:.25 F#4:.5 Eb4:.25 D4:.25 | A3:.0"; tune(p["oud"], "D4:.5 Eb4:.25 D4:.25 F#4:.5 Eb4:.25 D4:.33", AN + 0.02, 104); tune(p["santur"], "D4:.5 Eb4:.25 D4:.25 F#4:.5 Eb4:.25 D4:.33", AN + 0.02, 40, 1); tune(p["pizz"], "D3:.5 D3:.5 D3:.5 D3:.5", AN + 0.02, 78); held("oohs", (50, 57), AN, LEFT, 40)
    held("tremolo", (55, 58, 62, 67), LEFT, IN - 0.05, 100); held("tremolo", (74, 79), LEFT + 0.1, IN - 0.05, 84); p["tremolo"].swell(LEFT, IN - 0.05, 30, 127); roll(LEFT, IN - 0.05, 20, 124); run(LEFT + 0.1, IN - 0.04, 43, 91, ("violins", "harp", "viola"), 40, 122, D_MINOR); drum(LEFT, 104); held("trombones", (43, 50), LEFT, IN - 0.05, 88); p["trombones"].swell(LEFT, IN - 0.05, 60, 122).swell(IN, IN + 0.1, 122, 120)
    # 10 in the jar: hardly a sound. Something very high comes nearer, and stops
    p["piano2"].note(26, IN + 0.75, 2.4, 60); p["ney"].note("A4", IN + 1.05, 0.9, 34); held("tremolo", (88, 89), SO + 0.05, BREAK - 0.16, 92); p["tremolo"].swell(SO, BREAK - 0.16, 4, 104); held("tremolo", (81, 82), SO + 0.3, BREAK - 0.16, 80)
    # 11 it bursts: the loudest blow of the film; the world is slow
    all_of(BREAK, 1.5, 127); p["tuba"].note(26, BREAK, 2.0, 127); p["tuba"].note(38, BREAK, 1.2, 116); drum(BREAK, 127); drum(BREAK + 0.07, 120); drum(BREAK + 0.20, 84); held("bells", (50, 57, 62), BREAK, BREAK + 2.4, 92); held("piano2", (26, 33, 38), BREAK, BREAK + 2.4, 120); held("choir", (57, 62, 65, 69), BREAK, BREAK + 1.25, 116); held("choir", (58, 62, 65, 70), BREAK + 1.25, SC, 92); p["choir"].swell(BREAK - 0.02, BREAK, 20, 127).swell(BREAK, BREAK + 0.7, 127, 72).swell(BREAK + 0.7, SC - 0.05, 72, 112).swell(SC, OL, 64, 72)
    [(p["celesta"].note(k, BREAK + 0.14 + 0.095 * j, 0.6, 60 - 1.5 * j), p["harp"].note(k - 12, BREAK + 0.14 + 0.095 * j, 0.6, 46)) for j, k in enumerate((93, 89, 86, 88, 81, 84, 77, 81, 74, 77, 69, 72))]; drum(BREAK + 1.45, 84); run(SC - 0.42, SC, 53, 89, ("harp", "violins"), 40, 88, (0, 2, 4, 5, 7, 9, 10))
    # 12 a scroll rolls open: a thousand years of letters
    held("oohs", (53, 57, 60, 65), SC, OL, 74); held("choir", (53, 57, 60), SC, OL, 56); tune(p["cello2"], "A3:.7 C4:.5 F4:.95 | D4:.5 F4:.5 Bb4:1 | G4:.5 E4:.5 G4:1 | A4:.6 E4:.6", SC + 0.02, 98); tune(p["violins"], "-:2.15 | F5:1 D5:1 | E5:1 C5:1 | C#5:.6 A4:.6", SC + 0.02, 74); [p["harp"].note(k, SC + 0.04 + BEAT / 2 * j, 0.9, 60) for j, k in enumerate((41, 48, 53, 57, 46, 53, 58, 62, 48, 55, 60, 64, 45, 52, 57))]
    held("choir", (58, 62, 65), OL, OL + B2, 78); held("choir", (55, 60, 64), OL + B2, OL + 2 * B2, 84); held("choir", (57, 61, 64), OL + 2 * B2, HU, 88); p["choir"].swell(OL, HU, 78, 116); drum(OL, 86); all_of(OL, 1.0, 84, (("horns", 50, .9), ("strings", 62, 1.0))); tune(p["horns"], "Bb3:.5 D4:.5 F4:1 | E4:1 G4:1 | A4:1.2", OL, 88); roll(HU - 0.6, HU, 14, 88)
    # 13 the hunt: night, quiet steps; then eleven lights, and every one has its note
    drum(HU, 84); n = 0
    while HU + 0.1 + n * BEAT / 2 < TX - 0.05: t = HU + 0.1 + n * BEAT / 2; r, th, f = tones(t, 38); p["pizz"].note((r, f, r + 12, f, th + 12, f, r + 12, f)[n % 8], t, 0.2, 88 if n % 4 == 0 else 66); (p["woodblock"].note(76, t + BEAT / 4, 0.05, 32) if n % 2 else None); n += 1
    for i, (t, k) in enumerate(zip(LIGHTS, (74, 70, 74, 77, 79, 82, 84, 86, 89, 91, 94))): p["bells"].note(k, t, 1.4, 74); p["celesta"].note(k + 12, t, 0.8, 62); p["harp"].note(k - 12, t, 1.0, 76); p["marimba"].note(k - 12, t, 0.3, 60)
    held("oohs", (50, 57, 62), HU, EL - 0.1, 50); held("choir", (58, 62, 65, 70), EL - 0.1, TX, 72); p["choir"].swell(HU, EL, 30, 60).swell(EL, TX, 60, 92); tune(p["reed"], "A4:.5 F4:.5 E4:.5 D4:.9", HU + 0.45, 56)
    # the fountain of shreds
    drum(TX, 104); all_of(TX, 0.8, 90); held("tremolo", (62, 67, 70, 74), TX, TX + B2, 90); held("tremolo", (64, 69, 73, 76), TX + B2, C4 - 0.06, 100); p["tremolo"].swell(TX, C4 - 0.06, 50, 126)
    for j in range(4): run(TX + 0.5 * j, TX + 0.5 * j + 0.46, 55 + 2 * j, 79 + 3 * j, ("violins", "harp"), 44 + 8 * j, 76 + 9 * j, D_MINOR if j < 3 else D_HARM)
    held("choir", (55, 58, 62, 67), TX, TX + B2, 92); held("choir", (57, 61, 64, 69), TX + B2, C4 - 0.05, 100); p["choir"].swell(TX, C4 - 0.05, 84, 124); tune(p["horns"], "D4:1 G4:1 | A4:.5 Bb4:.5 C#5:.75", TX, 96); roll(C4 - 0.9, C4 - 0.05, 20, 118)
    # 14 cave four: a room full of pieces
    held("piano2", (26, 38), C4 + 0.02, C4 + 2.4, 92); drum(C4, 88); held("oohs", (50, 57, 62, 65), C4 + 0.1, C4 + B2, 56); held("oohs", (50, 58, 62, 65), C4 + B2, TO, 56); tune(p["ney"], "A4:.5 F4:.5 E4:.5 D4:1.3", C4 + 0.5, 56); [p["celesta"].note(k, C4 + 0.3 + BEAT / 2 * j, 0.9, 40 + (j % 3) * 4) for j, k in enumerate((81, 88, 86, 93, 89, 86, 94))]
    held("oohs", (53, 57, 60, 65), TO, ON, 72); [(p["harp"].note(k, TO - 0.25 + 0.040 * j, 1.0, 46 + 0.9 * j), p["celesta"].note(k + 12, TO - 0.25 + 0.040 * j, 0.5, 30 + 0.6 * j)) for j, k in enumerate(n for n in range(53, 94) if n % 12 in (0, 2, 5, 7, 9))]; p["violins"].note(84, TO, 1.1, 40); held("oohs", (52, 55, 60), ON, ST, 54)
    # he stands there, and his tune with him
    t_ = "D3:.5 D3:.25 Eb3:.25 D3:.5 F3:.5 Eb3:.5 D3:.85"; tune(p["trombones"], t_, ST, 72); tune(p["horns"], t_, ST, 68, 0); tune(p["tuba"], t_, ST, 74, -1); drum(ST, 76); drum(ST + BEAT, 58); held("choir", (50, 57), ST, NS, 50)
    held("tremolo", (55, 58, 62, 67), NS, NS + B2, 78); held("tremolo", (57, 61, 64, 69), NS + B2, FOUR - 0.22, 104); held("tremolo", (73, 81), NS + B2 + 0.3, FOUR - 0.22, 80); p["tremolo"].swell(NS, FOUR - 0.22, 26, 127); [drum(NS + BEAT * x, v) for x, v in ((0, 78), (1, 84), (2, 92), (2.5, 84), (3, 100), (3.25, 92), (3.5, 108))]; roll(NS + B2, FOUR - 0.22, 20, 124); run(FOUR - 0.75, FOUR - 0.21, 45, 93, ("violins", "harp", "viola"), 46, 122, D_HARM); held("trombones", (43, 50), NS, NS + B2, 60); held("trombones", (45, 52), NS + B2, FOUR - 0.22, 84)
    # 15 four: two blocks fly out, the rest comes down
    all_of(FOUR, 0.9, 126); drum(FOUR, 127); drum(FOUR + 0.06, 112); p["tuba"].note(34, FOUR, 1.0, 124); held("bells", (58, 65, 70), FOUR, FOUR + 2.0, 84); held("piano2", (22, 34), FOUR, FOUR + 2, 108); held("choir", (58, 62, 65, 70), FOUR, LAND, 112); held("choir", (57, 60, 65, 69), LAND, CH, 98); p["choir"].swell(NS, FOUR - 0.22, 50, 110).swell(FOUR - 0.02, FOUR, 110, 127).swell(FOUR, LAND, 124, 84).swell(LAND, CH - 0.1, 104, 40)
    for i, (t, k) in enumerate(zip((FOUR, FOUR + 0.40, LAND, LAND + 0.40), (62, 65, 69, 72))): e = 0.36 if i < 3 else 0.55; [p[w].note(k + up, t, e, v) for w, up, v in (("horns", 0, 112), ("horns2", -12, 104), ("trumpet", 0, 64), ("trombones", -12, 96), ("violins", 12, 92))]; drum(t, 104)
    drum(LAND, 118); shout(LAND, 108); p["tuba"].note(29, LAND, 0.7, 112)
    # 16 a question
    p["piano2"].note(31, CH + 0.05, 2.0, 74); held("oohs", (55, 62), CH + 0.1, CH + B2, 34); held("oohs", (57, 61), CH + B2, TE, 36); [p["piano"].note(k, CH + 0.30 + BEAT * j, 1.4, v) for j, (k, v) in enumerate(((70, 54), (69, 50), (67, 48), (64, 46)))]; p["violins"].note(86, CH + 0.3, TE - CH - 0.4, 22)
    # 17 the test: letters fall, more and more of them
    n = 0
    while TE + n * BEAT / 4 < TI - 0.35:
        t = TE + n * BEAT / 4; k = (t - TE) / (TI - TE); r, th, f = tones(t + 0.02, 62); u = (r, f, r + 12, th + 12, f, r + 12, f + 12, r + 12, th + 12, f, r + 12, f)[n % 12]
        if n % 4 == 0 or (k > 0.10 and n % 2 == 0) or k > 0.22: v = 40 + 52 * min(1, k * 1.6) - (14 if n % 4 else 0); p["marimba"].note(u, t, 0.2, v + 14); p["pizz"].note(u - 12, t, 0.15, v); (p["celesta"].note(u + 12, t, 0.3, v * .7) if n % 3 == 0 else None); (p["glock"].note(u + 24, t, 0.3, v * .32) if k > 0.3 and n % 5 == 0 else None)
        n += 1
    held("oohs", (50, 57, 62), TE, CO, 46); held("choir", (58, 62, 65), CO, CO + B2, 62); held("choir", (57, 60, 65), CO + B2, DI, 70); held("choir", (55, 60, 64, 67), DI, DI + B2 + 0.5, 80); held("choir", (57, 61, 64, 69), DI + B2 + 0.5, TI - 0.2, 76); p["choir"].swell(CO, DI, 50, 88).swell(DI, TI - 0.6, 92, 104).swell(TI - 0.6, TI, 104, 20)
    tune(p["cello2"], "F3:1 D4:1 | C4:1 A3:1.35", CO, 92); tune(p["horns"], "D4:1 F4:1 | A4:1 C5:1.3", CO, 82); tune(p["violins"], "E5:1 G5:1 | E5:.5 C#5:.9", DI + 0.02, 80); tune(p["horns"], "G4:1 C5:1 | A4:1.3", DI + 0.02, 84); drum(CO, 84); drum(DI, 104); all_of(DI, 0.9, 90)
    # 18 a letter, a spelling, a word: three small notes. And still
    p["piano2"].note(38, TI + 0.02, 1.4, 50); held("oohs", (50, 57), TI, DIFF[0], 34); [p["celesta"].note(k, TI + 0.12 + BEAT / 2 * j, 0.6, 36) for j, k in enumerate((86, 81, 77))]
    for t, k in zip(DIFF, (82, 79, 84)): p["bells"].note(k, t + 0.02, 0.9, 62); p["celesta"].note(k + 12, t + 0.02, 0.6, 58); p["pizz"].note(k - 24, t + 0.02, 0.3, 78); p["harp"].note(k - 12, t + 0.02, 0.9, 60)
    run(SA - 0.50, SA, 53, 84, ("harp", "violins"), 30, 84, (0, 2, 4, 5, 7, 9, 10)); all_of(SA, 1.1, 96); drum(SA, 92); p["tuba"].note(29, SA, 1.1, 92); held("choir", (57, 60, 65, 69), SA, SA + B2, 96); held("choir", (55, 60, 64, 72), SA + B2, A2 - 0.05, 98); p["choir"].swell(SA - 0.3, SA, 40, 104).swell(SA, A2 - 0.3, 104, 116).swell(A2 - 0.3, A2, 116, 50); t_ = "C4:.5 F4:.5 A4:1 | G4:.5 C5:.9"; [tune(p[w], t_, SA, v, up) for w, v, up in (("horns", 104, 0), ("violins", 92, 1), ("cello2", 96, -1), ("trumpet", 50, 0))]; held("bells", (65, 72), SA, SA + 1.6, 60)
    # 19 the last fight. He walks: a drum under every step, and his tune in bronze
    for i, t in enumerate(STEPS): drum(t, 104 + 3 * i); p["timpani"].note(38 if i % 2 == 0 else 33, t, 0.5, 96); p["tuba"].note(26, t, 0.28, 96 + 3 * i); shout(t, 78 + 6 * i, 0.12)
    t_ = "D3:.5 D3:.25 Eb3:.25 D3:.5 F3:.5 Eb3:.5 D3:.7"; tune(p["trombones"], t_, A2 + 0.08, 104); tune(p["horns"], t_, A2 + 0.08, 96); tune(p["horns2"], t_, A2 + 0.08, 92, 1); held("choir", (50, 57, 62), A2, TR, 74); held("choir", (58, 62, 65, 70), TR, TR + 1.0, 96); held("choir", (55, 60, 64, 67), TR + 1.0, EV - 0.03, 100); p["choir"].swell(A2, TR, 50, 84).swell(TR, EV - 0.03, 96, 122); held("trombones", (46, 53), TR, TR + 0.95, 92); held("trombones", (48, 55), TR + 1.0, EV - 0.05, 98); [p["harp"].note(k, TR + 0.03 * j, 1.0, 54) for j, k in enumerate((58, 62, 65, 70, 74, 77, 82, 86, 89, 94))]; run(EV - 0.35, EV, 50, 86, ("violins", "harp", "viola"), 56, 112, D_MINOR); roll(EV - 0.5, EV, 30, 116)
    # the boy: light, fast, and the whole orchestra runs with him
    CUT = LS - 0.42; all_of(EV, 0.5, 112); p["tuba"].note(26, EV, 0.5, 108); t_ = "A4:.5 D5:.5 F5:.66 | D5:.5 Bb4:.5 F5:.86 | E5:.5 G5:.5 C6:.35"; [tune(p[w], t_, EV, v, up) for w, v, up in (("violins", 108, 0), ("horns", 108, -1), ("horns2", 100, -1), ("trumpet", 68, 0), ("flute", 70, 0))]; held("choir", (57, 62, 65, 69), EV, BO, 92); held("choir", (58, 62, 65, 70), BO, S2, 100); held("choir", (60, 64, 67, 72), S2, CUT, 108); held("choir", (61, 64, 69, 73), CUT, LS - 0.03, 112); p["choir"].swell(EV, LS - 0.03, 100, 127)
    all_of(BO, 0.5, 104); all_of(S2, 0.5, 108); held("tremolo", (69, 73, 76, 81), CUT, LS - 0.03, 110); p["tremolo"].swell(S2, LS - 0.03, 60, 127); run(CUT - 0.1, LS - 0.03, 57, 97, ("violins", "harp", "viola"), 60, 124, D_HARM); roll(S2 + 0.3, LS - 0.03, 24, 126)
    # 20 slow: one high note, a heart. The stone leaves the sling
    p["violins"].note(93, LS + 0.02, STRUCK - LS - 0.06, 42); p["violins"].note(81, LS + 0.02, STRUCK - LS - 0.06, 30); [(p["piano2"].note(26, t, 0.5, v), p["timpani"].note(26, t, 0.3, v * .7)) for t, v in ((LS + 0.05, 84), (LS + 0.28, 66), (LS + 0.68, 88), (LS + 0.91, 70))]; [p["harp"].note(k, LET + 0.018 * j, 0.9, 50 + j) for j, k in enumerate(n for n in range(50, 95) if n % 12 in (2, 5, 9))]; held("oohs", (50, 57), LS, STRUCK - 0.03, 40)
    # struck: he sways
    p["tuba"].note(31, STRUCK, 0.5, 112); drum(STRUCK, 112); all_of(STRUCK, 0.35, 108, (("trombones", 43, 1.0), ("horns", 50, .95))); held("tremolo", (55, 58, 62, 67), STRUCK + 0.1, DOWN - 0.04, 92); p["tremolo"].swell(STRUCK, DOWN - 0.04, 36, 120); roll(STRUCK + 0.25, DOWN - 0.03, 20, 120); tune(p["trombones"], "G3:.5 F3:.5 Eb3:.5 D3:.55", STRUCK + 0.15, 100); tune(p["horns"], "G4:.5 F4:.5 Eb4:.5 D4:.55", STRUCK + 0.15, 84); run(DOWN - 0.5, DOWN, 86, 38, ("violins", "harp", "viola"), 90, 70)
    # he lies there. Nothing
    all_of(DOWN, 0.28, 122); p["tuba"].note(26, DOWN, 0.5, 127); drum(DOWN, 127); drum(DOWN + 0.05, 120); held("piano2", (26, 33, 38), DOWN, DOWN + 1.2, 118)
    # 21 the giant got smaller: the same tune, and a small box plays it
    t_ = "D5:.5 D5:.25 Eb5:.25 D5:.5 F5:.5 Eb5:.5 D5:.9"; tune(p["celesta"], t_, M["smaller"] + 0.50, 74); tune(p["glock"], t_, M["smaller"] + 0.50, 30, 1); tune(p["pizz"], "Bb3:1 F3:1 | G3:1 D3:.5", M["smaller"] + 0.50, 48); held("oohs", (50, 58, 62), SM, SM + B2, 40)
    # up, and up
    held("choir", (55, 58, 62), SM + B2, GD - 0.85, 70); held("choir", (57, 61, 64, 69), GD - 0.85, GD + 0.09, 96); p["choir"].swell(SM + B2, GD - 0.85, 20, 76).swell(GD - 0.85, GD + 0.09, 76, 127); held("tremolo", (57, 61, 64, 69), GD - 0.85, GD + 0.07, 100); p["tremolo"].swell(SM + B2, GD + 0.07, 10, 127); roll(GD - 0.95, GD + 0.08, 16, 127); run(GD - 0.75, GD + 0.10, 45, 98, ("violins", "harp", "viola"), 40, 124, D_HARM)
    # 22 God did not: for the first time in major
    g = GD + 0.11; all_of(g, 0.62, 122); p["tuba"].note(26, g, 0.7, 120); drum(g, 124); held("bells", (62, 69, 74), g, g + 2.6, 84); held("choir", (57, 62, 66, 69), g, SUN, 116); held("choir", (59, 62, 67, 71), SUN, SUN + 0.9, 124); held("choir", (57, 62, 66, 74), SUN + 0.9, INF, 112); p["choir"].swell(g, SUN, 120, 120).swell(SUN, SUN + 0.9, 127, 112).swell(SUN + 0.9, INF, 112, 60).swell(INF, COMES, 50, 40)
    t_ = "F#4:.5 A4:.52 | D5:1.5 B4:.3"; [tune(p[w], t_, g, v, up) for w, v, up in (("horns", 116, 0), ("horns2", 108, -1), ("violins", 104, 1), ("trumpet", 76, 0), ("trombones", 96, -1))]; all_of(SUN, 0.9, 118); drum(SUN, 122); p["tuba"].note(31, SUN, 0.9, 116); all_of(SUN + 0.9, 1.0, 96); p["tuba"].note(26, SUN + 0.9, 1.0, 100); drum(SUN + 0.9, 92); [(p["harp"].note(k, SUN + 0.022 * j, 1.8, 84 - j), p["celesta"].note(k + 12, SUN + 0.022 * j, 0.8, 50 - 0.5 * j)) for j, k in enumerate(n for n in range(50, 96) if n % 12 in (2, 7, 11))]; tune(p["horns"], "F#4:.5 A4:1.1", SUN + 0.92, 92); tune(p["violins"], "F#5:.5 A5:1.1", SUN + 0.92, 84)
    # 23 softly
    [p["harp"].note(k, INF + 0.10 + BEAT * 0.5 * j, 0.7, 60 - j) for j, k in enumerate((55, 62, 67, 71, 62, 57, 62, 66, 69))]; tune(p["flute"], "B4:1 D5:1 | F#5:.75 E5:.25 D5:1.2", INF + 0.06, 56); held("oohs", (55, 59, 62), INF, INF + B2, 54); held("oohs", (54, 57, 62), INF + B2, COMES, 54); p["cello2"].note(43, INF, B2, 60); p["cello2"].note(50, INF + B2, COMES - INF - B2, 60)
    # 24 the stone before the sun: and the circle closes
    held("tremolo", (55, 58, 62, 67), COMES, COVERS, 88); held("tremolo", (57, 61, 64, 69, 81), COVERS, DUR - 0.01, 104); p["tremolo"].swell(COMES, DUR - 0.01, 14, 127); roll(COMES + 0.15, DUR - 0.01, 14, 118); drum(COVERS, 104); p["tuba"].note(33, COVERS, 0.3, 100); [drum(DUR - BEAT * x, v) for x, v in ((.375, 92), (.25, 100), (.125, 110))]; run(DUR - 0.42, DUR - 0.005, 45, 86, ("violins", "harp", "viola"), 46, 118, D_HARM); held("trombones", (43, 50), COMES + 0.2, COVERS, 66); held("trombones", (45, 52), COVERS, DUR - 0.01, 96); p["trombones"].swell(COMES, DUR, 50, 120).swell(DUR, DUR + 0.1, 120, 120)
    # 25 war drums under the running scenes, and voices that answer them
    for a, b, pat, g_ in ((MO + 0.02, SLAM[0] - 0.1, (90, 0, 54, 72, 0, 54, 80, 50), .8), (SUNS[3], IN - 0.9, (110, 0, 58, 86, 0, 62, 98, 70), 1.0), (TX, C4 - 0.2, (96, 0, 50, 70, 0, 54, 80, 60), .85), (CO, TI - 0.6, (72, 0, 0, 52, 0, 0, 60, 0), .8), (EV, LS - 0.45, (118, 66, 84, 106, 62, 84, 114, 80), 1.0), (SUN, INF - 0.4, (100, 0, 50, 70, 0, 54, 76, 0), .9)):
        for h in range(int((b - a) / (BEAT / 2))): (drum(a + h * BEAT / 2, pat[h % 8] * g_) if pat[h % 8] and h else None)
    for a, b in ((SUNS[3], AN - 0.2), (EV, LS - 0.5)):
        for h in range(int((b - a) / (BEAT / 2))): (shout(a + h * BEAT / 2, 96, 0.13) if h % 8 in (3, 6) else None)
    for (a, b) in ((SUNS[3], AN), (SA, A2 - 0.2), (EV, LS - 0.5), (SUN, INF - 0.3)):
        for x in range(int((b - a) / BEAT)): p["timpani"].note(tones(a + x * BEAT + 0.03, 36)[0 if x % 4 != 3 else 2], a + x * BEAT, 0.5, 92 if x % 4 == 0 else 62)
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.90, cello2=.96, viola=.60, violins=.50, pizz=.84, slow_strings=.62, slow2=.50, strings=.44, tremolo=.36, bass=.84, horns=.72, horns2=.58, trombones=.60, tuba=.68, trumpet=.34, choir=.66, shout=.46, oohs=.60, oohs2=.5, harp=.70, piano=.60, piano2=.80, ney=.62, reed=.56, sorna=.20, oud=.78, santur=.42, timpani=.78, taiko=1.06, bells=.44, celesta=.62, glock=.24, woodblock=.40, flute=.50, melodic_tom=.40, marimba=.56)
    pan = dict(cello=.18, cello2=-.05, viola=-.3, violins=-.35, pizz=-.15, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, horns2=.25, trombones=.3, tuba=.2, trumpet=.2, choir=0, shout=0, oohs=0, oohs2=0, harp=-.35, piano=-.1, piano2=.05, ney=.1, reed=-.08, sorna=.15, oud=.3, santur=-.3, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3, woodblock=.35, flute=-.2, melodic_tom=.12, marimba=.25)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += hand_drums()
    # the real silences: the music stops, and only the room answers for a moment
    cut = 1 - np.maximum.reduce([window(IN - 0.03, BREAK - 0.02, 0.02, 0.015) * 0.55, window(FOUR - 0.19, FOUR - 0.01, 0.02, 0.01), window(DOWN + 0.55, M["smaller"] - 0.1, 0.30, 0.2) * 0.9])[:, None]; wet = reverb(dry * (0.25 + 0.75 * cut), 3.4, 1.0); m = min(len(wet), len(dry)); out = dry * cut; out[:m] = out[:m] * 0.80 + wet[:m] * 0.34 * (0.30 + 0.70 * cut[:m]); return circle(out)


def hand_drums():
    """Drums of skin: the flight, a shepherd, the last fight."""
    out = buf()
    for a, b, g, pat in ((SUNS[3], M["another"] - 0.05, 0.20, "D.tkD.t.D.tkDktk"), (M["another"] + 0.05, IN - 0.15, 0.27, "D.tkt.k.D.D.tktk"), (M["hunt"] + 0.3, M["cave4"] - 0.2, 0.11, "D..k..t.D..k.tk."), (M["every"], M["loose"] - 0.45, 0.28, "DktkDktkDktkDktk"), (COMES + 0.1, DUR - 0.02, 0.18, "D.t.D.t.DktkDktk")):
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


def scales(d, count, lo=900, hi=4200, first=0.0, lean=1.6, ring=0.16):
    """A coat of bronze comes apart: small plates that ring and touch each other."""
    out = np.zeros((int((d + 1.2) * SR), 2))
    for _ in range(count): x = rng.random() ** lean; f = lo * (hi / lo) ** rng.random(); q = secs(rng.uniform(0.10, 0.42)); place(out, sum(g * np.sin(2 * np.pi * f * m * q + m) for m, g in ((1, 1), (1.59, .55), (2.37, .35), (3.3, .18))) * np.exp(-q * rng.uniform(1 / ring, 3.5 / ring)) * np.minimum(1, q / 0.001), first + d * x, rng.uniform(0.10, 0.75) * (1 - 0.55 * x), rng.uniform(-0.9, 0.9))
    return out


def splash(size=1.0):
    """A foot in a brook."""
    t = secs(0.34); out = np.stack([bandpass(rng.standard_normal(len(t)), 500, 5200) for _ in range(2)], 1) * (np.minimum(1, t / 0.006) * np.exp(-t * 15))[:, None] * 0.7
    for _ in range(9): f = rng.uniform(500, 1700); q = secs(rng.uniform(0.02, 0.07)); place(out, np.sin(2 * np.pi * np.cumsum(f * (1 + 0.8 * q / q[-1])) / SR) * np.exp(-q * 40), rng.uniform(0.01, 0.22), rng.uniform(0.1, 0.4), rng.uniform(-0.6, 0.6))
    return size * out


def flutter(d, count=60, lo=500, hi=3600):
    """Shreds of leather in moving air."""
    out = np.zeros((int((d + 0.2) * SR), 2))
    for _ in range(count): q = secs(rng.uniform(0.03, 0.11)); place(out, bandpass(rng.standard_normal(len(q) + 400), lo * rng.uniform(0.7, 1.4), hi * rng.uniform(0.6, 1.2))[400:] * np.clip(np.sin(np.pi * q / q[-1]), 0, 1) ** 0.6 * (0.6 + 0.4 * np.sin(2 * np.pi * rng.uniform(28, 60) * q)), d * rng.random(), rng.uniform(0.15, 0.8), rng.uniform(-0.9, 0.9))
    return out


def effects():
    """Every sound belongs to something seen (lens/fight.h, journey.h, cave.h, unroll.h, shreds.h, fit.h)."""
    out = buf(); put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan)
    whoosh = lambda a, d, lo, hi, peak=0.6, g=0.3, pan=(0, 0): put(a, rush(d, lo, hi, peak, pan), g)
    def bed(a, b, x, g, rise=0.4, fall=0.4):
        if a - rise >= 0: put(a - rise, x(b + fall - a + rise) * env(int((b + fall - a + rise) * SR), rise, fall)[:, None], g)
        else: put(0.0, x(b + fall) * env(int((b + fall) * SR), 0.004, fall)[:, None], g)
    wind = lambda d: noise(d, 140, 900) * slowly(int(d * SR), 1.2, 0.3)[:, None] + noise(d, 900, 2600) * (slowly(int(d * SR), 1.9, 0.05) ** 2)[:, None] * 0.35
    corn = lambda d: noise(d, 1900, 8200) * (slowly(int(d * SR), 6, 0.12) ** 1.7)[:, None] * 0.8 + noise(d, 160, 700) * slowly(int(d * SR), 1.1, 0.3)[:, None]
    cave = lambda d: noise(d, 55, 240) * slowly(int(d * SR), 0.8, 0.5)[:, None]
    high = lambda d: noise(d, 300, 1500) * slowly(int(d * SR), 0.9, 0.4)[:, None] + noise(d, 45, 130) * 1.2
    boom = lambda t, g, k=1: put(t, sound(f"boom-{k}", 0, 2.4, 0.6), g); rumble = lambda t, g, d=2.4: put(t, sound("deep-rumble", 0, d, 0.7), g)
    ND, T1, MO, TH, LO, GO, NO, TN, LE, AN = (M[k] for k in ("notd", "this1", "most", "three", "lost", "gone", "nobody", "then", "less", "another")); SO, SC, OL, HU, EL, TX, C4, TO, ON, ST, NS = (M[k] for k in ("something", "scrolls", "older", "hunt", "eleven", "texts", "cave4", "thousands", "onone", "stands", "notsix"))
    CH, TE, CO, DI, TI, SA, A2, TR, EV, BO, S2, LS, SM, GD, INF = (M[k] for k in ("changed", "test", "copying", "differ", "tiny", "same", "and2", "threeor", "every", "boy", "stone2", "loose", "smaller", "god", "informative"))
    # 1 the stone over the corn: it turns, and the air with it; it strikes bronze
    boom(0.0, 0.26); whoosh(0.0, HIT + 0.04, 130, 4600, 0.93, 0.72, (-0.5, 0.0)); bed(0.0, HIT + 0.6, corn, 0.070, 0, 0.6); [whoosh(0.10 + 0.20 * i, 0.26, 160, 1100 + 140 * i, 0.5, 0.12 + 0.02 * i, (-0.5 + 0.1 * i, 0.1)) for i in range(5)]
    boom(HIT, 0.80, 1); boom(HIT + 0.01, 0.42, 3); put(HIT, stone(2.0, 58), 0.72); put(HIT, metal(196, 2.6, 1, 0.10, 1.0), 0.46); put(HIT + 0.003, metal(311, 2.0, 1, 0.16, 1.0), 0.34, -0.2); put(HIT + 0.01, metal(523, 1.6, 1, 0.14, 0.8), 0.20, 0.25); put(HIT, burst(0.5, 800, 9000, 12), 0.26); put(HIT + 0.02, scales(1.25, 190, 480, 2600, 0, 1.3, 0.30), 0.110); rumble(HIT + 0.05, 0.80); whoosh(HIT + 0.10, 1.35, 60, 1300, 0.35, 0.30, (-0.4, 0.4))
    put(BACK1 - 0.10, scales(0.75, 130, 1300, 5200, 0, 1.1, 0.12), 0.100); put(BACK1 + 0.02, crumbs(0.7, 26), 0.10); put(BACK1 + 0.10, stone(0.9, 120), 0.20, 0.3); put(BACK1 + 0.34, stone(0.6, 150), 0.12, 0.35)
    # 2 round to the boy; round to the stone in the dust
    whoosh(ND - 0.24, 0.50, 190, 5200, 0.5, 0.60, (-0.9, 0.9)); bed(ND + 0.1, T1, corn, 0.050, 0.1, 0.1); put(ND + 0.35, birds(1.0, 4), 0.022); put(ND + 0.20, rustle(0.35, 500, 3000), 0.090, -0.2); put(ND + 0.62, rustle(0.28, 400, 2600), 0.060, 0.1)
    whoosh(T1 - 0.24, 0.50, 190, 5200, 0.5, 0.60, (0.9, -0.9)); bed(T1 + 0.1, MO, wind, 0.055, 0.1, 0.1); put(T1 + 0.05, crumbs(0.7, 18), 0.080, 0.1); whoosh(T1 + 0.25, MO - T1 - 0.20, 60, 2200, 0.96, 0.46, (0.1, 0)); boom(MO - 0.02, 0.30, 2)
    # 3 six blows of stone on stone
    bed(MO + 0.1, UP, corn, 0.045, 0.3, 0.3); bed(MO + 0.1, UP, wind, 0.030, 0.3, 0.3)
    for i, t in enumerate(SLAM): g = (1, 1, 1, 1.05, 1.1, 0.72)[i]; whoosh(t - 0.36, 0.38, 120, 1900, 0.95, 0.30 * g, (0.2, 0.1)); put(t, stone(2.2, 47 + 3 * i), 0.62 * g, 0.15); put(t + 0.004, stone(1.0, 130), 0.30 * g, 0.1); put(t + 0.02, scrape(0.16, 200, 1500) * env(int(0.16 * SR), 0.01, 0.12)[:, None], 0.16 * g, 0.15); put(t + 0.03, crumbs(0.45, 16), 0.11, 0.2); boom(t, 0.13 * g, 1 + i % 3)
    put(M["span"] - 0.05, rustle(0.5, 400, 2600), 0.070, -0.4); whoosh(SLAM[5] + 0.35, 1.7, 80, 1100, 0.5, 0.17, (0.4, -0.3))
    # 4 straight up: the field, the valley, the land
    whoosh(UP - 0.15, 1.75, 90, 4200, 0.52, 0.78, (0.2, -0.2)); rumble(UP, 0.45); bed(UP + 0.7, TN, high, 0.050, 0.5, 0.5); put(LO + 0.55, shimmer(1.3, 1400, 6400, 70), 0.060)
    [put(GO + 0.02 + 0.085 * i + rng.uniform(0, .03), flare(0.6, 0.35)[::-1] if False else burst(0.22, 300, 2400, 18, 0.01), 0.035, rng.uniform(-0.8, 0.8)) for i in range(15)]; bed(NO, TN - 0.1, lambda d: noise(d, 40, 120), 0.060, 0.4, 0.4)
    # 5 the years: days race over the land, numbers of stone change
    for i, t in enumerate(SUNS): whoosh(t - 0.30, 0.48, 90, 1700 + 300 * i, 0.62, 0.30 + 0.05 * i, (0.7, -0.7)); put(t, stone(1.5, 54), 0.20 + 0.05 * i)
    for j in range(44): t = TN + 0.10 + (SUNS[3] - TN - 0.12) * (j / 44) ** 0.80; put(t, knock(rng.uniform(300, 620), 0.08, 1.0), 0.050 + 0.0030 * j, rng.uniform(-0.5, 0.5)); (put(t, stone(0.5, 92), 0.05 + 0.002 * j, rng.uniform(-0.4, 0.4)) if j % 2 == 0 else None)
    boom(SUNS[3], 0.52, 3); put(SUNS[3], stone(2.3, 44), 0.55); put(SUNS[3] + 0.03, crumbs(0.6, 30), 0.10); rumble(SUNS[3], 0.55)
    # 6 through the year, over the hills
    bed(SUNS[3] + 0.3, AN, wind, 0.105, 0.3, 0.05); whoosh(SUNS[3] + 0.25, GATE - SUNS[3] + 0.05, 110, 2600, 0.90, 0.42, (0.2, 0.0)); whoosh(GATE - 0.20, 0.62, 130, 5600, 0.34, 0.80, (0.0, 0.0)); put(GATE - 0.03, stone(1.6, 50), 0.26); whoosh(GATE + 0.42, 1.2, 110, 2300, 0.5, 0.34, (-0.5, 0.5)); whoosh(GATE + 1.10, 1.15, 110, 2900, 0.75, 0.38, (0.5, -0.4)); [whoosh(M["less"] + 0.05 + 0.24 * i, 0.30, 130, 700, 0.5, 0.10, (0.4, -0.1)) for i in range(10)]
    # 7 a cliff, a shepherd, a goat; he throws
    whoosh(AN - 0.26, 0.56, 190, 5400, 0.5, 0.66, (-0.9, 0.9)); bed(AN + 0.15, IN, wind, 0.060, 0.15, 0.02); put(AN + 0.22, bleat(372, 0.46), 0.060, -0.5); put(AN + 0.78, bleat(431, 0.34), 0.036, 0.6); put(AN + 0.30, rustle(0.45, 400, 2800), 0.10, 0.3); [whoosh(AN + 0.25 + 0.34 * i, 0.38, 90, 520, 0.5, 0.11, (-0.2, 0.2)) for i in range(4)]; whoosh(M["throws"] + 0.10, 0.55, 110, 1900, 0.5, 0.22, (0.4, -0.3)); whoosh(LEFT - 0.03, IN - LEFT + 0.06, 120, 5600, 0.95, 0.86, (-0.3, 0.0))
    # 8 the dark: the sound of the day is cut off. Drops. In a jar one hears the jar
    boom(IN - 0.02, 0.20, 2); bed(IN + 0.05, BREAK - 0.12, cave, 0.050, 0.05, 0.10); [put(t, drop(f, 1.0), g, p_) for t, f, g, p_ in ((IN + 0.55, 1240, 0.050, 0.5), (IN + 1.36, 980, 0.040, -0.6), (IN + 2.02, 1420, 0.030, 0.2))]; whoosh(IN + 0.10, 0.9, 80, 900, 0.3, 0.16, (-0.2, 0.3)); put(IN + 0.34, stone(0.8, 110), 0.13, 0.1); put(IN + 0.52, stone(0.5, 140), 0.07, 0.15); bed(M["into"] + 0.80, BREAK - 0.12, lambda d: noise(d, 165, 205) + 0.6 * noise(d, 330, 372), 0.060, 0.5, 0.08); whoosh(BREAK - 0.62, 0.46, 70, 1500, 0.97, 0.34, (0.1, 0.0))
    # 9 the jar
    boom(BREAK, 0.90, 1); boom(BREAK + 0.01, 0.55, 3); put(BREAK, clay(172, 1.2), 1.05); put(BREAK + 0.004, clay(286, 0.9), 0.80, -0.2); put(BREAK, stone(2.0, 58), 0.85); put(BREAK, sherds(0.55, 170), 0.46); put(BREAK + 0.02, burst(0.6, 900, 9000, 11), 0.26); rumble(BREAK + 0.1, 0.90, None); whoosh(BREAK + 0.12, 1.4, 60, 1500, 0.35, 0.34, (-0.5, 0.5)); [put(BREAK + 0.45 + 0.085 * i + rng.uniform(-0.03, 0.03), clay(rng.uniform(300, 900), 0.5, 1), 0.050, rng.uniform(-0.8, 0.8)) for i in range(12)]
    for i in range(54): x = rng.random(); t = BREAK + 1.42 + 0.72 * x ** 1.25; put(t, clay(rng.uniform(420, 1900), rng.uniform(0.12, 0.40), 1), 0.15 * (1 - 0.5 * x), rng.uniform(-0.85, 0.85)); (put(t, stone(0.5, rng.uniform(90, 170)), 0.08, rng.uniform(-0.6, 0.6)) if i % 3 == 0 else None)
    put(BREAK + 1.5, crumbs(0.9, 46), 0.11)
    # 10 leather rolls open
    whoosh(SC - 0.30, 0.95, 90, 1900, 0.5, 0.34, (-0.4, 0.5)); put(SC - 0.05, rolling(3.9, 10.5, 60, 460, 1.3), 0.30); [put(SC + 0.10 + 0.17 * i, scrape(0.15, 300, 1900) * env(int(0.15 * SR), 0.05, 0.08)[:, None], 0.055 * (1 - i / 30), 0.35 * np.sin(i)) for i in range(20)]; bed(SC + 0.2, HU - 0.1, lambda d: noise(d, 60, 260), 0.034, 0.3, 0.3); whoosh(OL + 0.20, 2.5, 80, 1700, 0.55, 0.26, (0.0, 0.0))
    # 11 night at the cliff; a light in every cave
    whoosh(HU - 0.18, 0.80, 90, 1900, 0.4, 0.30, (0.4, -0.3)); bed(HU + 0.1, C4 - 0.1, lambda d: noise(d, 120, 620) * slowly(int(d * SR), 1.3, 0.3)[:, None], 0.050, 0.3, 0.1); [(put(HU + 0.25 + 0.36 * i, tread(0.3), 0.14 - 0.012 * i, -0.3 + 0.1 * i)) for i in range(5)]; whoosh(HU + 1.0, 1.1, 90, 1500, 0.5, 0.20, (-0.4, 0.4))
    for i, t in enumerate(LIGHTS): put(t, flare(1.0 if i == 0 else 0.8, 0.5), 0.36 if i == 0 else 0.20, 0.0 if i == 0 else 0.55 * np.sin(2.1 * i)); put(t, stone(0.9, 62 + 3 * i), 0.16 if i == 0 else 0.09)
    boom(TX - 0.12, 0.26, 2); whoosh(TX - 0.30, C4 - TX + 0.30, 90, 3300, 0.80, 0.62, (-0.2, 0.1)); put(TX - 0.20, flutter(C4 - TX + 0.1, 210), 0.125); rumble(TX - 0.1, 0.36)
    # 12 cave four: pieces everywhere
    whoosh(C4 - 0.25, 0.70, 160, 5200, 0.42, 0.66, (0.5, -0.5)); bed(C4 + 0.2, FOUR - 0.25, cave, 0.055, 0.4, 0.05); put(C4 + 0.1, flutter(1.7, 90), 0.090); put(TO - 0.5, flutter(2.4, 70), 0.060); [whoosh(C4 + a, 0.55, 120, 1500, 0.5, 0.15, p_) for a, p_ in ((0.35, (-0.7, 0.3)), (0.80, (0.7, -0.2)), (1.35, (-0.5, 0.5)))]; put(TO - 0.30, shimmer(1.5, 1300, 7200, 100), 0.090); whoosh(TO - 0.35, 1.7, 80, 1600, 0.5, 0.22, (-0.8, 0.8)); whoosh(ON + 0.2, 1.1, 80, 1200, 0.6, 0.20); put(ST + 0.02, stone(1.2, 52), 0.16); put(ST + 0.05, scales(0.25, 9, 900, 2600), 0.060, 0.3)
    whoosh(FOUR - 0.46, 0.50, 120, 5200, 0.95, 0.66, (0.8, 0.0))
    # 13 the stone knocks out two cubits
    boom(FOUR, 0.78, 1); boom(FOUR + 0.01, 0.40, 3); put(FOUR, stone(2.2, 52), 0.90); put(FOUR + 0.003, knock(520, 0.25, 1.4), 0.60, -0.2); put(FOUR + 0.01, clay(140, 0.8), 0.55, -0.1); put(FOUR, burst(0.45, 600, 8000, 13), 0.24); put(FOUR + 0.10, metal(208, 2.2, 1, 0.12, 0.9), 0.34, 0.25); put(FOUR + 0.10, scales(1.1, 170, 560, 3000, 0, 1.3, 0.26), 0.105, 0.1); rumble(FOUR + 0.05, 0.70)
    [put(FOUR + 0.06 + 0.5 * rng.random(), stone(rng.uniform(0.4, 1.0), rng.uniform(90, 180)), 0.12, rng.uniform(-0.8, 0.1)) for _ in range(12)]; put(LAND, stone(2.3, 46), 0.72, -0.15); put(LAND + 0.01, stone(1.2, 110), 0.34, -0.15); put(LAND + 0.22, stone(1.0, 90), 0.20, -0.15); put(LAND + 0.03, crumbs(0.6, 30), 0.12); boom(LAND, 0.24, 2); put(LAND + 0.1, scales(0.7, 70, 1300, 5000, 0, 1.2, 0.12), 0.075, 0.2)
    # 14 a white field; letters of gold fall into it
    whoosh(CH - 0.15, 1.35, 90, 2300, 0.35, 0.34, (0.3, -0.3)); bed(CH + 0.3, SA + 1.8, wind, 0.030, 0.5, 0.4)
    knots = ((TE - .2, -4), (TE + .9, 1.5), (CO, 14), (DI - .2, 96), (DI + .9, 150))        # how far down the page the wave of letters has come (lens/fit.h)
    for i in range(640):
        z = 146 * (i / 640) ** 0.9 + 0.2; a = next(k for k in range(4) if z <= knots[k + 1][1]); (t0, z0), (t1, z1) = knots[a], knots[a + 1]; t = t0 + (t1 - t0) * (z - z0) / (z1 - z0) + 0.55 * (rng.random() - 0.5); near = 1 / (1 + z / 22) ** 0.55; pan = rng.uniform(-0.8, 0.8)
        put(t, metal(rng.uniform(900, 2900), rng.uniform(0.20, 0.55), 1, 0.16, 0.5), 0.040 * near * rng.uniform(0.4, 1.2), pan); (put(t, stone(0.45, rng.uniform(90, 160)), 0.10 * near, pan) if i % 3 == 0 or i < 30 else None)
    [whoosh(TE + 0.05 + 0.31 * i, 0.5, 160, 1700, 0.85, 0.10, (0.5 * (-1) ** i, 0)) for i in range(6)]; whoosh(CO - 0.1, 2.9, 80, 1500, 0.6, 0.26, (-0.3, 0.3)); whoosh(DI + 0.2, 1.4, 70, 900, 0.5, 0.20); put(DI + 0.15, shimmer(0.9, 1100, 5200, 50), 0.050)
    # 15 three small things; and up
    whoosh(TI + 0.05, DIFF[0] - TI + 0.10, 80, 2300, 0.80, 0.34, (0.2, -0.1)); [whoosh(t - 0.16, 0.34, 190, 4200, 0.5, 0.36, (0.7, -0.7)) for t in DIFF[1:]]; [(put(t + 0.05, knock(f, 0.10, 1.0), 0.13), put(t + 0.05, stone(0.6, 96), 0.12)) for t, f in zip(DIFF, (1180, 1490, 1320))]; whoosh(SA - 0.20, 1.9, 70, 2100, 0.45, 0.40, (0.0, 0.0))
    # 16 in the corn: heavy steps, bronze on bronze
    whoosh(A2 - 0.30, 0.9, 80, 1200, 0.5, 0.26, (-0.3, 0.3)); bed(A2, EV, corn, 0.075, 0.3, 0.1)
    for i, t in enumerate(STEPS): put(t, stone(1.9, 48), 0.40 + 0.03 * i); put(t + 0.02, rustle(0.30, 900, 6500), 0.13); put(t + 0.03, scales(0.22, 14, 900, 3200), 0.085); boom(t, 0.07 + 0.008 * i, 1 + i % 3)
    # the golden outline of what he was: the same glow as at "three meters, or two", twice before, shorter and softer
    glow = lambda d: noise(d, 220, 260) + 0.7 * noise(d, 440, 470)
    put(HIT + 0.76, shimmer(1.15, 700, 4200, 80), 0.060); bed(HIT + 0.80, M["notd"] - 0.06, glow, 0.028, 0.3, 0.12)
    put(FOUR + 0.60, shimmer(1.25, 700, 4200, 90), 0.070); bed(FOUR + 0.64, CH - 0.05, glow, 0.034, 0.3, 0.2)
    put(TR - 0.10, shimmer(1.6, 700, 4200, 110), 0.085); whoosh(TR - 0.25, 1.3, 70, 1300, 0.45, 0.30); bed(TR, EV - 0.1, lambda d: noise(d, 220, 260) + 0.7 * noise(d, 440, 470), 0.040, 0.3, 0.2)
    # 17 the boy: water, stones, corn; the sling hums round his head
    whoosh(EV - 0.22, 0.46, 190, 5200, 0.5, 0.60, (0.9, -0.9)); bed(EV, LS - 0.45, corn, 0.085, 0.1, 0.05)
    for i, t in enumerate(RUNS): wet = t < M["boy"] + 0.45; put(t, splash(1.0) if wet else rustle(0.16, 900, 6800), 0.24 if wet else 0.17, 0.25 * (-1) ** i); put(t, tread(0.2), 0.26, 0.15 * (-1) ** i)
    for i, t in enumerate(SPIN): whoosh(t - 0.16, 0.34, 150 + 8 * i, 1250 + 90 * i, 0.5, 0.20 + 0.016 * i, (-0.7, 0.7) if i % 2 else (0.7, -0.7))
    whoosh(BO - 0.18, 0.40, 190, 4600, 0.5, 0.42, (-0.8, 0.8)); whoosh(S2 - 0.1, 0.8, 90, 1500, 0.6, 0.22); whoosh(LS - 0.85, 0.48, 120, 4200, 0.94, 0.44, (0.3, 0.0))
    # 18 slow: the sling opens
    boom(LS - 0.40, 0.30, 3); bed(LS - 0.3, STRUCK - 0.05, lambda d: noise(d, 38, 110), 0.075, 0.2, 0.05); [whoosh(t, 0.7, 50, 420, 0.5, 0.34, p_) for t, p_ in ((LS - 0.30, (-0.8, 0.8)), (LS + 0.20, (0.8, -0.6)))]; put(LET, knock(880, 0.16, 1.2), 0.30, -0.2); put(LET, burst(0.20, 900, 7000, 24), 0.15, -0.2); whoosh(LET + 0.02, PAST - LET + 0.20, 70, 2600, 0.80, 0.66, (-0.3, 0.3))
    # 19 struck; he falls on his face
    put(STRUCK, knock(620, 0.28, 1.8), 0.72); put(STRUCK, stone(1.5, 105), 0.50); put(STRUCK + 0.004, metal(440, 1.9, 1, 0.08, 1.0), 0.30, 0.15); boom(STRUCK, 0.40, 2); bed(STRUCK + 0.1, DOWN, corn, 0.045, 0.2, 0.05); [put(STRUCK + a, scales(0.3, 12, 800, 2800), 0.080, p_) for a, p_ in ((0.30, -0.2), (0.62, 0.2), (0.90, 0.0), (1.14, 0.1))]; put(STRUCK + 0.45, stone(1.4, 56), 0.26); put(STRUCK + 0.86, stone(1.5, 52), 0.28); whoosh(DOWN - 0.52, 0.54, 60, 1900, 0.95, 0.56)
    boom(DOWN, 0.92, 1); boom(DOWN + 0.01, 0.50, 3); put(DOWN, stone(2.6, 42), 1.0); put(DOWN + 0.01, stone(1.6, 74), 0.5); put(DOWN + 0.01, metal(174, 1.9, 1, 0.25, 1.0), 0.42); put(DOWN + 0.02, scales(0.55, 110, 700, 3800, 0, 1.6, 0.16), 0.130); put(DOWN + 0.02, rustle(0.8, 800, 7000), 0.22); rumble(DOWN, 0.80); put(DOWN + 0.62, metal(1180, 0.8, 1, 0.10, 0.4), 0.050, 0.4); put(DOWN + 0.60, stone(0.6, 130), 0.08, 0.4); bed(DOWN + 0.3, SM - 0.1, corn, 0.018, 0.5, 0.2); put(DOWN + 1.15, birds(0.5, 1), 0.010, 0.5)
    # 20 over him, and away from him; the coast, the sea, the edge of the Earth
    whoosh(SM - 0.22, 0.46, 190, 4200, 0.5, 0.40, (0.0, 0.0)); bed(SM + 0.1, GD - 0.9, corn, 0.040, 0.2, 0.5); whoosh(GD - 1.75, 2.0, 70, 4600, 0.74, 0.86, (0.2, -0.2)); rumble(GD - 1.2, 0.50); bed(GD, COMES + 0.3, lambda d: noise(d, 42, 130) + 0.15 * noise(d, 500, 1500) * slowly(int(d * SR), 0.7, 0.3)[:, None], 0.045, 0.4, 0.3)
    boom(GD + 0.11, 0.34, 2); put(SUN - 0.25, shimmer(1.9, 1100, 8200, 130), 0.095); whoosh(SUN - 0.45, 1.9, 60, 1500, 0.35, 0.36); boom(SUN, 0.34, 3)
    # 21 the stone before the sun; it covers everything; and it flies again
    whoosh(COMES - 0.05, COVERS - COMES + 0.18, 60, 2600, 0.86, 0.90, (0.1, 0.0)); [whoosh(COMES + 0.12 + 0.17 * i, 0.24, 90, 500 + 120 * i, 0.5, 0.10 + 0.03 * i) for i in range(4)]; put(COVERS, stone(1.9, 46), 0.42); boom(COVERS, 0.22, 2); whoosh(COVERS + 0.02, 0.34, 130, 3600, 0.90, 0.46, (0.0, -0.5)); bed(COVERS + 0.05, DUR - 0.02, corn, 0.070, 0.05, 0.02)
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
    # quiet scenes come nearer, loud ones step back a little: a slow hand on the fader, never a jump. The blow on the jar stays the loudest moment of the film, the giant's fall the second
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); alone = 1 - np.maximum.reduce([window(IN, BREAK - 0.02, 0.05, 0.02), window(DOWN + 0.3, M["smaller"] - 0.1, 0.2, 0.3), window(M["loose"] - 0.35, STRUCK - 0.05, 0.05, 0.05)])[:N]; score = score * (((0.080 / level) ** 0.42).clip(0.45, 2.4) * alone + 1.0 * (1 - alone))[:, None] * 1.45; level = around(fx, 3.0); fx = fx * ((0.055 / level) ** 0.25).clip(0.6, 1.7)[:, None] * 1.10
    blow = (1 + 0.55 * window(BREAK - 0.001, BREAK + 0.55, 0.001, 0.8) + 0.30 * window(HIT - 0.001, HIT + 0.35, 0.001, 0.7) + 0.35 * window(DOWN - 0.001, DOWN + 0.25, 0.001, 0.5) + 0.25 * window(FOUR - 0.001, FOUR + 0.3, 0.001, 0.5))[:N, None]; score, fx = score * blow, fx * blow
    hush = 1 - 0.24 * window(HIT + 0.22, HIT + 1.42, 0.12, 0.2) - 0.50 * window(M["y47"] + 0.02, M["less"] + 0.05, 0.10, 0.25) - 0.45 * window(M["throws"], M["throws"] + 0.90, 0.08, 0.25) - 0.45 * window(M["scrolls"] + 0.12, M["scrolls"] + 0.95, 0.08, 0.3) - 0.62 * window(FOUR + 0.05, FOUR + 0.46, 0.02, 0.2) - 0.38 * window(M["stone2"] + 0.02, M["stone2"] + 0.50, 0.05, 0.1)
    both = make_room(voice, score + fx) * hush[:N, None];          # words that must not drown: smaller, forty-seven, throws, scrolls, four, stone
    parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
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
