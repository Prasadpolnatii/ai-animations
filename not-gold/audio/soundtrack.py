"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

50 bars of four beats, in E. The tune of the gold is played three times: in Solomon's hall by everybody, on the way to the Temple as a march for the shields of
bronze, and once more note for note at "the same walk, the same shine", until it breaks off at "no gold". At "God sees the heart" it comes back very quietly, in A,
with everything that glittered taken away. The pharaoh has a scale of his own (E F G# A B C D) and a sign of five notes; it sounds wherever his name is
found: on the wall, in Megiddo, inside the bracelet. The last bar leads into the first. The narrator is never covered: the music bows slowly, it does not jump.
"""
import json
import pathlib
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, djembe, env, frame_drum, highpass, lowpass, place, reverb, rng
from orchestra import GM, Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

GM.update(piano=0, viola=41, woodblock=115)
ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR, BEAT, SAID = SCORE["marks"], SCORE["duration"], SCORE["beat"], SCORE["said"]
TAIL, BARS = 6, SCORE["bars"]
assert BARS == 50 and abs(DUR / BEAT - 4 * BARS) < 2e-2
N = round(DUR * SR)
ease = lambda x: x * x * (3 - 2 * x)


def dice(a, b):
    """The picture engine's own dice (lens/core.h, hf): the same numbers, so that a stone sounds when it lands."""
    m = 0xFFFFFFFF
    def hu(x): x ^= x >> 16; x = x * 0x7FEB352D & m; x ^= x >> 15; x = x * 0x846CA68B & m; return x ^ x >> 16
    return (hu(a * 0x9E3779B9 + hu(b) & m) >> 8) / 16777216


# ---- moments that the pictures set (lens/direct.h, lens/land.h, lens/signed.h, lens/bangle.h, lens/forge.h, lens/court.h)
CHISEL = [M["signed"] + 0.06 + 0.168 * k for k in range(9)]
LAND = M["map"] + 0.42                                         # a stone passes before the lens; behind it lies the map
NAMES = [M[k] + 0.04 for k in ("gibeon", "bethshean", "taanach", "megiddo")]           # four stones land
OTHERS = sorted(t for t in (M["gibeon"] + 0.5 + 5.2 * dice(n, 91) for n in range(14)) if t < M["stone"] - 0.1)
FLY = M["took"] - 0.10                                         # the shields leave the trunks
REST = M["bracelet"] + 0.55                                    # the spinning thing stands still
SPIN = [t for t in (REST - (-0.55 + np.sqrt(0.55**2 + 4 * 2.99 * np.pi * k)) / (2 * 2.99) for k in range(200, 0, -1)) if t > M["where"] - 0.05]        # it has turned by another half
STEPS = [M["walk"] + BEAT * k for k in range(1, 8) if M["walk"] + BEAT * k < M["away"]]
AGAIN = [M["same1"] + BEAT * k for k in range(0, 8) if M["same1"] + BEAT * k < M["nogold"] - 0.1]
SHUT = M["lost"] + 0.90                                        # the door of the Temple has closed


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
# the harmony changes when the picture changes: (second, chord); "m": minor
TOLD = SAID["E2"][8] + 0.02 + 1.08 * BEAT                      # the sign of the thief has come to rest
HARMONY = [(0, "E"), (M["shines"], "C"), (M["stolen"], "Am"), (M["stolen"] + 2 * BEAT, "F"), (M["signed"], "E"), (M["king"], "E"), (M["king"] + 4 * BEAT, "C#m"), (M["tonnes"], "A"), (M["tonnes"] + 2 * BEAT, "F#m"), (M["hall"], "E"), (M["hall"] + 2 * BEAT, "C#m"), (M["forest"], "A"), (M["forest"] + 2 * BEAT, "B"), (M["died"], "Em"),
           (M["fifth"], "Em"), (M["army"], "E"), (M["chariots"], "Am"), (M["chariots"] + 2 * BEAT, "F"), (M["shishak"], "E"), (M["shishak"] + 3 * BEAT, "F"), (M["shishak"] + 4 * BEAT, "E"), (M["shoshenq"], "Am"), (M["shoshenq"] + 2 * BEAT, "F"), (M["wall"], "Em"), (M["karnak"], "Am"), (M["ropes"], "F"), (M["men"], "Dm"), (M["men"] + 3 * BEAT, "E"), (M["place"], "Em"), (M["read"], "F"), (M["map"], "B"),
           (LAND, "Em"), (M["gibeon"], "C"), (M["bethshean"], "G"), (M["taanach"], "D"), (M["megiddo"], "B"), (M["stone"], "Em"), (M["name"], "F"), (TOLD, "E"), (M["missing"], "Am"), (M["prize"], "F"), (M["jerusalem"], "E"), (M["why"], "Am"), (M["paid"], "Dm"), (M["took"] - 1.5, "E"), (M["took"], "Em"), (M["took"] + 1.5 * BEAT, "C"), (M["even"], "Am"), (M["even"] + 2 * BEAT, "B"), (M["still"], "Em"), (M["gone"], "C"), (M["gone"] + 2 * BEAT, "Am"),
           (M["where"], "F#m"), (M["nobody"], "D"), (M["bracelet"], "E"), (M["inside"], "F"), (M["newking"] - 0.75, "E"), (M["newking"], "Em"), (M["newking"] + 2 * BEAT, "C"), (M["made"], "Am"), (M["bronze"], "B"), (M["walk"], "E"), (M["walk"] + 4 * BEAT, "C#m"), (M["away"], "A"), (M["away"] + 2.5 * BEAT, "B"), (M["same1"], "E"), (M["same1"] + 4 * BEAT, "C#m"), (M["nogold"], "Em"), (M["began"], "Am"), (M["strong"], "C"), (M["left"], "Dm"), (M["lost"], "E"),
           (M["people"], "F"), (M["people"] + 2 * BEAT, "E"), (M["heart"], "A"), (M["informative"], "A"), (M["informative"] + 3 * BEAT, "D"), (M["again"], "F"), (M["look"], "B")]
assert all(a < b for (a, _), (b, _) in zip(HARMONY, HARMONY[1:])), [(a, b) for a, b in zip(HARMONY, HARMONY[1:]) if a[0] >= b[0]]
PHARAOH, E_MAJOR, E_MINOR, A_MAJOR = (4, 5, 8, 9, 11, 0, 2), (4, 6, 8, 9, 11, 1, 3), (4, 6, 7, 9, 11, 0, 2), (9, 11, 1, 2, 4, 6, 8)


def harmony(t):
    """Which harmony is on at second t: its root, minor or not, and when it ends."""
    k = max(i for i, (a, _) in enumerate(HARMONY) if a <= t % DUR + 1e-3); name = HARMONY[k][1]; return KEY[name.rstrip("m")], name.endswith("m"), HARMONY[k + 1][0] if k + 1 < len(HARMONY) else DUR


def tones(t, low=48):
    """Root, third, fifth at second t, as piano keys from `low` upward."""
    r, minor, _ = harmony(t); k = low + (r - low) % 12; return k, k + (3 if minor else 4), k + 7


def music():
    names = "cello viola violins pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp piano ney reed sorna oud santur timpani taiko bells celesta glock woodblock flute trumpet melodic_tom".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), harp2=Part("harp"), slow2=Part("slow_strings"), piano2=Part("piano"), horns2=Part("horns"), oohs2=Part("oohs"))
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
    def run(a, b, lo, hi, who=("violins", "harp"), v0=56, v1=104, scale=E_MINOR):
        """A scale that rushes from lo to hi and arrives at b."""
        keys = [k for k in range(lo, hi + 1) if k % 12 in scale] if lo < hi else [k for k in range(lo, hi - 1, -1) if k % 12 in scale]
        for j, k in enumerate(keys): t = a + (b - a) * j / len(keys); [p[n].note(k, t, (b - a) / len(keys) * 1.3, v0 + (v1 - v0) * j / len(keys)) for n in who]
    def roll(a, b, v0, v1, key="B1"): n = max(2, int((b - a) / 0.052)); [p["timpani"].note(key, a + (b - a) * j / n, 0.08, v0 + (v1 - v0) * j / n) for j in range(n)]
    def his_name(t, v=84, last=1.6):
        """Five quick notes: the sign of the thief."""
        for j, k in enumerate((76, 77, 80, 77, 76)): long = last if j == 4 else 0.30 * BEAT; [p[w].note(k + up, t + 0.27 * BEAT * j, long, v * g) for w, up, g in (("ney", 0, 1.0), ("santur", 0, .95), ("bells", -12, .62), ("celesta", 12, .60))]
        p["cello2"].note(40, t + 0.27 * BEAT * 4, last, v * 0.8)

    # 1 the engine: sixteenths of the low strings; how loud they are, scene by scene
    loud = curve((0, 92), (1.4, 80), (M["shines"], 66), (M["stolen"] - 0.1, 78), (M["stolen"], 104), (M["signed"] - 0.1, 116), (M["signed"], 0), (M["king"] - 0.1, 0), (M["king"], 82), (M["tonnes"], 92), (M["hall"], 72), (M["forest"], 78), (M["died"] - 0.25, 70), (M["died"], 0), (M["fifth"] - 0.1, 0), (M["fifth"] + 0.25, 70), (M["army"], 94), (M["chariots"], 108), (M["shishak"], 114), (M["shoshenq"], 104), (M["wall"] - 0.05, 118), (M["wall"] + 0.5, 0), (M["ropes"], 0), (M["men"], 62), (M["place"] - 0.2, 78), (M["place"], 0),
                 (M["read"] - 0.1, 0), (M["read"] + 0.1, 92), (LAND, 118), (M["gibeon"], 108), (M["megiddo"], 114), (M["stone"] - 0.12, 116), (M["stone"], 0), (M["missing"], 0), (M["missing"] + 0.3, 60), (M["prize"], 72), (M["jerusalem"] - 0.1, 96), (M["jerusalem"], 0), (M["paid"], 0), (M["paid"] + 0.5, 44), (M["took"] - 0.3, 92), (M["took"], 120), (M["even"], 114), (M["still"] - 0.2, 88), (M["still"] + 0.2, 0), (M["inside"] + 0.8, 0), (M["newking"] - 0.1, 60), (M["newking"], 88), (M["made"], 94), (M["bronze"], 104), (M["walk"] - 0.05, 112), (M["walk"], 70), (M["away"], 74), (M["same1"] - 0.05, 80),
                 (M["same1"], 82), (M["nogold"] - 0.03, 98), (M["nogold"], 0), (M["again"] + 0.2, 0), (M["look"], 80), (DUR, 96), (DUR + 5, 0))
    for h in range(16 * BARS):
        t = h * BEAT / 4; i = h % 16; v = loud[int(t * SR)]
        if v < 14: continue
        r, th, f = tones(t + 0.03, 40); R, TH, F_ = tones(t + 0.03, 59); v *= (1.12 if i % 8 == 0 else 1.0 if i % 4 == 0 else 0.76) * rng.uniform(0.95, 1.05); e = rng.uniform(0, 0.005)
        low = (r, r + 12, r, r + 12, th + 12, r + 12, f, r + 12, r, r + 12, r + 13 if inside(t, (M["army"], M["wall"])) else f, r + 12, th + 12, f, r + 12, f)[i]; high = (R, F_, R + 12, F_, TH + 12, F_, R + 12, F_, R, F_, R + 12, F_, TH + 12, R + 12, F_, TH)[i]
        p["cello"].note(low, t + e, BEAT * 0.22, v)
        if v > 60: p["viola"].note(high, t + e, BEAT * 0.21, v * 0.74)
        if v > 92 and i % 2 == 0: p["violins"].note(high + 12, t + e, BEAT * 0.30, v * 0.50)
    # 2 long strings under everything: one harmony grows out of the other
    s_ = lambda k, d=0.0: M[k] + d
    sw = ((0, 108), (1.5, 84), (s_("shines"), 72), (s_("stolen"), 100), (s_("signed", -.1), 118), (s_("signed", .02), 24), (s_("king", -.2), 40), (s_("king"), 112), (s_("tonnes"), 104), (s_("tonnes", 1.2), 118), (s_("hall"), 92), (s_("forest", .8), 112), (s_("died"), 50), (s_("fifth"), 44), (s_("army"), 82), (s_("chariots"), 100), (s_("shishak", -.05), 124), (s_("shishak", 1.2), 108), (s_("wall", -.05), 122), (s_("wall", .6), 60), (s_("karnak"), 54), (s_("ropes"), 66), (s_("men", 2.4), 98), (s_("place"), 26), (s_("read"), 40), (s_("map"), 116), (LAND, 122), (s_("gibeon"), 106), (s_("megiddo"), 120), (s_("stone", .1), 40), (s_("name"), 46), (s_("missing"), 50), (s_("prize"), 80), (s_("jerusalem", -.1), 118), (s_("jerusalem"), 30), (s_("why"), 40), (s_("paid"), 54), (s_("took", -.1), 104), (s_("took"), 124), (s_("even"), 116), (s_("still"), 70), (s_("still", .8), 34), (s_("gone"), 44),
          (s_("where"), 40), (s_("nobody"), 52), (s_("bracelet"), 70), (s_("inside"), 60), (s_("newking"), 96), (s_("made"), 86), (s_("bronze"), 118), (s_("walk"), 100), (s_("away"), 92), (s_("same1", -.05), 80), (s_("same1"), 112), (s_("nogold", -.03), 122), (s_("nogold"), 0), (s_("began", -.1), 0), (s_("began", .5), 52), (s_("strong"), 70), (s_("left"), 60), (s_("lost"), 72), (SHUT, 40), (s_("people"), 46), (s_("heart", -.05), 74), (s_("heart", .5), 84), (s_("informative"), 60), (s_("again"), 60), (s_("look"), 92), (DUR, 116), (DUR + 5, 40))
    assert all(a < b for (a, _), (b, _) in zip(sw, sw[1:])), [x for x, y in zip(sw, sw[1:]) if x[0] >= y[0]]
    for name in ("slow_strings", "slow2", "strings", "bass"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[name].swell(a, b, x, y)
    full = [(0, s_("shines")), (s_("king"), s_("died")), (s_("chariots"), s_("wall")), (s_("map"), s_("stone")), (s_("took"), s_("still")), (s_("bronze"), s_("nogold")), (s_("look"), DUR + 1)]
    for (a, _), (e, _) in zip(HARMONY, HARMONY[1:] + [(DUR, "")]):
        for s0, s1 in ((s_("signed"), s_("king")), (s_("jerusalem"), s_("why")), (s_("nogold", -.02), s_("began"))):               # the chisel, the empty setting, "no gold": no carpet
            if s0 <= a < s1: a = min(s1, e)
            elif a < s0 < e: e = s0
        if e - a < 0.12: continue
        d = e - a + 0.05; r, th, f = tones(a + 0.03, 50); [p["slow_strings"].note(k, a, d, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, d, 66) for k in (th + 12, f + 12)]; p["bass"].note(tones(a + 0.03, 26)[0], a, d, 86)
        if inside(a + 0.05, *full): [p["strings"].note(k, a, d, 72) for k in (r + 12, th + 12, f + 12, r + 24)]

    # 3 the hook: everything that glitters
    all_of(0.0, 1.55, 116); p["tuba"].note(28, 0.0, 1.7, 116); drum(0.0, 124); [p["bells"].note(k, 0.0, M["shines"] - 0.04, 92) for k in (64, 71, 76, 80)]; [p["harp"].note(k, 0.018 * j, 1.4, 104 - j) for j, k in enumerate(n for n in range(40, 101) if n % 12 in (4, 8, 11))]; tune(p["horns"], "E4:1 B4:1 G#4:.5 F#4:.5 E4:.4", 0.02, 108); tune(p["trumpet"], "E5:1 B5:1 G#5:.5 F#5:.5 E5:.4", 0.02, 66)
    q = M["shines"]; [p["choir"].note(k, q, M["stolen"] - q, 84) for k in (55, 60, 64, 67)]; p["choir"].swell(0, q, 118, 84).swell(q, q + 0.8, 84, 104).swell(q + 0.8, M["stolen"], 104, 60); [p[w].note(k, q + 0.10 + 0.085 * j, 0.7, 70 - j) for j, k in enumerate((84, 88, 91, 96, 91, 88, 84, 79, 84, 88, 91, 88, 84, 79, 76, 72)) for w in ("celesta", "harp")]; tune(p["horns"], "G4:1 E4:.5 G4:1.4", q + 0.02, 78)
    # 4 stolen
    q, z = M["stolen"], M["signed"]; all_of(q, 0.9, 104, (("trombones", 45, 1), ("horns", 52, .9), ("tremolo", 57, .9))); p["tuba"].note(33, q, 1.0, 108); drum(q, 112); run(q + 0.05, q + 0.95, 100, 52, ("violins", "harp", "viola"), 96, 60, PHARAOH); [p["trombones"].note(k, q + 2 * BEAT, z - q - 2 * BEAT - 0.04, 98) for k in (41, 48, 53)]; [p["tremolo"].note(k, q + 2 * BEAT, z - q - 2 * BEAT - 0.02, 96) for k in (65, 69, 72, 77)]; p["tremolo"].swell(q, q + 0.9, 110, 60).swell(q + 2 * BEAT, z, 40, 124); roll(q + 0.95, z, 30, 112)
    # 5 the thief signs: nine blows are the only drum; then his sign
    for j, (t, k) in enumerate(zip(CHISEL, (40, 40, 41, 40, 44, 40, 41, 38, 40))): p["pizz"].note(k, t, 0.3, 104); p["oud"].note(k + 12, t, 0.3, 96); p["woodblock"].note((76, 72, 72)[j % 3], t, 0.08, 78 if j % 4 == 0 else 58); (drum(t, 100) if j % 4 == 0 else None)
    [p["cello2"].note(k, z, 1.45, 74) for k in (28, 40)]; his_name(CHISEL[-1] + 0.12, 92, 0.5)

    def gold(at, v=100, bars=2, thin=False):
        """The tune of the gold: six and a half beats."""
        t = "B3:1 E4:1 G#4:1.5 F#4:.5 E4:1 C#4:.5 E4:.95"; tune(p["horns"], t, at, v); tune(p["horns2"], t, at, v * .9); tune(p["violins"], t, at, v * .92, 1); tune(p["cello2"], t, at, v * .9); [p["harp"].note(k, at + 0.5 * BEAT * j, 0.8, 70) for j, k in enumerate((52, 59, 64, 68, 71, 68, 64, 59, 49, 56, 61))]
        all_of(at, 1.5, v * 1.08); p["tuba"].note(28, at, 1.6, v * 1.05); drum(at, v * 1.1); [p["bells"].note(k, at, 1.8, 78) for k in (64, 71, 76)]; [p["choir"].note(k, at + 4 * BEAT, 2.45 * BEAT, 92) for k in (56, 61, 64, 68)]; [p["glock"].note(k, at + BEAT * x, 0.8, 58) for x, k in ((0, 88), (1, 92), (2, 95), (4, 92), (5, 88))]
        for x, g in ((1, 60), (2, 84), (3, 60), (3.5, 54), (4, 96), (5, 62), (6, 80)): drum(at + BEAT * x, g * v / 100)
    # 6 Solomon's hall
    k0, n0, h0, f0, d0 = (M[k] for k in ("king", "tonnes", "hall", "forest", "died")); p["choir"].swell(k0, k0 + 0.4, 126, 104).swell(k0 + 0.4, n0, 104, 112).swell(n0, h0, 124, 96).swell(h0, d0 - 0.3, 88, 118).swell(d0 - 0.3, d0 + 0.4, 118, 10); gold(k0, 104)
    all_of(n0, 1.7, 108); drum(n0, 116); p["tuba"].note(33, n0, 1.6, 108); [p["bells"].note(k, n0, 1.7, 84) for k in (69, 73, 76)]; t = "C#5:1.5 B4:.5 A4:1 F#4:.65"; tune(p["horns"], t, n0, 104); tune(p["violins"], t, n0, 96, 1); tune(p["trumpet"], t, n0, 62); [p["harp"].note(k, n0 + 0.02 * j, 1.2, 96 - j) for j, k in enumerate(n for n in range(45, 98) if n % 12 in (9, 1, 4))]
    t = "G#4:1 B4:1 E5:1.45"; tune(p["cello2"], t, h0, 92, -1); tune(p["flute"], t, h0, 66, 1); tune(p["horns"], t, h0, 80, 0); [p["choir"].note(k, h0, f0 - h0, 86) for k in (56, 59, 64)]; [p["harp"].note(k, h0 + 0.25 * BEAT * j, 0.45, 64) for j, k in enumerate((52, 59, 64, 68, 71, 76, 80, 76, 73, 68, 64))]
    t = "C#5:1 A4:.5 E4:.5 D#4:1.1"; tune(p["cello2"], t, f0, 92, -1); tune(p["violins"], t, f0, 82, 1); tune(p["horns"], t, f0, 84); [p["choir"].note(k, f0, 2 * BEAT, 92) for k in (57, 61, 64)]; [p["choir"].note(k, f0 + 2 * BEAT, d0 - f0 - 2 * BEAT + 0.05, 92) for k in (54, 59, 63)]; [p["harp"].note(k, f0 + 0.25 * BEAT * j, 0.36, 66) for j, k in enumerate((57, 61, 64, 69, 73, 76, 81, 73, 71, 75, 78))]
    # 7 the light goes out
    [p["piano2"].note(k, d0 + 0.02, 2.4, 84) for k in (28, 40, 47)]; p["bells"].note(52, d0 + 0.02, 2.2, 66); tune(p["cello2"], "B3:1 G3:.5 F#3:.5 E3:1.3", d0 + 0.10, 86); [p["oohs"].note(k, d0, M["fifth"] - d0, 60) for k in (52, 59, 64)]; roll(d0 + 1.0, M["army"], 8, 52, "E2")
    # 8 the army: from far away, then right through it; behind it he rises
    a0, c0, s0, o0, w0 = (M[k] for k in ("army", "chariots", "shishak", "shoshenq", "wall")); tune(p["sorna"], "E4:.5 F4:.25 E4:.25 D4:.5 E4:.9", M["fifth"] + 0.10, 40, 0); [p["trombones"].note(k, M["fifth"] + 0.12, 1.0, 66) for k in (40, 47)]
    all_of(a0, 0.9, 96); drum(a0, 116); t = "E3:.5 E3:.25 F3:.25 G#3:.5 F3:.5 E3:.95"; tune(p["trombones"], t, a0, 104); tune(p["horns"], t, a0, 100, 1); tune(p["sorna"], t, a0, 58, 1); run(c0 - 0.45, c0, 52, 88, ("violins", "viola", "harp"), 60, 110, PHARAOH)
    all_of(c0, 0.95, 114); p["tuba"].note(33, c0, 1.0, 114); drum(c0, 124); all_of(c0 + 2 * BEAT, 0.62, 108); [p["choir"].note(k, c0, 2 * BEAT, 104) for k in (57, 60, 64, 69)]; [p["choir"].note(k, c0 + 2 * BEAT, s0 - c0 - 2 * BEAT, 104) for k in (57, 60, 65, 69)]; p["choir"].swell(c0, s0 - 0.03, 60, 126).swell(s0, s0 + 1.4, 127, 108).swell(s0 + 1.4, w0, 108, 122); tune(p["horns"], "A3:.5 C4:.5 E4:1 | F4:.5 A4:.5 C5:.3", c0, 112); tune(p["violins"], "A4:.5 C5:.5 E5:1 | F5:.5 A5:.5 C6:.3", c0, 92); run(c0 + 0.5, s0, 41, 100, ("violins", "harp", "viola"), 40, 122, PHARAOH); roll(s0 - 0.95, s0, 30, 124)
    all_of(s0, 1.4, 124); p["tuba"].note(28, s0, 2.2, 124); drum(s0, 127); drum(s0 + 0.09, 104); [p["bells"].note(k, s0, 1.45, 86) for k in (52, 64, 68)]; t = "E4:.75 F4:.25 G#4:1 A4:.5 G#4:.5 F4:1 E4:1.02"
    for w, v, up in (("sorna", 84, 1), ("horns", 112, 0), ("horns2", 104, 0), ("trombones", 104, -1), ("trumpet", 70, 0), ("violins", 84, 1)): tune(p[w], t, s0 + 0.01, v, up)
    [p["choir"].note(k, s0, 3 * BEAT, 108) for k in (52, 59, 64, 68)]; [p["choir"].note(k, s0 + 3 * BEAT, BEAT, 104) for k in (53, 60, 65)]; [p["choir"].note(k, s0 + 4 * BEAT, o0 - s0 - 4 * BEAT, 104) for k in (52, 59, 64, 68)]
    t = "B4:.75 C5:.25 B4:.5 A4:.5 G#4:.5 F4:.5 E4:.55"; all_of(o0, 0.95, 112); p["tuba"].note(33, o0, 1.0, 112); drum(o0, 118)
    for w, v, up in (("sorna", 80, 1), ("horns", 108, 0), ("trombones", 98, -1), ("trumpet", 66, 0)): tune(p[w], t, o0 + 0.01, v, up)
    his_name(SAID["C2"][5] + 0.02, 66, 0.4); run(w0 - 0.42, w0 + 0.06, 100, 45, ("violins", "viola", "harp"), 100, 116, PHARAOH); roll(w0 - 0.5, w0, 50, 120)
    # 9 Karnak: a reed over the stones
    kk, r0, m0, pl, rd, mp = (M[k] for k in ("karnak", "ropes", "men", "place", "read", "map")); drum(w0 + 0.02, 118); [p["bells"].note(k, w0 + 0.05, kk - w0 - 0.1, 58) for k in (40, 52, 59)]; [p["oohs"].note(k, w0 + 0.1, kk - w0, 66) for k in (52, 59, 64, 67)]; [p["oohs"].note(k, kk, r0 - kk, 66) for k in (52, 57, 60, 64)]; [p["oohs"].note(k, r0, m0 - r0, 70) for k in (53, 57, 60, 65)]
    tune(p["ney"], "E5:1.2 F5:.3 E5:.4 A4:1.6", w0 + 0.55, 76); tune(p["ney"], "C5:.5 D5:.5 E5:.9 F5:1.5", r0 - 1.9 * BEAT, 70); tune(p["ney"], "A4:.5 B4:.3 C5:.6 A4:.7", r0 + 1.55 * BEAT, 66); [p["oud"].note(k, kk + 0.5 * BEAT * j, 0.8, 72 if j % 4 == 0 else 58) for j, k in enumerate((45, 52, 57, 60, 57, 52, 57, 53, 41, 48, 53, 57, 60))]
    [(p["harp"].note(k, r0 + 0.15 + 0.045 * j, 1.2, 60), p["santur"].note(k + 12, r0 + 0.15 + 0.045 * j, 0.6, 44)) for j, k in enumerate((41, 45, 48, 53, 57, 60, 65, 69, 72, 77))]
    n = 0; t = m0
    while t < pl - 0.20: k = (50, 53, 57, 62, 65, 69)[n % 6] if t < m0 + 3 * BEAT else (52, 56, 59, 64, 68, 71)[n % 6]; p["pizz"].note(k + 12 * (n // 12 % 2), t, 0.2, 58 + 40 * (t - m0) / (pl - m0)); (p["woodblock"].note(70 + n % 3, t, 0.06, 26 + 30 * (t - m0) / (pl - m0)) if n % 2 == 0 else None); n += 1; t = m0 + n * BEAT / 4                     # a hundred and fifty-six: they cannot be counted as fast as they come
    [p["tremolo"].note(k, m0, 3 * BEAT, 78) for k in (62, 65, 69)]; [p["tremolo"].note(k, m0 + 3 * BEAT, pl - m0 - 3 * BEAT - 0.05, 78) for k in (64, 68, 71)]; p["tremolo"].swell(m0, pl - 0.05, 20, 108); tune(p["horns"], "D4:1.5 E4:.5 F4:1 | G#4:1.5 B4:1.4", m0, 72); tune(p["cello2"], "D3:3 E3:2.9", m0, 84)
    # 10 one stone steps out of the wall; then all of them
    [p["violins"].note(k, pl, rd - pl, 44) for k in (88, 95)]; p["violins"].swell(pl, pl + 0.1, 100, 60).swell(pl + 0.1, rd, 60, 88); p["piano2"].note(40, pl + 0.02, 1.4, 70); [p["trombones"].note(k, pl + 0.95, rd - pl - 0.95, 86) for k in (40, 47)]; p["harp"].note(76, pl + 0.5 * BEAT, 0.8, 50); p["harp"].note(79, pl + 1.5 * BEAT, 0.9, 48)
    drum(rd + 0.05, 122); all_of(rd + 0.05, 0.85, 108); [drum(rd + 0.15 + (mp + 0.25 - rd) * (j / 16) ** 0.9, 58 + 3.8 * j) for j in range(16)]; run(rd + 0.1, LAND, 41, 100, ("violins", "viola", "harp"), 46, 124, PHARAOH); roll(rd + 0.3, LAND, 30, 122); [p["tremolo"].note(k, rd, mp - rd, 96) for k in (65, 69, 72, 77)]; [p["tremolo"].note(k, mp, LAND - mp - 0.02, 96) for k in (66, 71, 75, 78)]; p["tremolo"].swell(rd, LAND, 30, 126); [p["trombones"].note(k, mp, 0.38, 104) for k in (47, 51, 54)]
    # 11 over the map: a name, a chord, a bell
    all_of(LAND, 1.3, 120); p["tuba"].note(28, LAND, 1.4, 120); drum(LAND, 127); song = ((LAND, "E4:1 G4:.5 B4:1.25"), (M["gibeon"], "C5:1 B4:.5 G4:1.4"), (M["bethshean"], "B4:1 D5:.5 G5:1.4"), (M["taanach"], "F#5:1 E5:.5 D5:1.1"), (M["megiddo"], "D#5:1 F#5:.95"))
    for t, x in song: tune(p["horns"], x, t, 112); tune(p["horns2"], x, t, 98); tune(p["violins"], x, t, 92, 1); tune(p["trombones"], x, t, 84, -1); tune(p["trumpet"], x, t, 58)
    ends = [M["gibeon"], M["bethshean"], M["taanach"], M["megiddo"], M["stone"]]
    for i, (a, b) in enumerate(zip([LAND] + ends[:-1], ends)): [p["choir"].note(k, a, b - a, 98) for k in tones(a + 0.02, 57)]
    p["choir"].swell(LAND, M["megiddo"], 104, 116).swell(M["megiddo"], M["stone"], 116, 126)
    for i, t in enumerate(NAMES): r, th, q = tones(t + 0.02, 74); left = max(0.35, min(1.2, harmony(t + 0.02)[2] - t)); p["bells"].note(r - 12, t, left, 84); [p["glock"].note(k + 12, t + 0.03 * j, min(0.7, left), 60) for j, k in enumerate((r, th, q))]; drum(t, 108 + 5 * i); p["tuba"].note(tones(t + 0.02, 26)[0], t, 0.5, 108)
    run(M["stone"] - 0.55, M["stone"] - 0.02, 59, 100, ("violins", "harp"), 70, 118, (11, 1, 3, 4, 6, 8, 9))
    # 12 a brush on a stone
    e0, i0, x0, z0, j0, y0 = (M[k] for k in ("stone", "name", "missing", "prize", "jerusalem", "why")); [p["oohs"].note(k, e0, i0 - e0, 54) for k in (52, 59, 67)]; [p["harp"].note(k, e0 + 0.25 + 0.5 * BEAT * j, 0.6, 50) for j, k in enumerate((64, 67, 71, 76, 79, 76))]; tune(p["reed"], "B4:1 A4:.5 G4:.5 E4:1.6", e0 + 0.3, 50); [p["oohs"].note(k, i0, TOLD - i0, 60) for k in (53, 57, 60, 65)]; [p["oohs"].note(k, TOLD, x0 - TOLD, 60) for k in (52, 56, 59, 64)]; his_name(SAID["E2"][8] + 0.02, 88, 0.7)
    # 13 one is missing: the harmony waits at the edge of an empty setting
    [p["tremolo"].note(k, x0, z0 - x0, 74) for k in (57, 60, 64)]; [p["tremolo"].note(k, z0, j0 - z0 - 0.05, 84) for k in (60, 65, 69, 72)]; p["tremolo"].swell(x0, j0 - 0.05, 26, 122); drum(x0 + 0.02, 84); tune(p["horns"], "A3:1 C4:1 E4:1.6", x0 + 0.05, 82); tune(p["horns"], "F4:1 A4:1 C5:1.35", z0, 98); tune(p["cello2"], "F3:1 A3:1 C4:1.35", z0, 96); [p["choir"].note(k, z0, j0 - z0 - 0.05, 90) for k in (57, 60, 65)]; p["choir"].swell(z0, j0 - 0.05, 40, 120); run(j0 - 0.62, j0 - 0.04, 53, 96, ("violins", "harp"), 50, 112, PHARAOH); roll(j0 - 0.8, j0 - 0.04, 24, 112)
    [p["piano2"].note(k, j0 + 0.02, 1.8, 104) for k in (28, 35, 40)]; p["bells"].note(52, j0 + 0.02, 2.0, 78); p["bass"].note(28, j0 + 0.02, 1.6, 84); [p["oohs"].note(k, j0 + 0.1, y0 - j0, 58) for k in (52, 59)]; p["oohs"].swell(j0, y0 + 1, 96, 40)
    # 14 why? somebody paid
    b0, t0, v0, g0, l0 = (M[k] for k in ("paid", "took", "even", "still", "gone")); p["celesta"].note(88, y0 + 0.12, 1.2, 62); p["celesta"].note(84, y0 + 0.12 + BEAT, 1.2, 54); [p["pizz"].note(k, b0 + 0.5 * BEAT * j, 0.3, 62 + 2 * j) for j, k in enumerate((50, 57, 62, 65, 62, 57, 52, 56, 59, 64))]; tune(p["reed"], "F4:1 E4:.5 D4:1 | E4:1 G#4:1.2", b0 + 0.1, 58); [p["tremolo"].note(k, t0 - 1.5, 1.38, 80) for k in (52, 56, 59, 64)]; p["tremolo"].swell(t0 - 1.5, t0 - 0.12, 14, 122); roll(t0 - 1.2, t0 - 0.10, 16, 118); run(t0 - 0.55, t0 - 0.02, 52, 95, ("violins", "harp", "viola"), 54, 120, PHARAOH)
    # 15 he took everything: a storm
    all_of(t0, 0.7, 127); p["tuba"].note(28, t0, 1.2, 127); drum(t0, 127); drum(t0 + 0.12, 108); all_of(t0 + 1.5 * BEAT, 0.62, 116); [p["choir"].note(k, t0, 1.5 * BEAT, 110) for k in (55, 59, 64, 67)]; [p["choir"].note(k, t0 + 1.5 * BEAT, v0 - t0 - 1.5 * BEAT, 110) for k in (55, 60, 64, 67)]; p["choir"].swell(t0, v0, 126, 114).swell(v0, g0, 118, 50); t = "E4:.5 G4:.5 B4:.5 E5:.5 D5:.5 C5:.2"
    for w, v, up in (("horns", 116, 0), ("trombones", 110, -1), ("violins", 100, 1), ("trumpet", 70, 0)): tune(p[w], t, t0, v, up)
    all_of(v0, 0.95, 118); p["tuba"].note(33, v0, 1.0, 118); drum(v0, 122); t = "A3:1 C4:1 E4:.75 D#4:.65"; tune(p["horns"], t, v0, 108); tune(p["horns2"], t, v0, 100); tune(p["violins"], t, v0, 92, 1); [p["choir"].note(k, v0, 2 * BEAT, 104) for k in (57, 60, 64)]; [p["choir"].note(k, v0 + 2 * BEAT, 1.4 * BEAT, 96) for k in (54, 59, 63)]; run(v0 + 0.2, g0, 100, 40, ("violins", "viola", "harp"), 104, 44)
    # 16 an empty hall
    tune(p["cello2"], "E3:1.2 G3:.6 F#3:.9", g0 + 0.25, 92); tune(p["cello2"], "C4:1 B3:.5 A3:.5 E3:1.5", l0 + 0.05, 92); [p["oohs"].note(k, g0 + 0.2, l0 - g0 - 0.2, 46) for k in (59, 64)]; p["piano2"].note(40, g0 + 0.1, 2.2, 60); p["piano2"].note(36, l0, 2.0, 62); p["bells"].note(64, SAID["F3"][7] + 0.3, 1.8, 48)
    # 17 where is it? every half turn of the spinning thing is a note; it slows down with it
    for j, t in enumerate(SPIN): c = (66, 69, 73, 78, 81, 78, 73, 69) if t < M["nobody"] else (66, 69, 74, 78, 81, 78, 74, 69); k = c[j % 8] + 12; g = 34 + 26 * j / len(SPIN); p["celesta"].note(k, t, 0.9, g + 12); (p["harp"].note(k - 12, t, 0.9, g) if j % 2 == 0 else None)
    wh, nb, br, ins, nk = (M[k] for k in ("where", "nobody", "bracelet", "inside", "newking")); [p["oohs"].note(k, wh, nb - wh, 52) for k in (54, 57, 61, 66)]; [p["oohs"].note(k, nb, br - nb, 56) for k in (54, 57, 62, 66)]; tune(p["ney"], "C#5:1.2 A4:.6 F#4:.8", wh + 0.75, 46)
    [p["choir"].note(k, br, ins - br, 76) for k in (56, 59, 64, 68)]; p["choir"].swell(br, br + 1.0, 30, 96).swell(br + 1.0, ins, 96, 70); [p["harp"].note(k, br + 0.03 * j, 1.6, 82 - j) for j, k in enumerate(n for n in range(52, 94) if n % 12 in (4, 8, 11))]; [p["bells"].note(k, br + 0.02, 2.0, 62) for k in (64, 71)]; tune(p["horns"], "B3:1 E4:1 G#4:1.8", br + 0.05, 62); [p["oohs"].note(k, ins, nk - 0.75 - ins, 62) for k in (53, 57, 60, 65)]; his_name(SAID["G1"][-3] + 0.05, 96, 1.0); roll(nk - 0.7, nk, 16, 96, "E2")
    # 18 fire and metal
    md, bz, wk, aw, s1, ng = (M[k] for k in ("made", "bronze", "walk", "away", "same1", "nogold")); all_of(nk, 1.0, 104, (("trombones", 40, 1), ("horns", 47, .9), ("strings", 59, .8))); p["tuba"].note(28, nk, 1.4, 112); drum(nk, 118); t = "E3:.75 E3:.25 G3:.5 F#3:.5 E3:1.7"; tune(p["trombones"], t, nk + 0.02, 92); tune(p["horns"], t, nk + 0.02, 88, 1); t = "A3:.75 A3:.25 C4:.5 B3:.5 A3:.45"; tune(p["trombones"], t, md, 98); tune(p["horns"], t, md, 94, 1); drum(md, 110)
    run(bz - 0.42, bz, 45, 83, ("violins", "viola"), 56, 108); all_of(bz, 1.25, 116); p["tuba"].note(35, bz, 1.3, 116); drum(bz, 124); [p["bells"].note(k, bz, 1.6, 84) for k in (59, 66, 71)]; [p["choir"].note(k, bz, wk - bz, 98) for k in (54, 59, 63, 66)]; p["choir"].swell(bz, wk, 116, 104); run(wk - 0.55, wk, 59, 95, ("violins", "harp", "viola"), 60, 116, E_MAJOR)
    # 19 to the Temple: the same tune, as a march
    t = "B3:1 E4:1 G#4:1.5 F#4:.5 E4:1 C#4:.5 E4:1.5 | A4:1 G#4:.5 F#4:.6"
    for w, v, up in (("trumpet", 84, 0), ("horns", 96, 0), ("trombones", 70, -1), ("flute", 62, 1)): tune(p[w], t, wk, v, up)
    all_of(wk, 0.8, 100); p["tuba"].note(28, wk, 0.7, 104); [(p["tuba"].note((28, 35, 28, 35, 25, 32, 25, 33, 40, 35, 35)[j], wk + BEAT * j, 0.32, 92), drum(wk + BEAT * j, 104 if j % 2 == 0 else 84)) for j in range(int((s1 - 0.1 - wk) / BEAT))]; [p["melodic_tom"].note(62, wk + BEAT * (j + x), 0.1, g) for j in range(int((s1 - 0.1 - wk) / BEAT)) for x, g in ((0.5, 58), (0.75, 46), (0.25, 40))]
    [p["choir"].note(k, wk, 4 * BEAT, 78) for k in (59, 64, 68)]; [p["choir"].note(k, wk + 4 * BEAT, aw - wk - 4 * BEAT, 78) for k in (56, 61, 64)]; run(s1 - 0.42, s1, 59, 95, ("violins", "harp", "viola"), 60, 116, E_MAJOR)
    # 20 the same walk, the same shine: the same notes as in Solomon's hall
    p["choir"].swell(s1, s1 + 0.4, 126, 104).swell(s1 + 0.4, ng, 104, 126); gold(s1, 108); tune(p["trumpet"], "B3:1 E4:1 G#4:1.5 F#4:.5 E4:1 C#4:.5 E4:.8", s1, 78, 1)
    # 21 no gold: nothing. Then he goes away from the light
    be, st, lf, lo, pe, he, inf, ag, lk = (M[k] for k in ("began", "strong", "left", "lost", "people", "heart", "informative", "again", "look")); tune(p["cello2"], "A3:1.5 C4:.5 B3:1 A3:1.2", be + 0.05, 92); tune(p["cello2"], "G3:1 C4:1 B3:.45", st, 92); tune(p["cello2"], "A3:1 F3:.5 D3:.7", lf, 94); tune(p["cello2"], "E3:1 G#3:1 B3:1.7", lo, 96); [p["oohs"].note(k, be, st - be, 52) for k in (57, 60, 64)]; [p["oohs"].note(k, st, lf - st, 56) for k in (55, 60, 64)]; [p["oohs"].note(k, lf, lo - lf, 58) for k in (53, 57, 62)]; [p["oohs"].note(k, lo, pe - lo, 62) for k in (52, 56, 59)]; [p["harp"].note(k, be + BEAT * j, 1.0, 44) for j, k in enumerate((57, 64, 60, 65, 60, 64, 57, 62, 59))]
    p["reed"].note(76, st + 0.1, 1.1, 40); drum(SHUT, 96); [p["piano2"].note(k, SHUT, 1.8, 82) for k in (28, 40)]
    # 22 people see the shine: glass. God sees the heart: the tune of the gold, without any gold
    [p["celesta"].note(k, pe + 0.05 + 0.11 * j, 0.34, 58 - j) for j, k in enumerate((89, 84, 81, 77, 81, 84, 89, 93, 92, 88, 83, 80))]; [p["tremolo"].note(k, pe, 2 * BEAT, 60) for k in (77, 81, 84)]; [p["tremolo"].note(k, pe + 2 * BEAT, he - pe - 2 * BEAT, 60) for k in (76, 80, 83)]; p["tremolo"].swell(pe, he - 0.05, 30, 84)
    [p["choir"].note(k, he, inf - he, 78) for k in (57, 61, 64)]; p["choir"].swell(he, he + 0.9, 34, 92).swell(he + 0.9, inf, 92, 56); tune(p["cello2"], "E3:1 A3:1 C#4:1.5 B3:.6", he + 0.02, 100); tune(p["horns"], "E3:1 A3:1 C#4:1.5 B3:.6", he + 0.02, 44); p["bells"].note(57, he + 0.02, 2.0, 50)
    # 23 softly
    [p["harp"].note(k, inf + 0.2 + BEAT * 0.5 * j, 0.46, 60 - j) for j, k in enumerate((57, 64, 69, 73, 76, 73, 62, 69, 74, 78))]; tune(p["flute"], "E5:1 C#5:1 B4:.8 A4:1.8", inf + 0.35, 50); [p["oohs"].note(k, inf, 3 * BEAT, 56) for k in (57, 61, 64)]; [p["oohs"].note(k, inf + 3 * BEAT, ag - inf - 3 * BEAT, 56) for k in (57, 62, 66)]
    # 24 look at that shield again: into the metal, and round
    [p["tremolo"].note(k, ag, lk - ag, 76) for k in (65, 69, 72)]; [p["tremolo"].note(k, lk, DUR - lk - 0.02, 92) for k in (66, 71, 75, 78)]; p["tremolo"].swell(ag, DUR, 20, 126); tune(p["horns"], "C4:1 F4:.7", ag + 0.02, 64); tune(p["horns"], "D#4:1 F#4:1 B4:1.1", lk, 98); run(lk + 0.35, DUR - 0.02, 47, 99, ("violins", "harp", "viola"), 40, 124, E_MAJOR); roll(lk + 0.2, DUR - 0.02, 18, 122); drum(lk, 88)
    # 25 drums under the flights
    for a, b, pat, g in ((0.0, M["stolen"], (0, 0, 54, 74, 0, 54, 84, 0), 0.8), (M["stolen"], z, (110, 0, 60, 84, 0, 62, 96, 70), 0.9), (a0, s0, (112, 58, 64, 92, 58, 66, 100, 62), 0.95), (s0, w0 - 0.3, (110, 0, 66, 88, 0, 70, 104, 66), 1.0), (kk, pl - 0.2, (78, 0, 0, 0, 58, 0, 0, 40), 0.8), (LAND, M["stone"] - 0.3, (108, 0, 62, 88, 0, 66, 98, 64), 1.0), (t0, g0 - 0.5, (112, 64, 72, 92, 64, 74, 102, 72), 0.95), (nk, wk - 0.4, (104, 0, 0, 74, 0, 62, 88, 0), 0.9)):
        for h in range(int((b - a) / (BEAT / 2))): (drum(a + h * BEAT / 2, pat[h % 8] * g) if pat[h % 8] and h else None)
    for (a, b) in ((0, z), (k0, d0 - 0.3), (a0, w0), (LAND, M["stone"] - 0.1), (t0, g0 - 0.4), (nk, wk), (s1, ng - 0.05)):
        for x in range(int((b - a) / BEAT)): p["timpani"].note(tones(a + x * BEAT + 0.03, 36)[0 if x % 4 != 3 else 2], a + x * BEAT, 0.5, 90 if x % 4 == 0 else 60)
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.86, cello2=.98, viola=.60, violins=.50, pizz=.90, slow_strings=.62, slow2=.50, strings=.44, tremolo=.36, bass=.80, horns=.70, horns2=.56, trombones=.54, tuba=.60, trumpet=.34, choir=.62, oohs=.60, oohs2=.5, harp=.72, harp2=.46, piano=.50, piano2=.80, ney=.62, reed=.60, sorna=.20, oud=.55, santur=.42, timpani=.74, taiko=.92, bells=.44, celesta=.60, glock=.24, woodblock=.34, flute=.50, melodic_tom=.40)
    pan = dict(cello=.18, cello2=-.05, viola=-.3, violins=-.35, pizz=-.15, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, horns2=.25, trombones=.3, tuba=.2, trumpet=.2, choir=0, oohs=0, oohs2=0, harp=-.35, harp2=.4, piano=-.1, piano2=.05, ney=.1, reed=-.08, sorna=.15, oud=.3, santur=-.3, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3, woodblock=.35, flute=-.2, melodic_tom=.12)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += hand_drums(); shut = window(M["away"] + 0.10, M["same1"] - 0.20, 0.25, 0.20)[:, None]; dry = dry * (1 - shut) + lowpass(dry, 620, 2) * 1.25 * shut          # in the guardroom one hears the march through the wall
    cut = 1 - window(M["nogold"] - 0.02, M["began"] - 0.35, 0.02, 0.30)[:, None]; wet = reverb(dry * (0.25 + 0.75 * cut), 3.4, 1.0); m = min(len(wet), len(dry)); out = dry * cut; out[:m] = out[:m] * 0.80 + wet[:m] * 0.34 * (0.22 + 0.78 * cut[:m]); return circle(out)          # "no gold": even the echo is short


def hand_drums():
    """Drums of skin: the gallop of the army, the flight over the map, the storm in the hall."""
    out = buf()
    for a, b, g, pat in ((M["fifth"] + 0.1, M["shishak"], 0.26, "D.tkD.tkD.tkDktk"), (M["shishak"], M["wall"] - 0.1, 0.24, "D.t.tkD.t.tkD.tk"), (M["karnak"], M["place"] - 0.2, 0.13, "D...t.k.D.t...k."), (LAND, M["stone"] - 0.2, 0.24, "D.t.tkD.t.tkD.tk"), (M["took"], M["still"] - 0.3, 0.26, "D.tkD.tkD.tkDktk")):
        for i in range(int((b - a) / (BEAT / 4))):
            c = pat[i % 16]; t = a + i * BEAT / 4; u = min(1, (t - a) / 0.6 + 0.4) * min(1, (b - t) / 0.7 + 0.25)
            if c != ".": place(out, djembe({"D": "bass", "t": "tone", "k": "slap"}[c]), t, g * u * {"D": 1, "t": .55, "k": .5}[c], {"D": .1, "t": -.2, "k": .25}[c]); (place(out, frame_drum("doum" if c == "D" else "tek"), t, g * u * .5, .3) if a > M["army"] - 2 else None)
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


def heart(size=1.0):
    def one(a): u = np.maximum(0, secs(0.46) - a); return np.sin(2 * np.pi * (46 * u + 40 / 45 * (1 - np.exp(-u * 45)))) * np.exp(-u * 17) * np.minimum(1, u / 0.006)
    return size * (one(0) + 0.7 * one(0.19)) * np.minimum(1, (0.46 - secs(0.46)) / 0.05)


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


def chisel(size=1.0):
    """Bronze on sandstone."""
    t = secs(0.30); f = rng.uniform(2300, 2700); return size * (0.55 * np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + 0.35 * np.sin(2 * np.pi * f * 1.62 * t) * np.exp(-t * 80) + 0.9 * bandpass(rng.standard_normal(len(t)), 500, 4200) * np.exp(-t * 75) + 0.8 * np.sin(2 * np.pi * np.cumsum(90 + 170 * np.exp(-t * 60)) / SR) * np.exp(-t * 26))


def crumbs(d=0.4, count=14):
    """Small stones that fall."""
    out = np.zeros((int((d + 0.1) * SR), 2))
    for _ in range(count): f = rng.uniform(900, 4200); q = secs(rng.uniform(0.008, 0.03)); place(out, np.sin(2 * np.pi * f * q) * np.exp(-q * 160) + 0.5 * bandpass(rng.standard_normal(len(q)), 1200, 8000) * np.exp(-q * 200), rng.uniform(0, d), rng.uniform(0.2, 0.9), rng.uniform(-0.7, 0.7))
    return out


def gallop(d, horses=26):
    """Many horses on hard ground: every one has its own four beats."""
    out = np.zeros((int((d + 0.4) * SR), 2)); hoof = [np.sin(2 * np.pi * np.cumsum(f * (0.6 + 1.2 * np.exp(-secs(0.10) * 70))) / SR) * np.exp(-secs(0.10) * 46) + 0.55 * bandpass(rng.standard_normal(len(secs(0.10))), 400, 2600) * np.exp(-secs(0.10) * 90) for f in np.linspace(72, 150, 9)]
    for _ in range(horses):
        a, step, pan, g = rng.uniform(0, 0.4), rng.uniform(0.38, 0.46), rng.uniform(-0.85, 0.85), rng.uniform(0.3, 1.0)
        while a < d:
            for x in (0, 0.13, 0.26, 0.39): place(out, hoof[rng.integers(9)], a + x * step / 0.5 * 1.0, g * rng.uniform(0.6, 1), pan)
            a += step
    return out[: int(d * SR)]


def wheels(d):
    """Wooden rims and light harness."""
    n = int(d * SR); out = noise(d, 60, 330) * (slowly(n, 9, 0.35) * 1.2)[:, None] + noise(d, 500, 1900) * (slowly(n, 13, 0.05) ** 1.8 * 0.35)[:, None]
    for _ in range(int(d * 26)): place(out, metal(rng.uniform(2300, 5200), 0.22, 1.0, 0.2, 0.2), rng.uniform(0, max(0.01, d - 0.25)), rng.uniform(0.02, 0.09), rng.uniform(-0.8, 0.8))
    return out


def scrape(d, lo=160, hi=1500):
    """Stone slides on stone."""
    n = int(d * SR); x = noise(d, lo, hi) * (slowly(n, 24, 0.15) ** 1.5)[:, None]; return x + noise(d, 40, 160) * (slowly(n, 8, 0.4))[:, None] * 1.2


def swish(d=0.22):
    """One stroke of a soft brush over sand."""
    t = secs(d); return bandpass(rng.standard_normal(len(t)), 1500, 8800) * np.clip(np.sin(np.pi * t / d), 0, 1) ** 1.6 + 0.4 * bandpass(rng.standard_normal(len(t)), 500, 1700) * np.clip(np.sin(np.pi * t / d), 0, 1) ** 2


def fire(d):
    """Molten metal that runs: a soft roar, and it spits."""
    n = int(d * SR); out = noise(d, 70, 420) * (slowly(n, 7, 0.5) * 1.1)[:, None] + noise(d, 900, 4200) * (slowly(n, 11, 0.1) ** 1.6 * 0.30)[:, None]
    for _ in range(int(d * 40)): q = secs(rng.uniform(0.004, 0.02)); place(out, bandpass(rng.standard_normal(len(q) + 400), 1500, 9000)[400:] * np.exp(-q * 260), rng.uniform(0, max(0.01, d - 0.03)), rng.uniform(0.3, 1.2), rng.uniform(-0.6, 0.6))
    return out


def creak(d, f0=92, f1=128):
    """A heavy door on its pins."""
    t = secs(d); f = (f0 + (f1 - f0) * t / d) * (1 + 0.05 * np.sin(2 * np.pi * 1.7 * t) + 0.02 * np.sin(2 * np.pi * 7 * t)); ph = np.cumsum(f) / SR; x = 2 * (ph % 1) - 1; x = sum(bandpass(x, c * 0.86, c * 1.16) * g for c, g in ((480, 1), (910, .8), (1650, .5), (2600, .25))); return x * (slowly(len(t), 9, 0.1) ** 1.5) * np.clip(np.sin(np.pi * t / d), 0, 1) ** 0.7


def feet(count=9, soft=0.0):
    """One step of several people in sandals, their shields and spears with them."""
    out = np.zeros((int(0.45 * SR), 2))
    for i in range(count):
        a, pan, g = rng.uniform(0, 0.045 if count > 1 else 0.001), rng.uniform(-0.7, 0.7) if count > 1 else 0.0, rng.uniform(0.5, 1.0); q = secs(0.16); place(out, np.sin(2 * np.pi * np.cumsum(62 + 80 * np.exp(-q * 50)) / SR) * np.exp(-q * 30) + 0.8 * bandpass(rng.standard_normal(len(q)), 300, 2400) * np.exp(-q * 60), a, g, pan)
        if count > 1: place(out, metal(rng.uniform(1300, 3000), 0.22, 1, 0.3, 0.1), a + rng.uniform(0.0, 0.08), 0.05 * g, pan)
    return lowpass(out, 6000 - 5300 * soft)


def effects():
    """Every sound belongs to something seen (lens/direct.h, lens/shots.h)."""
    out = buf(); put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan)
    whoosh = lambda a, d, lo, hi, peak=0.6, g=0.3, pan=(0, 0): put(a, rush(d, lo, hi, peak, pan), g)
    bed = lambda a, b, x, g, rise=0.4, fall=0.4: put(a - rise, x(b + fall - a + rise) * env(int((b + fall - a + rise) * SR), rise, fall)[:, None], g) if a - rise >= 0 else put(0.0, x(b + fall) * env(int((b + fall) * SR), 0.004, fall)[:, None], g)
    wind = lambda d: noise(d, 140, 900) * slowly(int(d * SR), 1.2, 0.3)[:, None] + noise(d, 900, 2600) * (slowly(int(d * SR), 1.9, 0.05) ** 2)[:, None] * 0.35
    air = lambda d: noise(d, 70, 420) * slowly(int(d * SR), 0.9, 0.5)[:, None]
    boom = lambda t, g, k=1: put(t, sound(f"boom-{k}", 0, 2.4, 0.6), g)
    # 1 the shield in the sun; round it, into its shadow
    s, q = M["shines"], M["stolen"]; boom(0.0, 0.36); put(0.0, metal(392, 2.8, 1, 0, 0.3), 0.20); put(0.0, shimmer(1.3, 1700, 9000, 90), 0.12); bed(0.0, M["signed"] - 0.4, wind, 0.045, 0, 0.2); put(s + 0.10, shimmer(0.9, 2200, 9500, 60), 0.09); whoosh(s + 0.55, 1.25, 140, 2800, 0.5, 0.32, (-0.6, 0.6)); whoosh(q - 0.10, 1.0, 120, 3000, 0.35, 0.40, (0.5, -0.5)); boom(q, 0.30, 2); whoosh(q + 0.85, 0.85, 90, 1500, 0.9, 0.34)
    # 2 the thief signs
    boom(M["signed"] - 0.05, 0.24, 3); [(put(t, chisel(rng.uniform(0.85, 1.15)), 0.46, -0.15 + 0.3 * (i % 2)), put(t + 0.03, crumbs(0.4), 0.11)) for i, t in enumerate(CHISEL)]; bed(M["signed"], M["king"] - 0.1, wind, 0.030, 0.1, 0.1)
    # 3 through the sign into Solomon's hall
    k, n, h, f, d = (M[x] for x in ("king", "tonnes", "hall", "forest", "died")); whoosh(k - 0.28, 0.85, 180, 4600, 0.45, 0.46, (-0.2, 0.2)); put(k, shimmer(0.8, 1900, 8800, 50), 0.085); put(k + 0.02, metal(294, 2.6, 1, 0, 0.2), 0.13); bed(k, d, air, 0.055, 0.2, 0.5); [whoosh(a, l, 110, hi, pk, g, pan) for a, l, hi, pk, g, pan in ((k + 0.75, 1.5, 2200, 0.5, 0.26, (-0.5, 0.5)), (n - 0.45, 1.1, 2800, 0.5, 0.30, (0.6, -0.6)), (n + 0.55, 1.0, 2000, 0.5, 0.20, (-0.4, 0.5)), (h - 0.05, 1.2, 2800, 0.55, 0.30, (0.6, -0.5)), (f - 0.35, 1.3, 2600, 0.5, 0.28, (-0.5, 0.2)))]; put(n + 0.02, metal(220, 2.8, 1, 0, 0.2), 0.15); put(n + 0.05, shimmer(1.0, 1600, 7000, 60), 0.075)
    # 4 the light goes
    boom(d + 0.05, 0.32, 2); whoosh(d, 1.7, 80, 800, 0.35, 0.36); bed(d + 0.4, M["fifth"] + 0.1, wind, 0.050, 0.6, 0.3)
    # 5 the army; behind it he rises
    v, a, c, z, o, w = (M[x] for x in ("fifth", "army", "chariots", "shishak", "shoshenq", "wall")); bed(v + 0.05, z + 0.3, gallop, 0.085, 0.5, 0.6); bed(v + 0.05, z + 0.3, wheels, 0.105, 0.5, 0.6); whoosh(a - 0.05, 0.95, 130, 3200, 0.6, 0.38, (0.6, -0.6)); whoosh(c - 0.12, 1.95, 90, 2600, 0.66, 0.46); put(c + 0.05, sound("deep-rumble", 0, None, 0.6), 0.85); bed(c + 0.3, z, lambda x: noise(x, 32, 160) * slowly(int(x * SR), 6, 0.4)[:, None], 0.26, 0.5, 0.5); boom(z - 0.04, 0.50, 1); boom(z, 0.26, 2); put(z, shimmer(1.0, 1500, 7500, 60), 0.085); whoosh(z + 0.12, 1.45, 110, 3000, 0.55, 0.42, (-0.4, 0.4)); whoosh(o - 0.10, 1.5, 100, 1700, 0.5, 0.26, (-0.5, 0.5)); bed(z + 0.4, w - 0.2, air, 0.045, 0.4, 0.2)
    # 6 round with a jerk: Karnak
    r, m, p = (M[x] for x in ("ropes", "men", "place")); whoosh(w - 0.34, 0.68, 200, 5600, 0.52, 0.66, (-0.8, 0.8)); boom(w + 0.02, 0.30, 3); bed(w + 0.2, p - 0.1, wind, 0.055, 0.3, 0.3); bed(w + 0.5, r, lambda x: birds(x, 6), 0.016, 0.4, 0.4); whoosh(M["karnak"] - 0.3, 1.9, 100, 2200, 0.55, 0.30, (-0.3, 0.3)); whoosh(r - 0.05, 1.4, 110, 2600, 0.5, 0.28, (0.5, -0.4)); whoosh(m + 0.05, 1.5, 110, 1900, 0.5, 0.22, (-0.5, 0.5)); whoosh(p - 0.35, 1.0, 120, 2400, 0.6, 0.26)
    # 7 one stone steps out; then all
    e, g = M["read"], M["map"]; put(p + 0.93, scrape(e - p - 0.88) * env(int((e - p - 0.88) * SR), 0.05, 0.1)[:, None], 0.34); put(p + 0.95, crumbs(0.6, 20), 0.12); boom(e + 0.04, 0.34, 2); put(e, sound("deep-rumble", 0, 1.9, 0.4), 0.70)
    for i in range(80): x, y = rng.random(), rng.random(); t = e + 0.06 + 0.50 * (1 - x) + 0.26 * y + 0.14 * rng.random(); put(t, stone(rng.uniform(0.5, 1.4), rng.uniform(60, 160)), 0.13, 1.4 * x - 0.7); (put(t + 0.05, crumbs(0.3, 6), 0.07, 1.4 * x - 0.7) if i % 3 == 0 else None)
    whoosh(e + 0.25, 1.35, 100, 4200, 0.82, 0.62, (-0.3, 0.3)); whoosh(LAND - 0.32, 0.64, 150, 5000, 0.5, 0.80, (0.9, -0.9)); boom(LAND, 0.34, 1)
    # 8 four stones land on the map, and others round them
    st = M["stone"]; bed(LAND + 0.1, st, wind, 0.070, 0.2, 0.2)
    for i, t in enumerate(NAMES): whoosh(t - 1.0, 1.06, 170, 3800, 0.93, 0.44, (-0.6, 0.1)); put(t, stone(1.6, 60), 0.56); boom(t, 0.22 + 0.03 * i, 3); put(t, metal(262 * (1, 1.125, 1.26, 1.5)[i], 1.6, 1, 0.12, 0.4), 0.10); put(t + 0.01, shimmer(0.45, 2000, 8000, 34), 0.105); put(t + 0.04, crumbs(0.5, 12), 0.10); whoosh(t + 0.55, 0.85, 130, 2500, 0.5, 0.26, (0.7, -0.7) if i % 2 else (-0.7, 0.7))
    for j, t in enumerate(OTHERS): pan = 1.4 * rng.random() - 0.7; whoosh(t - 0.5, 0.55, 200, 2600, 0.9, 0.10, (pan, pan)); put(t, stone(0.8, 95), 0.17, pan)
    # 9 sand; a brush
    x0 = M["name"] + 0.10; whoosh(st - 0.24, 0.75, 300, 7200, 0.5, 0.50); bed(st, M["missing"] - 0.2, wind, 0.035, 0.2, 0.2); bed(st + 0.3, M["missing"] - 0.2, lambda x: birds(x, 7), 0.020, 0.3, 0.2); [put(t - 0.11, swish(), 0.20, 0.4 * np.sin(13 * t + 1.2)) for t in np.arange(np.ceil((st + 0.05) * 13 / np.pi) * np.pi / 13, x0, np.pi / 13)]
    # 10 through the disc of the sun down to the empty setting
    mi, j, y, b = (M[x] for x in ("missing", "jerusalem", "why", "paid")); whoosh(mi - 0.22, 1.0, 160, 3900, 0.45, 0.46, (0.3, -0.3)); whoosh(mi + 0.7, 1.6, 100, 1900, 0.55, 0.24, (-0.4, 0.4)); whoosh(j - 0.75, 0.95, 120, 3200, 0.8, 0.44); boom(j + 0.02, 0.50, 2); put(j + 0.02, metal(110, 3.4, 1, 0.05, 0.4), 0.17); bed(j + 0.2, b, lambda x: noise(x, 38, 130), 0.085, 0.4, 0.3); whoosh(y + 0.10, b - y + 0.15, 70, 1400, 0.86, 0.50)
    # 11 the hall once more: the shields begin to tremble, and go
    t0, s0, l0 = FLY, M["still"], M["gone"]; bed(b, s0, air, 0.050, 0.2, 0.3); t = b + 1.0
    while t < t0: q = (t - b - 1.0) / (t0 - b - 1.0); put(t, metal(rng.uniform(900, 2300), 0.28, 1, 0.25, 0.5), 0.020 + 0.055 * q, rng.uniform(-0.8, 0.8)); t += 0.085 - 0.055 * q
    whoosh(t0 - 0.05, 2.0, 120, 5200, 0.35, 0.74, (-0.3, 0.3)); whoosh(t0 + 0.9, 1.9, 110, 4200, 0.45, 0.58, (0.5, -0.5)); boom(t0 + 0.08, 0.44, 1)
    for i in range(110): u = 2.3 * rng.random() ** 0.8; put(t0 + 0.05 + u, metal(rng.uniform(420, 1900), rng.uniform(0.35, 0.95), 1, 0.12, 0.7), 0.055 * rng.uniform(0.4, 1.0), rng.uniform(-0.9, 0.9))
    for i in range(16): whoosh(t0 + 0.3 + 2.0 * i / 16 + rng.uniform(-0.05, 0.05), rng.uniform(0.35, 0.55), 220, rng.uniform(2600, 4600), 0.5, 0.17, ((-0.9, 0.4), (0.9, -0.4))[i % 2])
    put(s0 - 0.15, metal(520, 2.6, 1, 0, 0.5), 0.09, 0.2); bed(s0 + 0.2, M["where"] - 0.3, wind, 0.060, 0.6, 0.5); whoosh(l0 - 0.1, 1.4, 90, 1300, 0.55, 0.20, (0.4, -0.3))
    # 12 something of gold rolls in and spins; it is a bracelet
    wh, br, ins, nk = (M[x] for x in ("where", "bracelet", "inside", "newking")); q = secs(0.95); put(wh - 0.45, (noise(0.95, 200, 1500) * 0.6 + noise(0.95, 1800, 5000) * 0.35) * (np.clip(np.sin(np.pi * q / 0.95), 0, 1) ** 0.8 * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * q)))[:, None], 0.22, 0.35); [put(t, metal(1240 if i % 2 else 1180, 0.42, 1, 0.10, 0.25), 0.030 + 0.030 * i / len(SPIN), 0.35 * (-1) ** i) for i, t in enumerate(SPIN)]; [put(t - 0.05, lowpass(rng.standard_normal(int(0.12 * SR)), 900) * env(int(0.12 * SR), 0.05, 0.06), 0.045) for t in SPIN]
    put(br - 0.39, shimmer(0.9, 2200, 9000, 60), 0.10); put(br - 0.41, metal(1480, 1.5, 1, 0, 0.2), 0.075); put(REST, metal(1210, 1.6, 1, 0.02, 0.3), 0.055); whoosh(ins - 0.25, 1.35, 90, 1500, 0.55, 0.26); put(ins + 0.3, shimmer(0.5, 1700, 6000, 24), 0.06); whoosh(nk - 0.60, 0.80, 160, 3600, 0.75, 0.42)
    # 13 fire: bronze
    md, bz, wk, aw, s1, ng = (M[x] for x in ("made", "bronze", "walk", "away", "same1", "nogold")); bed(nk - 0.15, md - 0.20, fire, 0.30, 0.25, 0.25); boom(nk, 0.30, 2); put(md - 0.1, noise(1.4, 2600, 9500) * (np.exp(-secs(1.4) * 2.4) * np.minimum(1, secs(1.4) / 0.1))[:, None], 0.085); put(bz - 0.12, scrape(0.5, 260, 2600) * env(int(0.5 * SR), 0.03, 0.25)[:, None], 0.26); put(bz + 0.06, metal(330, 2.6, 1, 0.03, 0.8), 0.27); whoosh(bz - 0.1, 1.0, 130, 3600, 0.5, 0.36); put(bz + 0.25, shimmer(0.8, 1900, 8000, 46), 0.08); whoosh(wk - 0.50, 0.85, 150, 4200, 0.65, 0.42)
    # 14 the way to the Temple
    [put(t, feet(9), 0.27) for t in STEPS]; bed(wk, aw - 0.1, wind, 0.030, 0.2, 0.1); whoosh(wk + 0.05, 1.0, 120, 2400, 0.4, 0.28, (0.4, -0.4)); whoosh(aw - 0.75, 0.95, 140, 3200, 0.6, 0.32, (-0.6, 0.6))
    # 15 the guardroom: one shield is hung up, the door closes
    put(aw + 0.72, metal(300, 1.5, 1, 0.22, 1.0), 0.30, 0.1); put(aw + 0.80, metal(610, 0.8, 1, 0.35, 0.4), 0.09, 0.2); put(aw + 0.74, stone(0.7, 130), 0.18); bed(aw + 0.1, s1 - 0.2, lambda x: noise(x, 90, 420), 0.022, 0.1, 0.1); put(aw + 0.85, creak(1.35, 118, 88), 0.055, 0.5); [put(aw + BEAT * i + 0.2, feet(9, 1.0), 0.20 - 0.02 * i, 0.4) for i in range(5)]
    # 16 the same walk; no gold
    whoosh(s1 - 0.28, 0.60, 160, 4000, 0.5, 0.40, (0.5, -0.5)); [put(t, feet(9), 0.27) for t in AGAIN]; bed(s1, ng - 0.1, wind, 0.030, 0.1, 0.06); whoosh(M["same2"] + 0.2, 1.45, 110, 2800, 0.8, 0.34, (-0.4, 0.2)); put(ng + 0.01, metal(147, 1.1, 1, 0.75, 1.0), 0.62); boom(ng, 0.22, 3); put(ng + 0.10, creak(0.95, 84, 110), 0.075, 0.5); put(ng + 1.00, stone(1.7, 52), 0.60, 0.2); boom(ng + 1.00, 0.30, 2); bed(ng + 0.1, M["began"], lambda x: noise(x, 80, 300), 0.018, 0.1, 0.3)
    # 17 he goes; behind him the door of the Temple closes
    be, lf, pe, he, inf, ag, lk = (M[x] for x in ("began", "left", "people", "heart", "informative", "again", "look")); bed(be + 0.3, pe, wind, 0.045, 0.5, 0.3); t, i = be + 0.2, 0
    while t < pe - 0.1: put(t, feet(1), 0.26); t += 0.5435
    put(lf - 0.12, scrape(SHUT - lf + 0.12, 60, 620) * env(int((SHUT - lf + 0.12) * SR), 0.25, 0.1)[:, None], 0.22); put(SHUT, stone(1.9, 44), 0.60); boom(SHUT, 0.42, 2)
    # 18 his face in the metal; his face
    put(pe, shimmer(1.5, 2400, 9500, 80), 0.085); whoosh(pe - 0.15, 1.2, 110, 2000, 0.5, 0.24); bed(pe, inf, air, 0.035, 0.3, 0.4); [put(t, heart(0.9), 0.30) for t in (he + 0.05, he + 1.0)]; whoosh(he - 0.1, 0.9, 80, 900, 0.5, 0.20)
    # 19 softly; then the shield again
    whoosh(inf + 0.75, 1.3, 110, 2000, 0.5, 0.24, (0.4, -0.4)); bed(inf + 0.9, DUR, wind, 0.045, 0.5, 0.0); bed(inf + 1.0, ag, lambda x: birds(x, 8), 0.018, 0.4, 0.3); whoosh(ag - 0.05, 1.3, 110, 2400, 0.55, 0.28, (-0.4, 0.3)); whoosh(lk - 0.05, DUR - lk + 0.10, 110, 4600, 0.86, 0.66, (0.2, -0.2)); put(lk + 0.6, shimmer(DUR - lk - 0.6, 1800, 9000, 50), 0.075)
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
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); quiet = 1 - window(M["nogold"] - 0.03, M["began"] - 0.1, 0.03, 0.6)[:N]; score = score * (((0.080 / level) ** 0.42).clip(0.45, 2.4) * quiet + 1.0 * (1 - quiet))[:, None] * 1.45; level = around(fx, 3.0); fx = fx * ((0.055 / level) ** 0.25).clip(0.6, 1.7)[:, None] * 1.10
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
